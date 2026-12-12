'use strict';
/* Ramakien – del 3: Broen over havet. Se story.js for hvordan scener og steg skrives. */
var RK = window.RK = window.RK || {};
RK.PARTS.push({
  id: 3, title: 'Broen over havet', th: 'จองถนน', tr: 'tjång ta-non', ready: true,
  blurb: 'Apene bygger en vei av stein helt over havet til Longka. Men hvem er det som stjeler steinene?',
  scenes: [
    {
      id: 'dream', title: 'Den vonde drømmen', bg: 'hall',
      actors: {
        totsakan: { kind: 'totsakan', x: 1050, y: 820, s: 0.95, flip: true },
        phiphek: { kind: 'phiphek', x: 430, y: 800, s: 0.9 },
      },
      steps: [
        { n: 'I {longka} hadde trollkongen {totsakan} hatt en vond drøm.', word: 'fan', do: [['mood', 'totsakan', 'scared']] },
        { n: 'Han spurte lillebroren sin, {phiphek}. {phiphek} var et klokt og snilt troll, som kunne se hva som kom til å skje.' },
        { n: '«Drømmen betyr at det går galt med deg,» sa {phiphek}. «Du må sende {sida} hjem til {ram}!»', do: [['mood', 'phiphek', 'sad']] },
        { n: 'Da ble {totsakan} rasende. «Ut av byen min!» brølte han. Og {phiphek} måtte dra fra {longka}.', do: [['mood', 'totsakan', 'angry'], ['go', 'phiphek', { x: -300, flip: true }, 1400]] },
      ],
    },
    {
      id: 'phiphek', title: 'Et snilt troll', bg: 'camp',
      actors: {
        lak: { kind: 'lak', x: 230, y: 800, s: 0.85 },
        ram: { kind: 'ram', x: 440, y: 800, s: 0.95 },
        hanuman: { kind: 'hanuman', x: 680, y: 800, s: 0.85 },
        phiphek: { kind: 'phiphek', x: 1900, y: 800, s: 0.9, flip: true },
      },
      steps: [
        { n: '{phiphek} gikk rett til leiren til {ram}. Apene ble redde. Et troll!', do: [['go', 'phiphek', { x: 1150 }, 1500], ['mood', 'hanuman', 'angry']] },
        { n: 'Men {phiphek} bukket og sa: «Jeg vil hjelpe deg, for du gjør det som er rett.» Og {ram} tok imot ham som en venn.', word: 'phuean', do: [['mood', 'hanuman', 'calm'], ['mood', 'ram', 'happy']] },
        { task: 'tapNames', say: 'Si hei til det snille trollet! Trykk på ham.', targets: ['phiphek'] },
        { n: 'Fra nå av hjalp {phiphek} alltid {ram} med kloke råd.' },
      ],
    },
    {
      id: 'nangloi', title: 'Hun som fløt i elva', bg: 'river',
      actors: {
        ram: { kind: 'ram', x: 360, y: 760, s: 0.9 },
        hanuman: { kind: 'hanuman', x: 600, y: 760, s: 0.85 },
        fake: { kind: 'sida', x: 1900, y: 880, s: 0.8, flip: true },
      },
      steps: [
        { n: '{totsakan} fant på et nytt lureri. {phiphek} hadde en datter som het {benyakai}. Hun måtte gjøre som trollkongen sa.' },
        { n: 'Hun forvandlet seg så hun så ut som {sida}, og la seg til å flyte i elva, helt stille, rett ved leiren til {ram}.', word: 'nam', do: [['go', 'fake', { x: 1150 }, 2200]] },
        { n: '{ram} trodde at {sida} ikke levde lenger. Han gråt og gråt.', do: [['mood', 'ram', 'sad']] },
        { n: 'Men {hanuman} så noe rart: Hun fløt mot strømmen! Det kan ingen gjøre. «Dette er et lureri,» sa han.', do: [['mood', 'hanuman', 'angry'], ['go', 'hanuman', { x: 800 }, 600]] },
        { task: 'reveal', say: 'Hvem er det egentlig? Trykk på henne og se!', target: 'fake' },
        { n: 'Det var {benyakai}! Hun fløy opp for å rømme, men {hanuman} fanget henne.', do: [['fx', 'poof', 1150, 640], ['kind', 'fake', 'benyakai'], ['go', 'fake', { y: 600 }, 400], ['go', 'hanuman', { x: 1000, y: 620 }, 400], ['go', 'fake', { y: 800 }, 500], ['go', 'hanuman', { x: 950, y: 760 }, 500], ['mood', 'fake', 'scared']] },
        { n: '{ram} var ikke sint på henne. Hun var jo datteren til vennen hans, og hun hadde bare gjort som trollkongen sa. Han lot {hanuman} følge henne trygt hjem.', do: [['mood', 'ram', 'calm'], ['mood', 'fake', 'happy']] },
      ],
    },
    {
      id: 'build', title: 'Veien av stein', bg: 'strait',
      actors: {
        ram: { kind: 'ram', x: 120, y: 760, s: 0.75 },
        sukhrip: { kind: 'sukhrip', x: 270, y: 780, s: 0.7 },
        s1: { kind: 'stone', x: 420, y: 560, s: 0.9 },
        s2: { kind: 'stone', x: 620, y: 520, s: 0.9 },
        s3: { kind: 'stone', x: 820, y: 560, s: 0.9 },
        s4: { kind: 'stone', x: 1020, y: 520, s: 0.9 },
        s5: { kind: 'stone', x: 1220, y: 560, s: 0.9 },
      },
      steps: [
        { n: 'Hvordan skulle hele hæren komme over havet? «Vi bygger en vei!» sa {ram}. «En vei av stein, helt over til {longka}.»', word: 'thanon', do: [['put', 's1', { hide: true }], ['put', 's2', { hide: true }], ['put', 's3', { hide: true }], ['put', 's4', { hide: true }], ['put', 's5', { hide: true }]] },
        { n: 'Tusenvis av aper bar store steiner ned fra fjellene.', word: 'hin', do: [['show', 's1'], ['show', 's2'], ['show', 's3'], ['show', 's4'], ['show', 's5']] },
        { task: 'countTap', say: 'Hjelp apene å kaste steinene i havet. Trykk på hver stein, og tell på thai!', targets: ['s1', 's2', 's3', 's4', 's5'], dest: [[440, 800, 1], [600, 800, 1], [760, 800, 1], [920, 800, 1], [1080, 800, 1]] },
        { n: 'Plask, plask, plask! Veien ble lengre og lengre.' },
      ],
    },
    {
      id: 'quarrel', title: 'Krangelen', bg: 'strait',
      actors: {
        b1: { kind: 'stone', x: 440, y: 800, s: 1 },
        b2: { kind: 'stone', x: 600, y: 800, s: 1 },
        b3: { kind: 'stone', x: 760, y: 800, s: 1 },
        ram: { kind: 'ram', x: 130, y: 760, s: 0.8, hide: true },
        nilaphat: { kind: 'nilaphat', x: 250, y: 770, s: 0.8 },
        hanuman: { kind: 'hanuman', x: 700, y: 720, s: 0.8, flip: true },
        st: { kind: 'stone', x: 300, y: 560, s: 0.6, hide: true },
      },
      steps: [
        { n: 'To av apene var sjefer for arbeidet: {hanuman} og en svart ape som het {nilaphat}.', word: 'dam' },
        { n: '{nilaphat} likte ikke {hanuman}. Han kastet steiner altfor fort, for å se om {hanuman} klarte å ta imot. Men {hanuman} tok imot hver eneste en!', do: [['mood', 'nilaphat', 'angry'], ['show', 'st'], ['go', 'st', { x: 660, y: 560 }, 500], ['go', 'st', { x: 300, y: 560 }, 1], ['go', 'st', { x: 660, y: 520 }, 500], ['hide', 'st']] },
        { n: 'Da ble {hanuman} også sint. Snart sloss de to apene så det dundret.', do: [['mood', 'hanuman', 'angry'], ['go', 'hanuman', { x: 450 }, 300], ['go', 'nilaphat', { x: 330 }, 300], ['go', 'hanuman', { x: 700 }, 300], ['go', 'nilaphat', { x: 250 }, 300]] },
        { n: 'Apekongen {sukhrip} måtte gå imellom og stoppe dem. {ram} likte ikke at vennene hans sloss. {nilaphat} måtte dra hjem og passe på apebyen. Og {hanuman} måtte bygge veien ferdig på bare sju dager.', word: 'chet', do: [['show', 'ram'], ['mood', 'ram', 'angry'], ['mood', 'hanuman', 'sad'], ['mood', 'nilaphat', 'sad'], ['go', 'nilaphat', { x: -300, flip: true }, 1500]] },
      ],
    },
    {
      id: 'vanish', title: 'Hvor ble steinene av?', bg: 'strait',
      actors: {
        b1: { kind: 'stone', x: 440, y: 800, s: 1 },
        b2: { kind: 'stone', x: 600, y: 800, s: 1 },
        b3: { kind: 'stone', x: 760, y: 800, s: 1 },
        b4: { kind: 'stone', x: 920, y: 800, s: 1 },
        hanuman: { kind: 'hanuman', x: 440, y: 720, s: 0.8 },
      },
      steps: [
        { n: 'Apene kastet og kastet. Men neste morgen var noe galt.' },
        { n: 'Steinene ble borte! Hver gang apene kastet en stein, forsvant den ned i havet.', do: [['go', 'b4', { y: 1100 }, 900], ['go', 'b3', { y: 1100 }, 900], ['mood', 'hanuman', 'scared']] },
        { n: '«Dette må jeg finne ut av,» sa {hanuman}. Han trakk pusten dypt, og stupte ned i havet.', word: 'thale', do: [['mood', 'hanuman', 'calm'], ['go', 'hanuman', { x: 700, y: 560 }, 400], ['go', 'hanuman', { x: 900, y: 1200 }, 700]] },
      ],
    },
    {
      id: 'mermaid', title: 'Havfruen', bg: 'underwater',
      actors: {
        f1: { kind: 'fish', x: 380, y: 600, s: 1 },
        f2: { kind: 'fish', x: 620, y: 480, s: 1 },
        f3: { kind: 'fish', x: 1250, y: 620, s: 1, flip: true },
        f4: { kind: 'fish', x: 1420, y: 460, s: 1, flip: true },
        suphan: { kind: 'suphan', x: 1000, y: 780, s: 0.85, flip: true },
        hanuman: { kind: 'hanuman', x: 250, y: 200, s: 0.8 },
      },
      steps: [
        { n: 'Under vannet så han en mengde fisker. De bar steinene bort, én etter én!', word: 'pla', do: [['go', 'hanuman', { y: 780 }, 1200]] },
        { n: 'Og den som bestemte over fiskene, var en vakker havfrue med hale av gull. Hun het {suphan}.', word: 'nguek' },
        { task: 'chase', say: 'Fang havfruen! Trykk på henne når hun svømmer unna.', target: 'suphan', hunter: 'hanuman', spots: [[1350, 560, 0.8], [760, 620, 0.8], [1150, 760, 0.85]] },
        { n: 'Til slutt fanget {hanuman} henne. «Hvorfor tar du steinene våre?» spurte han.', do: [['go', 'hanuman', { x: 860, flip: false }, 600], ['mood', 'suphan', 'scared']] },
        { n: '«Faren min er {totsakan}. Han har sagt at jeg må,» sa {suphan}. Da fortalte {hanuman} henne om {sida}, som var tatt bort fra dem hun var glad i.', do: [['mood', 'suphan', 'sad']] },
        { n: '{suphan} ble lei seg for det hun hadde gjort. Og jo mer de to snakket sammen, jo bedre likte de hverandre. Snart var de kjærester.', word: 'rak', do: [['mood', 'suphan', 'happy'], ['fx', 'sparkle', 930, 500]] },
        { task: 'countTap', say: 'Nå bærer fiskene steinene tilbake. Trykk på hver fisk, og tell på thai!', targets: ['f1', 'f2', 'f3', 'f4'], hide: true },
        { n: 'Senere fikk {suphan} og {hanuman} en sønn. Han ble en liten, hvit ape med fiskehale! Ham får du møte i neste del.' },
      ],
    },
    {
      id: 'cross', title: 'Over havet', bg: 'strait',
      actors: {
        b1: { kind: 'stone', x: 400, y: 810, s: 1 }, b2: { kind: 'stone', x: 540, y: 810, s: 1 }, b3: { kind: 'stone', x: 680, y: 810, s: 1 }, b4: { kind: 'stone', x: 820, y: 810, s: 1 },
        b5: { kind: 'stone', x: 960, y: 810, s: 1 }, b6: { kind: 'stone', x: 1100, y: 810, s: 1 }, b7: { kind: 'stone', x: 1240, y: 810, s: 1 },
        hanuman: { kind: 'hanuman', x: 70, y: 740, s: 0.6 },
        lak: { kind: 'lak', x: 170, y: 740, s: 0.6 },
        ram: { kind: 'ram', x: 280, y: 740, s: 0.65 },
        sukhrip: { kind: 'sukhrip', x: -40, y: 740, s: 0.6 },
      },
      steps: [
        { n: 'Etter sju dager var veien ferdig. Den gikk helt over havet til {longka}!', do: [['fx', 'sparkle', 800, 600]] },
        { task: 'walk', say: 'Trykk på skjermen, så går hæren over havet!', group: ['sukhrip', 'hanuman', 'lak', 'ram'], taps: 6, dx: 160 },
        { n: 'På den andre siden slo de leir ved foten av et fjell.', word: 'phukhao' },
      ],
    },
    {
      id: 'ongkhot', title: 'Apen med den lange halen', bg: 'hall',
      actors: {
        totsakan: { kind: 'totsakan', x: 1100, y: 760, s: 0.8, flip: true },
        ongkhot: { kind: 'ongkhot', x: 420, y: 810, s: 0.8 },
      },
      steps: [
        { n: '{ram} ville ikke slåss hvis han slapp. Han sendte den unge apen {ongkhot} til {totsakan} med en beskjed.', do: [['mood', 'totsakan', 'angry']] },
        { n: '{totsakan} satt høyt oppe på tronen sin. {ongkhot} fikk ingen stol. Men han ville ikke stå og se opp på trollkongen.', word: 'hang' },
        { task: 'flap', say: '{ongkhot} ruller halen sin sammen til en stol! Trykk for å gjøre den høyere.', bird: 'ongkhot', taps: 6, to: [420, 610], sfx: 'pop' },
        { n: 'Nå satt {ongkhot} nesten like høyt som {totsakan}! «Send {sida} hjem,» sa han. «Ellers kommer {ram} og henter henne.»', do: [['mood', 'ongkhot', 'happy']] },
        { n: '«Aldri!» brølte {totsakan}. Da hoppet {ongkhot} ut av salen, og løp tilbake til {ram}.', do: [['go', 'ongkhot', { x: 300, y: 500 }, 400], ['go', 'ongkhot', { x: -300, y: 800 }, 700]] },
        { n: 'Nå var det bare én ting å gjøre. Det store slaget om {longka} skulle begynne. Det får du høre om i neste del. Men først: hvor mye husker du?' },
      ],
    },
  ],
  quiz: [
    { q: 'Hva het det snille trollet som ble venn med {ram}?', opts: [{ t: 'Phiphek', e: '🙂' }, { t: 'Totsakan', e: '👹' }, { t: 'Marit', e: '🦌' }], a: 0 },
    { q: 'Hvordan skjønte {hanuman} at det ikke var {sida} som fløt i elva?', opts: [{ t: 'Hun sang', e: '🎵' }, { t: 'Hun fløt mot strømmen', e: '🌊' }, { t: 'Hun var grønn', e: '🟢' }], a: 1 },
    { listen: 'hin', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'fisk', e: '🐟' }, { t: 'drøm', e: '💭' }, { t: 'stein', e: '🪨' }], a: 2 },
    { q: 'Hva bygde apene veien av?', opts: [{ t: 'Stein', e: '🪨' }, { t: 'Tre', e: '🌳' }, { t: 'Gull', e: '✨' }], a: 0 },
    { q: 'Hvem tok steinene?', opts: [{ t: 'Fuglene', e: '🐦' }, { t: 'Havfruen og fiskene', e: '🧜‍♀️' }, { t: 'Bøffelen', e: '🐃' }], a: 1 },
    { listen: 'pla', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'fisk', e: '🐟' }, { t: 'vei', e: '🛤️' }, { t: 'svart', e: '⚫' }], a: 0 },
    { q: 'Hvor mange dager fikk {hanuman} på å bygge veien ferdig?', opts: [{ t: 'To', e: '2️⃣' }, { t: 'Ti', e: '🔟' }, { t: 'Sju – tjet!', e: '7️⃣' }], a: 2 },
    { q: 'Hva lagde {ongkhot} en stol av?', opts: [{ t: 'Steiner', e: '🪨' }, { t: 'Halen sin', e: '🐒' }, { t: 'En busk', e: '🌳' }], a: 1 },
    { listen: 'rak', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'å være glad i', e: '💕' }, { t: 'vann', e: '💧' }, { t: 'hale', e: '🐒' }], a: 0 },
  ],
});
if (typeof module !== 'undefined') module.exports = RK;
