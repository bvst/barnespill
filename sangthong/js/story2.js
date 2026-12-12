'use strict';
/* Sang Thong – del 2: Hos jak-mor Phanthurat. Se js/story.js for hvordan scener og steg er bygd opp. */
var RK = window.RK = window.RK || {};
RK.PARTS.push({
  id: 2, title: 'Jak-mor Phanthurat', th: 'นางพันธุรัต', tr: 'naang phan-thu-rat', ready: true,
  blurb: 'Gutten vokser opp hos en jak-dame som er glad i ham. Men det er noe han ikke får lov til å se.',
  scenes: [
    {
      id: 'arrive', title: 'Byen til jakene', bg: 'yakcity',
      actors: {
        phanthurat: { kind: 'phanthuratyak', x: 1050, y: 800, s: 1, flip: true },
        maid: { kind: 'phanthuratyak', x: 1320, y: 800, s: 0.8, flip: true },
        boat: { kind: 'boat', x: -300, y: 840, s: 0.8 },
        sang: { kind: 'sangboy', x: -300, y: 790, s: 0.55 },
      },
      steps: [
        { n: 'Gullbåten kom til en by der det bodde jak. «{th:ยักษ์=Jak}» er det thailandske ordet for troll.', word: 'yak' },
        { n: 'Dronningen i byen het {phanthurat}. Hun hadde ingen barn, og hun ønsket seg et barn så veldig.', do: [['mood', 'phanthurat', 'sad']] },
        { n: 'Da hun fikk høre om gutten i gullbåten, ble hun kjempeglad! Men hun ville ikke skremme ham.', do: [['mood', 'phanthurat', 'happy']] },
        { n: 'Så hun og alle jakene i byen forvandlet seg til mennesker. Poff!', do: [['fx', 'poof', 1050, 600], ['kind', 'phanthurat', 'phanthurat'], ['fx', 'poof', 1320, 620], ['kind', 'maid', 'yakmaid']] },
        { n: 'Så kom båten inn til land.', do: [['go', 'boat', { x: 380 }, 1600], ['go', 'sang', { x: 380 }, 1600], ['go', 'sang', { x: 640, y: 800 }, 700]] },
        { task: 'tapNames', say: 'Trykk på dem, og si hei!', targets: ['phanthurat', 'sang'] },
        { n: '{phanthurat} ble moren til {sang}. Hun var glad i ham av hele sitt hjerte.', do: [['go', 'phanthurat', { x: 840 }, 800], ['mood', 'sang', 'happy']], word: 'rak' },
      ],
    },
    {
      id: 'forbidden', title: 'Det som ikke var lov', bg: 'yakcity',
      actors: {
        phanthurat: { kind: 'phanthurat', x: 950, y: 800, s: 1, flip: true },
        sang: { kind: 'sangteen', x: 620, y: 800, s: 0.9 },
      },
      steps: [
        { n: 'Årene gikk. {sang} ble stor. Nå var han femten år.' },
        { n: '«Du må aldri gå til de to brønnene,» sa {phanthurat}. «Og aldri inn i tårnet. Og aldri inn på kjøkkenet.»', do: [['mood', 'phanthurat', 'angry']] },
        { n: 'Så dro hun ut i skogen, slik hun ofte gjorde. Da var hun borte i mange dager.', do: [['mood', 'phanthurat', 'calm'], ['go', 'phanthurat', { x: 1800, flip: false }, 1600]] },
        { n: 'Men {sang} var nysgjerrig. Hva var det mor gjemte?', do: [['mood', 'sang', 'happy']] },
      ],
    },
    {
      id: 'wells', title: 'De to brønnene', bg: 'wellroom',
      actors: {
        silver: { kind: 'wellsilver', x: 380, y: 810, s: 1.1 },
        gold: { kind: 'wellgold', x: 1220, y: 810, s: 1.1 },
        sang: { kind: 'sangteen', x: 800, y: 800, s: 0.9 },
        phanthurat: { kind: 'phanthurat', x: 1900, y: 800, s: 1, flip: true },
      },
      steps: [
        { n: 'Først fant han de to brønnene. Brønn heter «{th:บ่อ=bo}» på thai.', word: 'bo' },
        { n: 'I brønnen til venstre var det sølv.', do: [['go', 'sang', { x: 620, flip: true }, 600]], word: 'ngoen' },
        { n: 'Og i brønnen til høyre var det gull!', do: [['go', 'sang', { x: 980, flip: false }, 800]], word: 'thong' },
        { task: 'reveal', say: 'Trykk på gullbrønnen, så dypper han fingeren i gullet!', target: 'gold' },
        { n: 'Fingeren hans ble til gull! Han gned og gned, men gullet ville ikke gå av.', do: [['fx', 'sparkle', 1100, 600], ['mood', 'sang', 'scared']], word: 'niu' },
        { n: 'Han surret en tøybit rundt fingeren. Da mor kom hjem, sa han: «Jeg skar meg på en kniv.»', do: [['go', 'sang', { x: 800 }, 600], ['go', 'phanthurat', { x: 1080 }, 1200], ['mood', 'sang', 'sad']] },
      ],
    },
    {
      id: 'tower', title: 'Tårnet', bg: 'wellroom',
      actors: {
        ngoskin: { kind: 'ngoskin', x: 360, y: 800, s: 1 },
        shoes: { kind: 'shoes', x: 1100, y: 800, s: 1.2 },
        staff: { kind: 'staff', x: 1380, y: 800, s: 1 },
        sang: { kind: 'sangteen', x: 700, y: 800, s: 0.9 },
      },
      steps: [
        { n: 'En annen dag kikket han inn på kjøkkenet. Der lå det store bein etter tigre og elefanter. Da skjønte han det: Moren hans var en jak!', do: [['mood', 'sang', 'scared']] },
        { n: 'Så gikk han inn i tårnet. Der fant han tre rare ting.', do: [['mood', 'sang', 'calm']] },
        { task: 'countTap', say: 'Trykk på tingene i tårnet, og tell dem på thai!', targets: ['ngoskin', 'shoes', 'staff'] },
        { n: 'Den første var en forkledning. Den som tar den på, blir svart, med krøllete hår, og ser helt annerledes ut. Den heter {th:เงาะ=Ngo}.' },
        { n: 'Den andre var et par sko av krystall. Med dem kan man fly!', word: 'rongthao' },
        { n: 'Den tredje var en stav av gull.', word: 'maithao' },
        { n: '{sang} prøvde tingene. Han fløy ut av vinduet, og inn igjen! Så la han alt pent tilbake.', do: [['go', 'sang', { x: 800, y: 420 }, 700], ['go', 'sang', { x: 700, y: 800 }, 700], ['mood', 'sang', 'happy']], word: 'bin' },
      ],
    },
    {
      id: 'bath', title: 'Gullbadet', bg: 'wellroom',
      actors: {
        gold: { kind: 'wellgold', x: 1220, y: 810, s: 1.1 },
        ngoskin: { kind: 'ngoskin', x: 330, y: 800, s: 1 },
        sang: { kind: 'sangteen', x: 800, y: 800, s: 0.9 },
      },
      steps: [
        { n: '{sang} lengtet etter sin første mamma. Han ville dra og lete etter henne.', do: [['mood', 'sang', 'sad']] },
        { n: 'En natt da {phanthurat} var ute, badet han hele seg i gullbrønnen.', do: [['go', 'sang', { x: 1220, y: 700 }, 800]] },
        { n: 'Nå var han av gull, fra topp til tå!', do: [['fx', 'sparkle', 1220, 560], ['kind', 'sang', 'sang'], ['go', 'sang', { x: 900, y: 800 }, 700], ['mood', 'sang', 'happy']] },
        { task: 'drag', say: 'Hjelp {sang} å kle seg ut. Dra forkledningen bort til ham!', item: 'ngoskin', target: 'sang' },
        { n: 'Poff! Nå var han {ngo}. Ingen kunne se gullet.', do: [['hide', 'ngoskin'], ['fx', 'poof', 900, 620], ['kind', 'sang', 'ngo']] },
        { n: 'Han gråt litt, for han var glad i jak-moren sin også. Så tok han på seg skoene og grep staven.', do: [['mood', 'sang', 'sad']] },
        { n: 'Og så fløy han av sted.', do: [['bg', 'sky'], ['hide', 'gold'], ['put', 'sang', { x: 250, y: 700, s: 0.7 }]] },
        { task: 'flap', say: 'Trykk fort på skjermen for å fly!', bird: 'sang', taps: 10, to: [1350, 330], sfx: 'whoosh' },
      ],
    },
    {
      id: 'mountain', title: 'Fjellet', bg: 'mountain',
      actors: {
        sang: { kind: 'sang', x: 800, y: 330, s: 0.5 },
        phanthurat: { kind: 'phanthuratyak', x: -250, y: 800, s: 1.05 },
        stone: { kind: 'mantrastone', x: 1130, y: 800, s: 1, hide: true },
      },
      steps: [
        { n: 'Han fløy i sju netter. Til slutt kom han til et høyt fjell. Der tok han av forkledningen og hvilte.', word: 'phukhao' },
        { n: 'Da {phanthurat} kom hjem, var gutten borte. Hun løp etter ham. Nå var hun en jak igjen.', do: [['go', 'phanthurat', { x: 480 }, 1600], ['mood', 'phanthurat', 'sad']] },
        { n: 'Hun prøvde å klatre opp. Men fjellet var for bratt, og hun gled ned igjen.', do: [['go', 'phanthurat', { x: 560, y: 640 }, 700], ['go', 'phanthurat', { x: 480, y: 800 }, 600]] },
        { n: '«Kom ned, barnet mitt!» ropte hun. «Jeg er ikke sint. Skoene og staven og forkledningen kan du få.»' },
        { n: 'Men {sang} torde ikke komme ned.', do: [['mood', 'sang', 'scared']] },
        { n: 'Da skrev {phanthurat} et trylleord på fjellveggen. Den som sier det, kan kalle på alle fisker og alle dyr. Det var gaven hennes til ham.', do: [['show', 'stone'], ['fx', 'sparkle', 1130, 680]] },
        { n: '{phanthurat} gråt så mye at hjertet hennes brast. Og så døde hun.', do: [['mood', 'phanthurat', 'sad']] },
        { n: 'Da løp {sang} ned fra fjellet. Han bøyde seg ved føttene hennes og gråt. «Unnskyld, mor,» sa han.', do: [['go', 'sang', { x: 760, y: 800, s: 0.9, flip: true }, 1400], ['mood', 'sang', 'sad']], word: 'khothot' },
        { n: 'Han ba jakene bære henne hjem og ta godt vare på henne. Aldri skulle han glemme jak-moren som var så glad i ham.' },
        { n: 'Så lærte han seg trylleordet, tok på forkledningen og fløy videre. Det får du høre om i neste del.', do: [['fx', 'poof', 760, 620], ['kind', 'sang', 'ngo'], ['go', 'sang', { x: 1800, y: 200, flip: false }, 1800]] },
      ],
    },
  ],
  quiz: [
    { q: 'Hva var {phanthurat} egentlig?', opts: [{ t: 'En fugl', e: '🐦' }, { t: 'En jak', e: '👹' }, { t: 'En fisk', e: '🐟' }], a: 1 },
    { q: 'Hvorfor forvandlet jakene seg til mennesker?', opts: [{ t: 'For ikke å skremme gutten', e: '🤗' }, { t: 'For å lure kongen', e: '👑' }, { t: 'Fordi det regnet', e: '🌧️' }], a: 0 },
    { listen: 'yak', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'gull', e: '✨' }, { t: 'sko', e: '👟' }, { t: 'troll', e: '👹' }], a: 2 },
    { q: 'Hva var det i de to brønnene?', opts: [{ t: 'Vann og melk', e: '🥛' }, { t: 'Sølv og gull', e: '✨' }, { t: 'Fisk og ris', e: '🍚' }], a: 1 },
    { q: 'Hva skjedde med fingeren til {sang}?', opts: [{ t: 'Den ble til gull', e: '☝️' }, { t: 'Den ble grønn', e: '🟢' }, { t: 'Den forsvant', e: '💨' }], a: 0 },
    { listen: 'thong', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'gull', e: '✨' }, { t: 'fjell', e: '⛰️' }, { t: 'finger', e: '☝️' }], a: 0 },
    { q: 'Hva kunne skoene av krystall?', opts: [{ t: 'Synge', e: '🎵' }, { t: 'Svømme', e: '🏊' }, { t: 'Fly', e: '🕊️' }], a: 2 },
    { q: 'Hvilken gave ga {phanthurat} til {sang} ved fjellet?', opts: [{ t: 'Et trylleord', e: '🪄' }, { t: 'En hest', e: '🐴' }, { t: 'Et skjell', e: '🐚' }], a: 0 },
    { listen: 'khothot', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'hei', e: '🙏' }, { t: 'unnskyld', e: '🥺' }, { t: 'brønn', e: '🪣' }], a: 1 },
  ],
});
