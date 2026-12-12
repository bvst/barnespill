# Sjekker taleklippene med talegjenkjenning (Whisper): hører maskinen det vi ville si?
# Thai: ordet må høres likt (bare thai bokstaver sammenlignes). Norsk: minst 70 % av ordene må kjennes igjen.
# Det er bare en grov sjekk. En voksen (og helst en som kan thai) bør lytte gjennom klippene før de tas i bruk.
# Bruk: pip install faster-whisper && python3 tools/check-voice.py [modell, standard «small»] [--th | --no]
import json, os, re, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
texts = json.loads(subprocess.check_output(['node', '-e', "const {texts}=require('./tools/texts');console.log(JSON.stringify([...texts]))"], cwd=root))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
only = 'th' if '--th' in sys.argv else 'no' if '--no' in sys.argv else None
model = WhisperModel(args[0] if args else 'small', device='cpu', compute_type='int8')

def load(f):
    raw = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i', f, '-ar', '16000', '-ac', '1', '-f', 's16le', '-'])
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768

thai = lambda s: ''.join(c for c in s if '฀' <= c <= '๿' and c not in 'ๆ')
words = lambda s: re.findall(r'[a-zæøå]+', s.lower())
bad = n = 0
for key, t in texts:
    if only and t['lang'] != only: continue
    f = os.path.join(root, 'voice', key + '.mp3')
    if not os.path.exists(f): print('mangler', key); continue
    n += 1
    segs, _ = model.transcribe(load(f), language=t['lang'], beam_size=5)
    heard = ''.join(s.text for s in segs).strip()
    if t['lang'] == 'th':
        ok = thai(heard) == thai(t['text'])
    else:
        # Bare de norske bitene sjekkes: navn og thai ord i setningen sies med thai stemme.
        want = words(' '.join(x['text'] for x in t['parts'] if x['lang'] == 'no')); got = set(words(heard))
        ok = sum(w in got for w in want) >= 0.7 * len(want)
    bad += not ok
    print(('ok   ' if ok else 'SJEKK'), key.ljust(10), t['plain'][:60].ljust(60), '→', heard[:80])
print(f'{n - bad} av {n} hørt likt')
