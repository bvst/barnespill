'use strict';
/* Sang Thong – del 3: Chao Ngo og blomsterkransen. Se js/story.js for hvordan scener og steg er bygd opp. */
var RK = window.RK = window.RK || {};
RK.PARTS.push({
  id: 3, title: 'Chao Ngo og blomsterkransen', th: 'เจ้าเงาะ', tr: 'tjao ngå', ready: true,
  blurb: 'Gullprinsen gjemmer seg i forkledningen. Bare prinsesse Rochana ser hvem han egentlig er.',
  scenes: [
    {
      id: 'kids', title: 'Barna ved rismarkene', bg: 'ricefield',
      actors: {
        sang: { kind: 'ngo', x: -250, y: 300, s: 0.7 },
        kid1: { kind: 'kid1', x: 1000, y: 800, s: 0.6, flip: true },
        kid2: { kind: 'kid2', x: 1130, y: 810, s: 0.55, flip: true },
        flower: { kind: 'flower', x: 900, y: 760, s: 1.2, hide: true },
      },
      steps: [
        { n: '{sang} landet ved rismarkene utenfor en stor by.', do: [['go', 'sang', { x: 420, y: 800, s: 0.9 }, 1600]], word: 'mueang' },
        { n: 'Han hadde forkledningen på. Nå kalte alle ham {ngo}.' },
        { n: 'Noen barn som gjette kuer, fikk øye på ham. Først ble de redde og løp.', do: [['mood', 'kid1', 'scared'], ['mood', 'kid2', 'scared'], ['go', 'kid1', { x: 1250 }, 500], ['go', 'kid2', { x: 1380 }, 500]], word: 'dek' },
        { n: 'Men {ngo} var morsom og leken. Snart lekte de sammen, og barna delte matpakka si med ham.', do: [['mood', 'kid1', 'happy'], ['mood', 'kid2', 'happy'], ['go', 'kid1', { x: 760 }, 800], ['go', 'kid2', { x: 900 }, 800], ['mood', 'sang', 'happy']] },
        { n: '{ngo} elsket røde blomster. Blomst heter «{th:ดอกไม้=dok mai}» på thai.', do: [['go', 'kid1', { x: 1180 }, 600], ['go', 'kid2', { x: 1320 }, 600], ['show', 'flower']], word: 'dokmai' },
        { n: 'Og rød heter «{th:แดง=daeng}».', word: 'daeng' },
        { task: 'chase', say: 'Barna vifter med en rød blomst. Trykk på blomsten, så løper {ngo} etter!', target: 'flower', hunter: 'sang', spots: [[1300, 720, 1.2], [700, 760, 1.2], [1150, 740, 1.2]] },
        { n: '{ngo} sa aldri et eneste ord. Så ingen visste hvem han var. Han ble boende der og passet på markene.', do: [['hide', 'flower']] },
      ],
    },
    {
      id: 'seven', title: 'De sju prinsessene', bg: 'samoncity',
      actors: {
        samon: { kind: 'samon', x: 170, y: 800, s: 0.95 },
        montha: { kind: 'montha', x: 350, y: 800, s: 0.9 },
        d1: { kind: 'sis1', x: 560, y: 800, s: 0.7 },
        d2: { kind: 'sis2', x: 700, y: 800, s: 0.7 },
        d3: { kind: 'sis3', x: 840, y: 800, s: 0.7 },
        d4: { kind: 'sis4', x: 980, y: 800, s: 0.7 },
        d5: { kind: 'sis5', x: 1120, y: 800, s: 0.7 },
        d6: { kind: 'sis6', x: 1260, y: 800, s: 0.7 },
        rochana: { kind: 'rochana', x: 1410, y: 800, s: 0.72 },
      },
      steps: [
        { n: 'I byen bodde kong {samon} og dronning {montha}. De hadde sju døtre.' },
        { task: 'countTap', say: 'Trykk på prinsessene, og tell dem på thai!', targets: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'rochana'] },
        { n: 'Sju heter «{th:เจ็ด=tjet}» på thai.', word: 'chet' },
        { n: 'Den yngste prinsessen het {rochana}.', do: [['go', 'rochana', { y: 760 }, 250], ['go', 'rochana', { y: 800 }, 250], ['mood', 'rochana', 'happy']], word: 'chaoying' },
        { n: 'Kongen ville at døtrene skulle gifte seg. Hver prinsesse skulle velge selv. Hun skulle kaste en blomsterkrans til den hun ville ha.', word: 'phuangmalai' },
      ],
    },
    {
      id: 'choose', title: 'Hvem velger Rochana?', bg: 'throne',
      actors: {
        samon: { kind: 'samon', x: 200, y: 800, s: 0.95 },
        rochana: { kind: 'rochana', x: 520, y: 800, s: 0.9 },
        garland: { kind: 'garland', x: 660, y: 700, s: 1 },
        p1: { kind: 'prince1', x: 1000, y: 800, s: 0.85, flip: true },
        p2: { kind: 'prince2', x: 1180, y: 800, s: 0.85, flip: true },
        p3: { kind: 'prince3', x: 1360, y: 800, s: 0.85, flip: true },
        sang: { kind: 'ngo', x: 1900, y: 800, s: 0.9, flip: true },
      },
      steps: [
        { n: 'Prinser fra hundre og én byer kom til slottet. De seks eldste søstrene kastet hver sin krans til en prins.' },
        { n: 'Men {rochana} ville ikke ha noen av dem.', do: [['mood', 'rochana', 'sad'], ['go', 'p1', { x: 1900 }, 1400], ['go', 'p2', { x: 1950 }, 1400], ['go', 'p3', { x: 2000 }, 1400]] },
        { n: 'Da kalte kongen inn alle mennene i hele byen. Men {rochana} valgte fortsatt ingen.', do: [['mood', 'samon', 'angry']] },
        { n: '«Hent {ngo} fra rismarkene, da!» ropte kongen sint. Men {ngo} var så sterk at soldatene ikke klarte å dra ham med. Tauet røk!' },
        { n: 'Da fortalte barna et triks: «Bind røde blomster på en pinne!» Og {ngo} løp etter blomstene, helt inn i slottet.', do: [['go', 'sang', { x: 1150 }, 1500], ['mood', 'sang', 'happy']] },
        { n: 'Alle lo. Men {rochana} så noe som ingen andre så.' },
        { task: 'reveal', say: 'Trykk på {ngo} for å se det {rochana} så!', target: 'sang' },
        { n: 'Inni forkledningen skinte det. Der sto en prins av gull!', do: [['fx', 'sparkle', 1150, 600], ['kind', 'sang', 'sang'], ['mood', 'rochana', 'happy']] },
        { task: 'drag', say: 'Hjelp {rochana} å velge. Dra blomsterkransen bort til ham!', item: 'garland', target: 'sang' },
        { n: '{rochana} hadde valgt {ngo}! Alle de andre så bare forkledningen.', do: [['kind', 'sang', 'ngo'], ['mood', 'samon', 'angry']] },
      ],
    },
    {
      id: 'hut', title: 'Hytta ved rismarkene', bg: 'ricefield',
      actors: {
        rochana: { kind: 'rochana', x: 150, y: 800, s: 0.85 },
        sang: { kind: 'ngo', x: 330, y: 800, s: 0.9 },
      },
      steps: [
        { n: 'Kongen ble rasende. «Da får dere bo i en hytte, langt borte ved enden av rismarkene!»', word: 'krathom' },
        { n: 'Rismark heter «{th:นา=na}» på thai.', word: 'na' },
        { task: 'walk', say: 'Trykk på skjermen for å gå til hytta!', group: ['rochana', 'sang'], taps: 5, dx: 150 },
        { n: 'Søstrene lo av {rochana}. Men hun var glad. Hun visste hvem mannen hennes var. Og han var snill.', do: [['mood', 'rochana', 'happy']], word: 'chaidi' },
        { n: 'I hytta tullet og sang {ngo}, og trommet på en kurv, så {rochana} måtte le.', do: [['go', 'sang', { y: 740 }, 200], ['go', 'sang', { y: 800 }, 200], ['go', 'sang', { y: 740 }, 200], ['go', 'sang', { y: 800 }, 200], ['mood', 'sang', 'happy']] },
        { n: 'Men forkledningen ville han ikke ta av når andre så på. Hvordan skal det gå? Det får du høre om i neste del.' },
      ],
    },
  ],
  quiz: [
    { q: 'Hva kalte folk {sang} da han hadde forkledningen på?', opts: [{ t: 'Chao Ngo', e: '🌺' }, { t: 'Jak', e: '👹' }, { t: 'Ta', e: '👴' }], a: 0 },
    { q: 'Hva var det {ngo} elsket å løpe etter?', opts: [{ t: 'Høner', e: '🐔' }, { t: 'Røde blomster', e: '🌺' }, { t: 'Baller', e: '⚽' }], a: 1 },
    { listen: 'dokmai', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'by', e: '🏯' }, { t: 'hytte', e: '🛖' }, { t: 'blomst', e: '🌺' }], a: 2 },
    { q: 'Hvor mange døtre hadde kong {samon}?', opts: [{ t: 'Tre', e: '3️⃣' }, { t: 'Sju', e: '7️⃣' }, { t: 'Ti', e: '🔟' }], a: 1 },
    { q: 'Hva kastet prinsessene til den de valgte?', opts: [{ t: 'En blomsterkrans', e: '💮' }, { t: 'En ball', e: '⚽' }, { t: 'En sko', e: '👟' }], a: 0 },
    { listen: 'daeng', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'rød', e: '🔴' }, { t: 'sju', e: '7️⃣' }, { t: 'snill', e: '😊' }], a: 0 },
    { q: 'Hva så {rochana} inni forkledningen?', opts: [{ t: 'En høne', e: '🐔' }, { t: 'En jak', e: '👹' }, { t: 'En prins av gull', e: '✨' }], a: 2 },
    { q: 'Hvor måtte {rochana} og {ngo} bo?', opts: [{ t: 'I slottet', e: '🏯' }, { t: 'I en hytte ved rismarkene', e: '🛖' }, { t: 'I en båt', e: '⛵' }], a: 1 },
    { listen: 'chaoying', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'rismark', e: '🌾' }, { t: 'barn', e: '🧒' }, { t: 'prinsesse', e: '👸' }], a: 2 },
  ],
});
