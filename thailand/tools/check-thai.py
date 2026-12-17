# Sjekker de thailandske taleklippene med talegjenkjenning (Whisper): hører maskinen det ordet vi ville si?
# Det er bare en grov sjekk – et klipp kan høres feil ut for et menneske selv om det står «ok», og omvendt.
# En som kan thai bør lytte gjennom klippene før de tas i bruk.
# Bruk: pip install faster-whisper && python3 tools/check-thai.py [modell, standard «small»]
import json, os, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
words = json.load(open(os.path.join(root, 'tools', 'phrases-th.json'), encoding='utf-8'))
model = WhisperModel(sys.argv[1] if len(sys.argv) > 1 else 'small', device='cpu', compute_type='int8')

def load(f):
    raw = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i', f, '-ar', '16000', '-ac', '1', '-f', 's16le', '-'])
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768

clean = lambda s: ''.join(c for c in s if '฀' <= c <= '๿' and c not in 'ๆ')
bad = 0
for key, th in words.items():
    f = os.path.join(root, 'voice', 'th', key + '.mp3')
    if not os.path.exists(f):
        print('mangler', key); continue
    segs, _ = model.transcribe(load(f), language='th', beam_size=5, initial_prompt=None)
    heard = ''.join(s.text for s in segs).strip()
    ok = clean(heard) == clean(th)
    bad += not ok
    print(('ok   ' if ok else 'SJEKK'), key.ljust(16), th.ljust(14), '→', heard)
print(f'{len(words) - bad} av {len(words)} hørt likt')
