'use strict';
/* Norske eventyr – del 4: Gutten som gikk til nordenvinden og krevde igjen melet. */
var RK = window.RK = window.RK || {};
(function () {
const vind = { kind: 'nordenvind', x: 1130, y: 640, s: 1, fly: true };
const gutt0 = { kind: 'gutt', x: -120, y: 810, s: 0.9 };
const guttInn = ['go', 'gutt', { x: 420 }, 1400];
const DUK = 'Duk, bre deg ut, og dekk opp med alle slags kostelige retter!';

RK.PARTS.push({
  id: 4, title: 'Gutten som gikk til nordenvinden', e: '🌬️', ready: true,
  blurb: 'Nordenvinden tar melet fra gutten. Gutten går for å kreve det igjen, og får tre rare gaver.',
  scenes: [
    {
      id: 'stabburet', title: 'Melet blåser bort', bg: 'stabbur',
      actors: {
        mor: { kind: 'gammelmor', x: 330, y: 810, s: 0.95 },
        gutt: { kind: 'gutt', x: 620, y: 810, s: 0.9 },
        mel: { kind: 'mel', x: 1140, y: 690, s: 0.7, hide: true },
        vind: { kind: 'nordenvind', x: 2100, y: 520, s: 0.9, fly: true },
      },
      steps: [
        { n: 'Det var en gang en gammel kone som hadde en sønn. Hun var svak og skrøpelig, og derfor skulle gutten gå på stabburet for henne etter grøtmel til middag.', do: [['go', 'gutt', { x: 1080, y: 765 }, 1800]] },
        { n: 'Men da han kom ut igjen på stabburstrappa, kom nordenvinden farende, tok melet fra ham og fór til værs med det.', do: [['show', 'mel'], ['mood', 'vind', 'angry'], ['go', 'vind', { x: 1150, y: 520 }, 900], ['go', 'vind', { x: -500, y: 300 }, 1100], ['go', 'mel', { x: 1140, y: 690 }, 900], ['go', 'mel', { x: -300, y: 200 }, 1000], ['mood', 'gutt', 'scared']] },
        { n: 'Gutten gikk inn på stabburet etter mer. Men da han kom ut på trappa, kom nordenvinden igjen og tok melet fra ham. Og slik gikk det tredje gangen også.', do: [['put', 'mel', { x: 1140, y: 690 }], ['go', 'vind', { x: 1150, y: 520 }, 1100], ['go', 'vind', { x: 2200, y: 300 }, 1100], ['go', 'mel', { x: 1140, y: 690 }, 1100], ['go', 'mel', { x: 2000, y: 200 }, 1000]] },
        { n: 'Da ble gutten sint. Han syntes det var urimelig at nordenvinden skulle fare slik, og tenkte han fikk lete ham opp og kreve melet igjen.', do: [['mood', 'gutt', 'angry']] },
        { task: 'walk', say: 'Hjelp gutten å gå til nordenvinden. Trykk på skjermen!', group: ['gutt'], taps: 5, dx: 140 },
      ],
    },
    {
      id: 'duken', title: 'Hos nordenvinden', bg: 'vindfjell',
      actors: { gutt: gutt0, vind, duk: { kind: 'duk', x: 800, y: 830, s: 1, hide: true } },
      steps: [
        { n: 'Veien var lang, og han gikk og gikk. Men til slutt kom han da til nordenvinden.', do: [guttInn] },
        { task: 'tapNames', say: 'Trykk på nordenvinden, og si god dag!', targets: ['vind'] },
        { n: '«God dag», sa gutten, «og takk for sist.»' },
        { n: '«God dag», sa nordenvinden, han var grov i målet, «og selv takk for sist. Hva vil du?»' },
        { n: '«Å, jeg vil be deg om du vil være så snill å la meg få igjen det melet du tok fra meg på stabburstrappa», sa gutten. «For vi har så lite, og når du tar det vesle vi har, har vi ikke noe å spise.»', do: [['mood', 'gutt', 'sad']] },
        { n: '«Jeg har ikke noe mel», sa nordenvinden. «Men siden du trenger det så sårt, skal du få en duk som skaffer deg alt du kan ønske deg, når du bare sier: ' + DUK + '»', do: [['show', 'duk'], ['fx', 'sparkle', 800, 760], ['mood', 'vind', 'happy']] },
        { task: 'drag', say: 'Dra duken bort til gutten!', item: 'duk', target: 'gutt' },
        { n: 'Det var gutten vel fornøyd med.', do: [['mood', 'gutt', 'happy']] },
      ],
    },
    {
      id: 'kroa', title: 'Hos gjestgiveren', bg: 'kro',
      actors: {
        gutt: { kind: 'gutt', x: 380, y: 810, s: 0.9 },
        duk: { kind: 'duk', x: 830, y: 622, s: 1 },
        kone: { kind: 'gjestkone', x: 1250, y: 810, s: 0.95, flip: true },
        gjestgiver: { kind: 'gjestgiver', x: 1450, y: 810, s: 1, flip: true },
      },
      steps: [
        { n: 'Men veien var så lang at han ikke kunne nå hjem på én dag. Derfor gikk han inn til en gjestgiver på veien.' },
        { n: 'Da de skulle spise om kvelden, la han duken på bordet.' },
        { task: 'reveal', say: 'Trykk på duken, så sier vi trylleordene!', target: 'duk' },
        { n: '«' + DUK + '» Og det gjorde duken.', do: [['kind', 'duk', 'dukmat'], ['fx', 'sparkle', 830, 540], ['mood', 'gutt', 'happy']] },
        { n: 'Alle syntes det var en gild ting, men ingen likte den bedre enn gjestgiverkona.', do: [['mood', 'kone', 'happy'], ['mood', 'gjestgiver', 'happy']] },
        { n: 'Da det led utpå natten, og alle sov, tok hun duken og la en annen i stedet. Den var akkurat lik, men kunne ikke dekke opp med en havrelefse engang.', do: [['kind', 'duk', 'duk'], ['mood', 'gutt', 'sleep'], ['go', 'gutt', { x: 220 }, 600], ['go', 'gjestgiver', { x: 1900 }, 800], ['go', 'kone', { x: 1010 }, 900], ['fx', 'poof', 830, 580], ['go', 'kone', { x: 1900 }, 1400]] },
      ],
    },
    {
      id: 'hjemme', title: 'Duken som ikke virket', bg: 'stue',
      actors: {
        mor: { kind: 'gammelmor', x: 560, y: 810, s: 0.95 },
        gutt: { kind: 'gutt', x: 960, y: 810, s: 0.9, flip: true },
        duk: { kind: 'duk', x: 760, y: 840, s: 1 },
      },
      steps: [
        { n: 'Da gutten våknet, tok han duken og gikk, og den dagen kom han hjem til moren sin.' },
        { n: '«Nå har jeg vært hos nordenvinden», sa han. «Det var en rimelig mann, for han ga meg denne duken. Når jeg bare sier trylleordene, får jeg all den maten jeg vil ha.»', do: [['mood', 'gutt', 'happy']] },
        { n: '«Ja, det sier du», sa moren. «Men jeg tror det ikke før jeg ser det.»' },
        { task: 'reveal', say: 'Trykk på duken, og se om den virker!', target: 'duk' },
        { n: 'Gutten sa trylleordene. Men duken dekket ikke opp med en bit flatbrød engang.', do: [['mood', 'gutt', 'sad'], ['go', 'duk', { y: 800 }, 200], ['go', 'duk', { y: 840 }, 200]] },
        { n: '«Det er ingen annen råd, jeg får gå til nordenvinden igjen», sa gutten, og la av sted.', do: [['put', 'gutt', { flip: true }], ['go', 'gutt', { x: 150, y: 780, s: 0.6 }, 1800]] },
      ],
    },
    {
      id: 'bukken', title: 'Bukken som gjør penger', bg: 'vindfjell',
      actors: { gutt: gutt0, vind, bukk: { kind: 'pengebukk', x: 780, y: 830, s: 0.75, flip: true, hide: true }, mynter: { kind: 'mynter', x: 640, y: 840, s: 1, hide: true } },
      steps: [
        { n: 'Utpå ettermiddagen kom han dit nordenvinden bodde. «God kveld», sa gutten. «God kveld», sa nordenvinden.', do: [guttInn] },
        { n: '«Jeg vil ha rett for melet du tok fra meg», sa gutten. «For den duken jeg fikk, dugde ikke stort.»', do: [['mood', 'gutt', 'angry']] },
        { n: '«Jeg har ikke noe mel», sa nordenvinden. «Men der har du en bukk som gjør gullpenger, bare du sier: Min bukk, gjør penger!»', do: [['show', 'bukk'], ['fx', 'sparkle', 780, 700]] },
        { task: 'reveal', say: 'Trykk på bukken, og prøv!', target: 'bukk' },
        { n: '«Min bukk, gjør penger!» sa gutten. Og gullpengene trillet. Den bukken syntes gutten godt om.', do: [['show', 'mynter'], ['fx', 'sparkle', 640, 780], ['mood', 'gutt', 'happy'], ['mood', 'bukk', 'happy']] },
      ],
    },
    {
      id: 'kroa2', title: 'Byttet bukk', bg: 'kro',
      actors: {
        gutt: { kind: 'gutt', x: 300, y: 810, s: 0.9 },
        bukk: { kind: 'pengebukk', x: 620, y: 830, s: 0.75 },
        mynter: { kind: 'mynter', x: 480, y: 840, s: 1, hide: true },
        lort: { kind: 'lort', x: 760, y: 845, s: 1.2, hide: true },
        gjestgiver: { kind: 'gjestgiver', x: 1300, y: 810, s: 1, flip: true },
        mor: { kind: 'gammelmor', x: 420, y: 810, s: 0.95, hide: true },
      },
      steps: [
        { n: 'Men det var så langt hjem at han ikke kunne nå fram den dagen. Derfor tok han inn hos gjestgiveren igjen.' },
        { n: 'Før han ba om noe, prøvde han bukken. Han ville se om det var sant, det nordenvinden hadde sagt. Og det var riktig nok.', do: [['show', 'mynter'], ['fx', 'sparkle', 480, 780]] },
        { n: 'Men da gjestgiveren så det, syntes han det var en gild bukk. Og da gutten hadde sovnet, tok han en annen bukk, som ikke kunne gjøre gullpenger, og satte den i stedet.', do: [['mood', 'gutt', 'sleep'], ['go', 'gutt', { x: 200 }, 500], ['go', 'gjestgiver', { x: 820 }, 1000], ['hide', 'mynter'], ['fx', 'poof', 620, 700], ['kind', 'bukk', 'bukk2'], ['go', 'gjestgiver', { x: 1900 }, 1400]] },
        { n: 'Morgenen etter gikk gutten. Da han kom hjem til moren, sa han: «Nordenvinden er en snill mann likevel. Nå ga han meg en bukk som kan gjøre gullpenger, bare jeg sier: Min bukk, gjør penger!»', do: [['bg', 'stue'], ['show', 'mor'], ['mood', 'gutt', 'happy'], ['put', 'gutt', { x: 1000, flip: true }], ['put', 'bukk', { x: 740, flip: true }]] },
        { n: '«Det er ikke annet enn snakk», sa moren. «Jeg tror det ikke før jeg ser det.»' },
        { n: '«Min bukk, gjør penger!» sa gutten. Men det ble nok ikke penger, det bukken gjorde.', do: [['show', 'lort'], ['put', 'lort', { x: 880 }], ['mood', 'gutt', 'scared']] },
      ],
    },
    {
      id: 'kjeppen', title: 'Den gamle kjeppen', bg: 'vindfjell',
      actors: { gutt: gutt0, vind, kjepp: { kind: 'kjepp', x: 800, y: 840, s: 1, hide: true } },
      steps: [
        { n: 'Gutten gikk til nordenvinden igjen. Han sa at bukken ikke dugde til noe, og at han ville ha rett for melet.', do: [guttInn, ['mood', 'gutt', 'angry']] },
        { n: '«Ja, nå har jeg ikke annet å gi deg enn den gamle kjeppen som står borte i kroken», sa nordenvinden. «Men den er slik at når du sier: Min kjepp, slå på! så slår den, helt til du sier: Min kjepp, stå still!»', do: [['show', 'kjepp'], ['fx', 'sparkle', 800, 720]] },
        { task: 'drag', say: 'Dra kjeppen bort til gutten!', item: 'kjepp', target: 'gutt', s: 0.9 },
        { n: 'Gutten takket og gikk.', do: [['hide', 'kjepp'], ['kind', 'gutt', 'guttkjepp'], ['mood', 'gutt', 'happy']] },
      ],
    },
    {
      id: 'natta', title: 'Min kjepp, slå på!', bg: 'kro',
      actors: {
        duk: { kind: 'duk', x: 830, y: 622, s: 1, hide: true },
        bukk: { kind: 'pengebukk', x: 1900, y: 830, s: 0.75, flip: true },
        gutt: { kind: 'gutt', x: 220, y: 810, s: 0.9 },
        kjepp: { kind: 'kjepp', x: 420, y: 830, s: 1 },
        gjestgiver: { kind: 'gjestgiver', x: 1350, y: 810, s: 1, flip: true },
      },
      steps: [
        { n: 'Veien var lang, så han gikk inn til gjestgiveren den kvelden også. Men nå skjønte gutten hvordan det hadde gått med duken og bukken.' },
        { n: 'Derfor la han seg straks til å snorke på benken, og lot som han sov.', do: [['mood', 'gutt', 'sleep']] },
        { n: 'Gjestgiveren tenkte at kjeppen nok også kunne noe. Han fant en som lignet, og ville bytte.', do: [['mood', 'gjestgiver', 'happy'], ['go', 'gjestgiver', { x: 640 }, 1600]] },
        { n: 'Men i det samme han skulle ta den, ropte gutten: «Min kjepp, slå på!»', do: [['mood', 'gutt', 'angry'], ['mood', 'gjestgiver', 'scared'], ['put', 'gjestgiver', { flip: false }], ['go', 'gjestgiver', { x: 1250 }, 700]] },
        { task: 'flap', say: 'Trykk fort! Kjeppen jager gjestgiveren rundt i stua!', bird: 'kjepp', taps: 8, to: [1120, 760], sfx: 'pop' },
        { n: 'Og kjeppen til å slå, så gjestgiveren hoppet både over bord og benker, og ropte og skrek.', do: [['go', 'gjestgiver', { x: 830, y: 560 }, 500], ['go', 'gjestgiver', { x: 500, y: 810 }, 500], ['go', 'kjepp', { x: 700, y: 700 }, 800], ['go', 'gjestgiver', { x: 1300, y: 810 }, 700], ['go', 'kjepp', { x: 1160, y: 760 }, 700]] },
        { n: '«Å, be kjeppen holde opp! Du skal få igjen både duken og bukken!» ropte gjestgiveren.', do: [['put', 'gjestgiver', { flip: true }]] },
        { n: 'Da gutten syntes gjestgiveren hadde fått nok, sa han: «Min kjepp, stå still!»', do: [['go', 'kjepp', { x: 360, y: 830 }, 900], ['mood', 'gutt', 'happy']] },
        { n: 'Så tok han duken og stakk den i lomma, og kjeppen tok han i hånden. Han bandt en snor om hornene på bukken, og gikk hjem med alt sammen.', do: [['show', 'duk'], ['go', 'bukk', { x: 1000 }, 1400], ['mood', 'gjestgiver', 'sad']] },
      ],
    },
    {
      id: 'slutt', title: 'God betaling for melet', bg: 'stue',
      actors: {
        mor: { kind: 'gammelmor', x: 370, y: 810, s: 0.95 },
        gutt: { kind: 'guttkjepp', x: 830, y: 810, s: 0.9, flip: true },
        duk: { kind: 'duk', x: 590, y: 840, s: 0.9 },
        bukk: { kind: 'pengebukk', x: 1010, y: 830, s: 0.7, flip: true },
        mynter: { kind: 'mynter', x: 900, y: 850, s: 0.9, hide: true },
      },
      steps: [
        { n: 'Og denne gangen hadde han de riktige tingene med seg hjem til moren.', do: [['mood', 'gutt', 'happy']] },
        { task: 'reveal', say: 'Trykk på duken, så sier vi trylleordene!', target: 'duk' },
        { n: 'Nå dekket duken opp, og bukken gjorde gullpenger. Det var god betaling for melet!', do: [['kind', 'duk', 'dukmat'], ['fx', 'sparkle', 590, 740], ['show', 'mynter'], ['mood', 'mor', 'happy'], ['mood', 'bukk', 'happy']] },
        { n: 'Snipp, snapp, snute, så var eventyret ute.' },
      ],
    },
  ],
  quiz: [
    { q: 'Hva tok nordenvinden fra gutten?', opts: [{ t: 'Lua', e: '🧢' }, { t: 'Melet', e: '🥣' }, { t: 'Skoene', e: '👞' }], a: 1 },
    { q: 'Hva kunne duken gjøre?', opts: [{ t: 'Dekke opp med mat', e: '🍗' }, { t: 'Fly', e: '🕊️' }, { t: 'Synge', e: '🎵' }], a: 0 },
    { q: 'Hva gjorde bukken når gutten sa trylleordene?', opts: [{ t: 'Den danset', e: '💃' }, { t: 'Den sovnet', e: '😴' }, { t: 'Den gjorde gullpenger', e: '🪙' }], a: 2 },
    { q: 'Hvem byttet ut tingene til gutten?', opts: [{ t: 'Moren', e: '👵' }, { t: 'De hos gjestgiveren', e: '🏠' }, { t: 'Nordenvinden', e: '🌬️' }], a: 1 },
    { q: 'Hva sa gutten for å stoppe kjeppen?', opts: [{ t: 'Min kjepp, stå still!', e: '✋' }, { t: 'Min kjepp, slå på!', e: '👉' }, { t: 'Min kjepp, gjør penger!', e: '🪙' }], a: 0 },
  ],
});
})();
