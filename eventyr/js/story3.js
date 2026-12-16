'use strict';
/* Norske eventyr – del 3: Askeladden som kappåt med trollet. */
var RK = window.RK = window.RK || {};
(function () {
const hogg = '«Dersom du hogger i min skog, skal jeg ta deg!»';
const trollInn = [['go', 'troll', { x: 1180 }, 900], ['mood', 'troll', 'angry']];

RK.PARTS.push({
  id: 3, title: 'Askeladden som kappåt med trollet', e: '🥣', ready: true,
  blurb: 'Brødrene blir skremt av trollet i skogen. Men Askeladden har en ost i skreppa, og han er lur.',
  scenes: [
    {
      id: 'garden', title: 'Bonden og de tre sønnene', bg: 'gard',
      actors: {
        far: { kind: 'far', x: 620, y: 810, s: 1 },
        bror1: { kind: 'bror1', x: 860, y: 810, s: 1 },
        bror2: { kind: 'bror2', x: 1080, y: 810, s: 0.95 },
        askeladd: { kind: 'askeladd', x: 1290, y: 810, s: 0.85 },
      },
      steps: [
        { n: 'Det var en gang en bonde som hadde tre sønner. Han var fattig og gammel og skrøpelig, og sønnene ville ikke gjøre noe.' },
        { task: 'tapNames', say: 'Trykk på hver av dem, og si hei!', targets: ['far', 'bror1', 'bror2', 'askeladd'] },
        { n: 'Til gården hørte det en stor, god skog. Den ville faren at guttene skulle hogge i, så de kunne få betalt noe av gjelden.' },
        { n: 'Langt om lenge fikk han dem med på det, og den eldste skulle ut og hogge først.', do: [['kind', 'bror1', 'bror1oks'], ['go', 'bror1', { x: 1800 }, 2400]] },
      ],
    },
    {
      id: 'brodrene', title: 'Trollet i skogen', bg: 'granskog',
      actors: {
        gran: { kind: 'gran', x: 760, y: 820, s: 0.95 },
        bror1: { kind: 'bror1oks', x: 480, y: 810, s: 1 },
        bror2: { kind: 'bror2oks', x: -200, y: 810, s: 0.95 },
        troll: { kind: 'troll', x: 1900, y: 820, s: 0.85, flip: true },
      },
      steps: [
        { n: 'Da han var kommet bort i skogen og hadde begynt å hogge på en skjegget gran, kom det et stort, digert troll.', do: trollInn },
        { n: hogg + ' sa trollet.' },
        { n: 'Da gutten hørte det, kastet han øksa og løp hjem igjen så fort han kunne.', do: [['mood', 'bror1', 'scared'], ['kind', 'bror1', 'bror1'], ['put', 'bror1', { flip: true }], ['go', 'bror1', { x: -300 }, 1200]] },
        { n: 'Han kom helt andpusten hjem og fortalte hva som hadde hendt. Men faren sa han var et harehjerte. Trollene hadde aldri skremt ham fra å hogge da han var ung.', do: [['go', 'troll', { x: 1900 }, 1200]] },
        { n: 'Dagen etter skulle den andre sønnen av sted, og da gikk det nettopp på samme vis.', do: [['go', 'bror2', { x: 480 }, 1500]] },
        { n: 'Da han hadde hogd en stund på grana, kom trollet til ham også. ' + hogg, do: trollInn },
        { n: 'Gutten torde nesten ikke se på trollet. Han kastet øksa og løp, like fort som broren. Og da han kom hjem, ble faren sint.', do: [['mood', 'bror2', 'scared'], ['kind', 'bror2', 'bror2'], ['put', 'bror2', { flip: true }], ['go', 'bror2', { x: -300 }, 1200]] },
      ],
    },
    {
      id: 'nisten', title: 'Askeladden vil prøve', bg: 'gard',
      actors: {
        mor: { kind: 'mor', x: 520, y: 810, s: 0.95 },
        bror1: { kind: 'bror1', x: 760, y: 810, s: 1 },
        bror2: { kind: 'bror2', x: 960, y: 810, s: 0.95 },
        askeladd: { kind: 'askeladd', x: 1230, y: 810, s: 0.85 },
        ost: { kind: 'ost', x: 640, y: 830, s: 1, hide: true },
      },
      steps: [
        { n: 'Den tredje dagen ville Askeladden av sted.', do: [['mood', 'askeladd', 'happy']] },
        { n: '«Ja, du!» sa de to eldste. «Du skal vel klare det, du som aldri har vært utenfor stuedøra!»', do: [['mood', 'bror1', 'happy'], ['mood', 'bror2', 'happy']] },
        { n: 'Askeladden svarte ikke stort på det. Han ba bare om å få skikkelig niste med seg.' },
        { n: 'Mor hadde ikke noe pålegg. Derfor hengte hun på gryta og lagde en ost til ham.', do: [['show', 'ost'], ['fx', 'sparkle', 640, 760]] },
        { task: 'drag', say: 'Hjelp Askeladden å pakke nista. Dra osten bort til ham!', item: 'ost', target: 'askeladd' },
        { n: 'Osten la han i skreppa, og så gikk han av sted.', do: [['hide', 'ost'], ['kind', 'askeladd', 'askeladdoks'], ['go', 'askeladd', { x: 1800 }, 2000]] },
      ],
    },
    {
      id: 'osten', title: 'Den hvite steinen', bg: 'granskog',
      actors: {
        gran: { kind: 'gran', x: 760, y: 820, s: 0.95 },
        askeladd: { kind: 'askeladdoks', x: 480, y: 810, s: 0.85 },
        troll: { kind: 'troll', x: 1900, y: 820, s: 0.85, flip: true },
        ost: { kind: 'ost', x: 600, y: 640, s: 0.9, hide: true },
      },
      steps: [
        { task: 'flap', say: 'Hjelp Askeladden å hogge. Trykk fort på skjermen!', bird: 'askeladd', taps: 6, to: [520, 810], sfx: 'step' },
        { n: 'Da han hadde hogd en liten stund, kom trollet til ham også. ' + hogg, do: trollInn },
        { n: 'Men gutten var ikke sen. Han sprang bort i skogen etter osten.', do: [['kind', 'askeladd', 'askeladd'], ['mood', 'askeladd', 'angry'], ['show', 'ost']] },
        { task: 'flap', say: 'Klem osten! Trykk fort, fort!', bird: 'ost', taps: 8, to: [600, 660], sfx: 'pop' },
        { n: 'Han krystet osten så mysa skvatt.', do: [['fx', 'sparkle', 600, 620], ['put', 'ost', { s: 0.6 }], ['mood', 'troll', 'scared']] },
        { n: '«Tier du ikke still», skrek han til trollet, «skal jeg klemme deg, som jeg klemmer vannet av denne hvite steinen!»' },
        { n: '«Nei, kjære, spar meg!» sa trollet. «Jeg skal hjelpe deg å hogge.»' },
        { n: 'Ja, da skulle gutten spare ham.', do: [['hide', 'ost'], ['mood', 'askeladd', 'happy']] },
      ],
    },
    {
      id: 'hogsten', title: 'Trollet hogger', bg: 'granskog',
      actors: {
        t1: { kind: 'gran2', x: 300, y: 800, s: 0.75 }, t2: { kind: 'gran2', x: 520, y: 830, s: 0.8 }, t3: { kind: 'gran2', x: 760, y: 800, s: 0.75 },
        t4: { kind: 'gran2', x: 1000, y: 830, s: 0.8 }, t5: { kind: 'gran2', x: 1420, y: 820, s: 0.8 },
        askeladd: { kind: 'askeladd', x: 130, y: 830, s: 0.8 },
        troll: { kind: 'troll', x: 1210, y: 830, s: 0.8, flip: true },
      },
      steps: [
        { task: 'countTap', say: 'Nå hogger trollet for Askeladden. Trykk på trærne, og tell!', targets: ['t1', 't2', 't3', 't4', 't5'], kindTo: 'stubbe' },
        { n: 'Trollet var flink til å hogge, så de fikk hogd mange, mange trær den dagen.', do: [['mood', 'askeladd', 'happy']] },
        { n: 'Da det led mot kvelden, sa trollet: «Nå kan du bli med meg hjem. Det er nærmere til meg enn til deg.»', do: [['mood', 'troll', 'happy']] },
      ],
    },
    {
      id: 'berget', title: 'Hjemme hos trollet', bg: 'berg',
      actors: {
        ved: { kind: 'ved', x: 800, y: 830, s: 1.1 },
        flame: { kind: 'flame', x: 800, y: 800, s: 0.8, hide: true },
        gryte: { kind: 'gryte', x: 800, y: 730, s: 1, hide: true },
        b1: { kind: 'botte', x: 560, y: 830, s: 0.9 }, b2: { kind: 'botte', x: 1010, y: 830, s: 0.9 },
        askeladd: { kind: 'askeladd', x: 340, y: 820, s: 0.8 },
        troll: { kind: 'troll', x: 1290, y: 830, s: 0.85, flip: true },
      },
      steps: [
        { n: 'Ja, gutten ble med. Trollet bodde inne i berget. Da de kom dit, skulle trollet gjøre opp varme på peisen, mens gutten skulle gå etter vann til grøtgryta.' },
        { n: 'Men der sto det to jernbøtter, så store og tunge at han ikke orket å lee på dem engang.', do: [['mood', 'askeladd', 'scared']] },
        { n: '«Det er ikke verdt å ta med disse fingerbølene», sa gutten. «Jeg går etter hele brønnen, jeg.»', do: [['mood', 'askeladd', 'happy']] },
        { n: '«Nei, kjære vene», sa trollet, «jeg kan ikke miste brønnen min! Gjør du opp varme, så skal jeg gå etter vann.»', do: [['mood', 'troll', 'scared'], ['go', 'b1', { x: 1800 }, 1800], ['go', 'b2', { x: 1900 }, 1500], ['go', 'troll', { x: 2000 }, 1500]] },
        { task: 'reveal', say: 'Gjør opp varme! Trykk på veden.', target: 'ved' },
        { n: 'Da trollet kom tilbake med vannet, kokte de en skikkelig stor grøtgryte.', do: [['show', 'flame'], ['show', 'gryte'], ['mood', 'troll', 'happy'], ['go', 'troll', { x: 1290 }, 1200]] },
      ],
    },
    {
      id: 'kappeting', title: 'Kappeting', bg: 'berg',
      actors: {
        flame: { kind: 'flame', x: 800, y: 800, s: 0.8 },
        gryte: { kind: 'gryte', x: 800, y: 730, s: 1 },
        askeladd: { kind: 'askeladd', x: 330, y: 820, s: 0.85 },
        skreppe: { kind: 'skreppe', x: 330, y: 730, s: 0.6, hide: true },
        troll: { kind: 'troll', x: 1290, y: 830, s: 0.85, flip: true },
        g1: { kind: 'graut', x: 560, y: 850, s: 0.8 }, g2: { kind: 'graut', x: 680, y: 850, s: 0.8 }, g3: { kind: 'graut', x: 930, y: 850, s: 0.8 },
        g4: { kind: 'graut', x: 560, y: 640, s: 0.8 }, g5: { kind: 'graut', x: 1040, y: 640, s: 0.8 },
      },
      steps: [
        { n: '«Vil du som jeg, skal vi kappete», sa gutten. «Å ja!» svarte trollet. For det tenkte det alltid skulle vinne.', do: [['mood', 'troll', 'happy']] },
        { n: 'De satte seg til bords. Men gutten stjal seg til å ta skinnskreppa og knytte den foran seg.', do: [['show', 'skreppe']] },
        { task: 'countTap', say: 'Gutten øser mer grøt i skreppa enn han spiser selv. Trykk på grøtskålene, og tell!', targets: ['g1', 'g2', 'g3', 'g4', 'g5'],
          dest: [[330, 660, 0.15], [330, 660, 0.15], [330, 660, 0.15], [330, 660, 0.15], [330, 660, 0.15]] },
        { n: 'Da skreppa var full, tok han opp tollekniven sin og rispet en flenge i skreppa. Trollet så på ham, men sa ikke noe.', do: [['mood', 'troll', 'calm']] },
        { n: 'Da de hadde spist en god stund til, la trollet bort skjeen. «Nei, nå orker jeg ikke mer», sa det.', do: [['mood', 'troll', 'sad']] },
        { n: '«Du skal spise!» svarte gutten. «Jeg er knapt halvmett ennå, jeg. Gjør du som jeg gjorde, og skjær hull på magen, så kan du spise så mye du vil.»', do: [['mood', 'askeladd', 'happy']] },
        { n: '«Men det gjør vel fryktelig vondt?» spurte trollet. «Å, ikke noe å snakke om», svarte gutten.', do: [['mood', 'troll', 'scared']] },
        { n: 'Så gjorde trollet som gutten sa. Og da var det ute med trollet.', do: [['fx', 'poof', 1290, 600], ['hide', 'troll']] },
      ],
    },
    {
      id: 'gullet', title: 'Sølv og gull', bg: 'berg',
      actors: {
        gull: { kind: 'gull', x: 1050, y: 840, s: 1.1 },
        askeladd: { kind: 'askeladd', x: 420, y: 820, s: 0.85 },
        far: { kind: 'far', x: 900, y: 810, s: 1, flip: true, hide: true },
      },
      steps: [
        { n: 'Men gutten tok alt det sølv og gull som fantes i berget.', do: [['mood', 'askeladd', 'happy']] },
        { task: 'drag', say: 'Dra gullet bort til Askeladden!', item: 'gull', target: 'askeladd' },
        { n: 'Og så gikk han hjem med det. Med det kunne han få betalt noe av gjelden.', do: [['bg', 'gard'], ['show', 'far'], ['mood', 'far', 'happy'], ['put', 'askeladd', { x: 620, y: 810 }], ['put', 'gull', { x: 760, y: 840, s: 0.8 }]] },
        { n: 'Snipp, snapp, snute, så var eventyret ute.' },
      ],
    },
  ],
  quiz: [
    { q: 'Hva skulle sønnene gjøre i skogen?', opts: [{ t: 'Plukke bær', e: '🫐' }, { t: 'Hogge trær', e: '🪓' }, { t: 'Fiske', e: '🎣' }], a: 1 },
    { q: 'Hva gjorde de to eldste da trollet kom?', opts: [{ t: 'De løp hjem', e: '🏃' }, { t: 'De sang en sang', e: '🎵' }, { t: 'De klatret opp i et tre', e: '🌲' }], a: 0 },
    { q: 'Hva var det egentlig Askeladden klemte vann av?', opts: [{ t: 'En stein', e: '🪨' }, { t: 'En snøball', e: '⚪' }, { t: 'En ost', e: '🧀' }], a: 2 },
    { q: 'Hva kappåt de?', opts: [{ t: 'Grøt', e: '🥣' }, { t: 'Pannekaker', e: '🥞' }, { t: 'Fisk', e: '🐟' }], a: 0 },
    { q: 'Hvor gjorde Askeladden av grøten?', opts: [{ t: 'I lua', e: '🧢' }, { t: 'I skreppa', e: '🎒' }, { t: 'Under bordet', e: '🪑' }], a: 1 },
    { q: 'Hva tok Askeladden med seg hjem?', opts: [{ t: 'Sølv og gull', e: '🪙' }, { t: 'En bukk', e: '🐐' }, { t: 'Grøtgryta', e: '🍲' }], a: 0 },
  ],
});
})();
