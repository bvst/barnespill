'use strict';
/* Ramakien – del 4: Det store slaget. Se story.js for hvordan scener og steg skrives. */
var RK = window.RK = window.RK || {};
RK.PARTS.push({
  id: 4, title: 'Det store slaget', th: 'ศึกลงกา', tr: 'suek long-kaa', ready: true,
  blurb: 'Pra Ram, Pra Lak og Hanuman kjemper mot trollkongen Totsakan for å få Sida hjem.',
  scenes: [
    {
      id: 'maiyarap', title: 'Trollet fra underverdenen', bg: 'campnight',
      actors: {
        ram: { kind: 'ram', x: 800, y: 800, s: 0.85 },
        hanuman: { kind: 'hanuman', x: 520, y: 800, s: 0.9 },
        maiyarap: { kind: 'maiyarap', x: 1900, y: 800, s: 0.9, flip: true },
      },
      steps: [
        { n: 'Det var natt i leiren. {totsakan} hadde bedt en venn om hjelp: trollet {maiyarap}, som var konge i underverdenen, dypt under jorda.', do: [['go', 'maiyarap', { x: 1350 }, 1600]] },
        { n: '{phiphek} visste at noe farlig kom til å skje. Derfor gjorde {hanuman} seg kjempestor, og gjemte hele teltet til {ram} inne i munnen sin!', word: 'yai', do: [['go', 'hanuman', { x: 620, s: 1.3 }, 900], ['hide', 'ram']] },
        { n: 'Men {maiyarap} blåste et tryllepulver ut over leiren. Alle sammen sovnet. Til og med {hanuman}!', word: 'non', do: [['fx', 'poof', 1000, 560], ['fx', 'poof', 620, 500], ['mood', 'hanuman', 'sad']] },
        { n: 'Så bar {maiyarap} den sovende {ram} med seg ned i underverdenen.', do: [['go', 'hanuman', { s: 0.9, x: 520 }, 600], ['put', 'ram', { x: 1250, y: 720, s: 0.6 }], ['show', 'ram'], ['go', 'maiyarap', { x: 1900 }, 1500], ['go', 'ram', { x: 1800 }, 1500]] },
      ],
    },
    {
      id: 'underworld', title: 'Apen med fiskehale', bg: 'underworld',
      actors: {
        matchanu: { kind: 'matchanu', x: 620, y: 800, s: 0.7, flip: true },
        hanuman: { kind: 'hanuman', x: 1300, y: 100, s: 0.85, flip: true },
        ram: { kind: 'ram', x: 1420, y: 800, s: 0.85, flip: true, hide: true },
        st1: { kind: 'star', x: 900, y: 420, s: 0.9, hide: true },
        st2: { kind: 'star', x: 1060, y: 340, s: 0.9, hide: true },
        moon: { kind: 'moon', x: 760, y: 330, s: 1, hide: true },
      },
      steps: [
        { n: 'Da {hanuman} våknet, fulgte han etter. Han klatret ned gjennom stilken på en lotusblomst, helt ned til underverdenen.', word: 'dokbua', do: [['go', 'hanuman', { y: 800 }, 1300]] },
        { n: 'Ved en dam sto en liten, hvit ape og holdt vakt. Men denne apen hadde fiskehale! De to sloss, men ingen av dem klarte å vinne.', do: [['go', 'hanuman', { x: 820 }, 300], ['go', 'matchanu', { x: 700 }, 300], ['go', 'hanuman', { x: 1100 }, 300], ['go', 'matchanu', { x: 620 }, 300]] },
        { n: '«Hvem er du, som er like sterk som meg?» spurte {hanuman}. «Jeg heter {matchanu}. Mamma er havfruen {suphan}, og pappa er den store {hanuman}!»' },
        { n: '«Men det er jo meg!» sa {hanuman}. For å vise det gjespet han, så stjerner og en måne kom ut av munnen hans.', word: 'dao', do: [['show', 'st1'], ['show', 'st2'], ['show', 'moon'], ['fx', 'sparkle', 900, 380]] },
        { n: 'Da skjønte {matchanu} at det var sant. Far og sønn ga hverandre en god klem.', word: 'luk', do: [['go', 'hanuman', { x: 800 }, 600], ['mood', 'matchanu', 'happy']] },
        { task: 'tapNames', say: 'Si hei til sønnen til {hanuman}! Trykk på ham.', targets: ['matchanu'] },
        { n: '{matchanu} viste faren sin veien. {hanuman} vant over {maiyarap}, og bar {ram} trygt opp igjen til leiren.', do: [['show', 'ram'], ['hide', 'st1'], ['hide', 'st2'], ['hide', 'moon'], ['go', 'hanuman', { x: 1250, flip: false }, 900], ['mood', 'ram', 'happy']] },
      ],
    },
    {
      id: 'kumphakan', title: 'Kjempen Kumphakan', bg: 'battle',
      actors: {
        lak: { kind: 'lak', x: 520, y: 800, s: 0.9 },
        phiphek: { kind: 'phiphek', x: 250, y: 800, s: 0.85 },
        kumphakan: { kind: 'kumphakan', x: 1900, y: 810, s: 1.25, flip: true },
      },
      steps: [
        { n: 'Så begynte det store slaget. Først sendte {totsakan} ut broren sin, kjempen {kumphakan}.', do: [['go', 'kumphakan', { x: 1150 }, 1600]] },
        { n: '{kumphakan} hadde et tryllespyd. Han kastet det, og det traff {lak}. {lak} falt om og ble liggende helt stille.', do: [['fx', 'arrow', 1050, 560, 560, 600], ['mood', 'lak', 'sad'], ['go', 'lak', { y: 840, s: 0.8 }, 500]] },
        { n: '{phiphek} visste råd: «På et fjell langt borte vokser en plante som er medisin. Men {lak} må få den før sola står opp!»', word: 'ya', do: [['mood', 'phiphek', 'scared']] },
      ],
    },
    {
      id: 'sun', title: 'Før sola står opp', bg: 'mountain',
      actors: {
        sun: { kind: 'sun', x: 1250, y: 560, s: 0.9 },
        b1: { kind: 'bush', x: 420, y: 800, s: 0.9 },
        b2: { kind: 'bush', x: 760, y: 790, s: 1 },
        b3: { kind: 'bush', x: 1080, y: 800, s: 0.9 },
        herb: { kind: 'herb', x: 760, y: 790, s: 1, hide: true },
        hanuman: { kind: 'hanuman', x: -200, y: 300, s: 0.7 },
      },
      steps: [
        { n: '{hanuman} fløy så fort han kunne. Men sola var allerede på vei opp over fjellet!', word: 'phraathit', do: [['go', 'hanuman', { x: 200, y: 800, s: 0.85 }, 1200]] },
        { task: 'flap', say: '{hanuman} grep tak i vogna til sola! Hjelp ham å holde igjen. Trykk fort, fort!', bird: 'sun', taps: 8, to: [1250, 800], sfx: 'pop' },
        { n: '«Jeg kan ikke stoppe,» sa sola. «Men jeg skal gjemme meg en stund, så du rekker det.» Nå måtte {hanuman} finne planten.', do: [['go', 'sun', { y: 1100 }, 800]] },
        { task: 'find', say: 'Hvor er planten? Trykk på buskene og let!', bushes: ['b1', 'b3', 'b2'], hideIn: 'b2', deer: 'herb' },
        { n: '{hanuman} tok planten og fløy tilbake som vinden.', word: 'lom', do: [['go', 'herb', { x: 1900, y: 200 }, 1300], ['go', 'hanuman', { x: 1900, y: 300, s: 0.7 }, 1300]] },
      ],
    },
    {
      id: 'heal', title: 'Medisinen', bg: 'battle',
      actors: {
        ram: { kind: 'ram', x: 250, y: 800, s: 0.9 },
        lak: { kind: 'lak', x: 560, y: 840, s: 0.8 },
        hanuman: { kind: 'hanuman', x: 1200, y: 800, s: 0.85, flip: true },
        herb: { kind: 'herb', x: 1010, y: 700, s: 1 },
      },
      steps: [
        { n: '{hanuman} kom tilbake akkurat tidsnok.', do: [['mood', 'lak', 'sad'], ['mood', 'ram', 'sad']] },
        { task: 'drag', say: 'Gi medisinen til {lak}. Dra planten bort til ham!', item: 'herb', target: 'lak' },
        { n: '{lak} slo øynene opp. Han var helt frisk igjen! Og snart var kjempen {kumphakan} slått.', do: [['hide', 'herb'], ['mood', 'lak', 'happy'], ['mood', 'ram', 'happy'], ['go', 'lak', { y: 800, s: 0.9 }, 500]] },
      ],
    },
    {
      id: 'naga', title: 'Slangepilen', bg: 'battle',
      actors: {
        inthorachit: { kind: 'inthorachit', x: 1380, y: 800, s: 0.9, flip: true },
        lak: { kind: 'lak', x: 300, y: 800, s: 0.9 },
        n1: { kind: 'snake', x: 300, y: 620, s: 0.8, hide: true },
        n2: { kind: 'snake', x: 560, y: 760, s: 0.8, hide: true },
        n3: { kind: 'snake', x: 800, y: 640, s: 0.8, hide: true },
        n4: { kind: 'snake', x: 1040, y: 760, s: 0.8, hide: true },
        garuda: { kind: 'garuda', x: -300, y: 300, s: 0.9 },
      },
      steps: [
        { n: 'Nå sendte {totsakan} ut sønnen sin, {inthorachit}. Han var en mester med pil og bue.', word: 'thanu' },
        { n: '{inthorachit} skjøt en tryllepil opp i lufta. Pilen ble til slanger, som snodde seg rundt {lak} og alle apene!', word: 'ngu', do: [['fx', 'arrow', 1250, 600, 700, 300], ['show', 'n1'], ['show', 'n2'], ['show', 'n3'], ['show', 'n4'], ['mood', 'lak', 'scared']] },
        { n: 'Da skjøt {ram} en pil mot himmelen for å kalle på kjempefuglen {khrut}. Slanger er veldig redde for {khrut}!', do: [['go', 'garuda', { x: 700, y: 380 }, 1200]] },
        { task: 'countTap', say: 'Jag bort slangene! Trykk på hver slange, og tell på thai.', targets: ['n1', 'n2', 'n3', 'n4'], hide: true },
        { n: 'Alle slangene flyktet, og {lak} var fri.', do: [['mood', 'lak', 'happy'], ['go', 'garuda', { x: 1900, y: 200 }, 1400]] },
      ],
    },
    {
      id: 'erawan', title: 'Den hvite elefanten', bg: 'battle',
      actors: {
        erawan: { kind: 'erawan', x: 1150, y: 810, s: 1, flip: true },
        rider: { kind: 'indra', x: 1180, y: 560, s: 0.6, flip: true },
        lak: { kind: 'lak', x: 300, y: 800, s: 0.9 },
        hanuman: { kind: 'hanuman', x: 520, y: 800, s: 0.85 },
      },
      steps: [
        { n: 'Men {inthorachit} ga seg ikke. Neste dag kom en strålende gud ridende på en stor, hvit elefant. Rundt ham danset vakre engler.', word: 'chang', do: [['fx', 'sparkle', 1150, 400]] },
        { n: 'Apene ble stående og se på dansen, og glemte helt å passe på.', do: [['mood', 'hanuman', 'happy'], ['mood', 'lak', 'happy']] },
        { task: 'reveal', say: 'Er det virkelig en gud? Trykk på ham og se!', target: 'rider' },
        { n: 'Det var {inthorachit} som hadde forkledd seg! Han skjøt en ny tryllepil mot {lak}.', do: [['fx', 'poof', 1180, 420], ['kind', 'rider', 'inthorachit'], ['mood', 'lak', 'scared'], ['fx', 'arrow', 1050, 420, 400, 600]] },
        { n: 'Da hoppet {hanuman} rett opp på elefanten, og stoppet ham. Etterpå vant {lak} over {inthorachit}.', do: [['go', 'hanuman', { x: 1000, y: 500 }, 500], ['fx', 'poof', 1100, 500], ['hide', 'rider'], ['go', 'erawan', { x: 1900 }, 1400], ['go', 'hanuman', { x: 700, y: 800 }, 600], ['mood', 'lak', 'happy']] },
      ],
    },
    {
      id: 'heart', title: 'Hjertet i boksen', bg: 'forest2',
      actors: {
        b1: { kind: 'bush', x: 760, y: 800, s: 0.9 },
        b2: { kind: 'bush', x: 1020, y: 790, s: 1 },
        b3: { kind: 'bush', x: 1420, y: 800, s: 0.9 },
        box: { kind: 'heartbox', x: 1020, y: 790, s: 1, hide: true },
        kobut: { kind: 'hermit', x: 1230, y: 800, s: 0.9, flip: true },
        hanuman: { kind: 'hanuman', x: 250, y: 800, s: 0.85 },
        ongkhot: { kind: 'ongkhot', x: 460, y: 805, s: 0.7 },
      },
      steps: [
        { n: 'Nå var bare {totsakan} igjen. Men ingen kunne slå ham! For hjertet hans var ikke i kroppen.', word: 'huachai' },
        { n: 'Han hadde lagt hjertet sitt i en boks. Den passet læreren hans på, en gammel eremitt som het {kobut}.', word: 'ruesi' },
        { n: '{hanuman} og {ongkhot} gikk til eremitten. De lurte ham, så han tok dem med til trollkongen. Og imens kunne de lete etter boksen.', do: [['go', 'kobut', { x: 1900 }, 1500]] },
        { task: 'find', say: 'Hvor er boksen med hjertet? Trykk på buskene og let!', bushes: ['b1', 'b3', 'b2'], hideIn: 'b2', deer: 'box' },
        { n: 'Der var den! {hanuman} tok boksen med seg.', do: [['go', 'hanuman', { x: 600 }, 600]] },
      ],
    },
    {
      id: 'final', title: 'Pra Ram og Totsakan', bg: 'battle',
      actors: {
        totsakan: { kind: 'totsakan', x: 1200, y: 820, s: 0.95, flip: true },
        ram: { kind: 'ram', x: 260, y: 800, s: 0.95 },
        hanuman: { kind: 'hanuman', x: 560, y: 800, s: 0.85 },
        box: { kind: 'heartbox', x: 700, y: 640, s: 1.1 },
        phiphek: { kind: 'phiphek', x: -300, y: 800, s: 0.9 },
      },
      steps: [
        { n: 'Til slutt møttes {ram} og {totsakan} på slagmarken. {totsakan} hadde på seg sine aller fineste klær.', do: [['mood', 'totsakan', 'angry']] },
        { n: '{ram} spente buen og skjøt sin aller sterkeste pil.', do: [['fx', 'arrow', 400, 600, 1150, 560]] },
        { task: 'flap', say: 'Nå, {hanuman}! Klem boksen med hjertet! Trykk fort, fort!', bird: 'box', taps: 8, to: [700, 640], sfx: 'pop' },
        { n: 'Pilen traff, og {hanuman} klemte boksen i stykker. Da falt den store trollkongen. Han kunne aldri gjøre noe vondt igjen.', word: 'chana', do: [['fx', 'poof', 700, 560], ['hide', 'box'], ['mood', 'totsakan', 'sad'], ['go', 'totsakan', { y: 1500 }, 1500]] },
        { n: 'Det snille trollet {phiphek} ble den nye kongen i {longka}. Nå ble det fred.', do: [['go', 'phiphek', { x: 1100 }, 1500], ['mood', 'ram', 'happy']] },
      ],
    },
    {
      id: 'lotus', title: 'Sammen igjen', bg: 'garden',
      actors: {
        sida: { kind: 'sida', x: 1250, y: 800, s: 0.95, flip: true },
        ram: { kind: 'ram', x: -200, y: 800, s: 0.95 },
        f1: { kind: 'flame', x: 620, y: 840, s: 0.9, hide: true },
        f2: { kind: 'flame', x: 780, y: 840, s: 0.9, hide: true },
        f3: { kind: 'flame', x: 940, y: 840, s: 0.9, hide: true },
        f4: { kind: 'flame', x: 1100, y: 840, s: 0.9, hide: true },
      },
      steps: [
        { n: 'Endelig fikk {ram} se {sida} igjen! De var så glade at de gråt.', word: 'rak', do: [['go', 'ram', { x: 380 }, 1500], ['mood', 'sida', 'happy'], ['mood', 'ram', 'happy']] },
        { n: '{sida} ville vise alle at hun hadde vært tro mot {ram} hele tiden. «Tenn et bål,» sa hun. «Er hjertet mitt rent, kan ikke ilden skade meg.»', word: 'fai', do: [['show', 'f1'], ['show', 'f2'], ['show', 'f3'], ['show', 'f4'], ['mood', 'ram', 'scared']] },
        { n: 'Så gikk hun rett ut i ilden. Og se! Under føttene hennes ble flammene til lotusblomster.', word: 'dokbua' },
        { task: 'countTap', say: 'Gjør flammene om til lotusblomster! Trykk på hver flamme, og tell på thai.', targets: ['f4', 'f3', 'f2', 'f1'], kindTo: 'lotus' },
        { n: '{sida} gikk trygt over blomstene, bort til {ram}.', do: [['go', 'sida', { x: 620 }, 1800], ['mood', 'ram', 'happy']] },
      ],
    },
    {
      id: 'home', title: 'Hjem til Ayutthaya', bg: 'city',
      actors: {
        prot: { kind: 'prot', x: 1250, y: 800, s: 0.9, flip: true },
        lak: { kind: 'lak', x: -500, y: 800, s: 0.95 },
        ram: { kind: 'ram', x: -300, y: 800, s: 1 },
        sida: { kind: 'sida', x: -100, y: 800, s: 0.95 },
        hanuman: { kind: 'hanuman', x: -700, y: 800, s: 0.85 },
      },
      steps: [
        { n: 'Nå var de fjorten årene over. {ram}, {sida} og {lak} reiste hjem til {ayutthaya}.', word: 'ban', do: [['go', 'lak', { x: 420 }, 1800], ['go', 'ram', { x: 640 }, 1800], ['go', 'sida', { x: 860 }, 1800], ['go', 'hanuman', { x: 200 }, 1800]] },
        { n: 'Der hadde broren {prot} passet på byen i alle disse årene. Han ga gladelig tronen tilbake.', do: [['mood', 'prot', 'happy']] },
        { n: 'Slik ble {ram} konge, og {sida} ble dronning. Og {hanuman} og alle apene var med på den store festen.', word: 'racha', do: [['fx', 'sparkle', 760, 400], ['mood', 'sida', 'happy'], ['mood', 'ram', 'happy'], ['mood', 'lak', 'happy']] },
        { task: 'tapNames', say: 'Si hei til vennene dine en siste gang! Trykk på hver av dem.', targets: ['hanuman', 'lak', 'ram', 'sida'] },
        { n: 'Og slik ender eventyret om {ramakien}. Snipp, snapp, snute! Men først: hvor mye husker du?' },
      ],
    },
  ],
  quiz: [
    { q: 'Hva var spesielt med sønnen til {hanuman}?', opts: [{ t: 'Han hadde fiskehale', e: '🐟' }, { t: 'Han hadde ti ansikter', e: '🔟' }, { t: 'Han hadde vinger', e: '🐦' }], a: 0 },
    { q: 'Hva måtte {hanuman} hente for å gjøre {lak} frisk?', opts: [{ t: 'En ring', e: '💍' }, { t: 'En plante som er medisin', e: '🌿' }, { t: 'En stein', e: '🪨' }], a: 1 },
    { listen: 'ngu', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'elefant', e: '🐘' }, { t: 'hjerte', e: '❤️' }, { t: 'slange', e: '🐍' }], a: 2 },
    { q: 'Hva ble tryllepilen til {inthorachit} til?', opts: [{ t: 'Slanger', e: '🐍' }, { t: 'Blomster', e: '🌸' }, { t: 'Fisker', e: '🐟' }], a: 0 },
    { listen: 'chang', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'sol', e: '☀️' }, { t: 'elefant', e: '🐘' }, { t: 'hjem', e: '🏠' }], a: 1 },
    { q: 'Hvor hadde {totsakan} gjemt hjertet sitt?', opts: [{ t: 'I havet', e: '🌊' }, { t: 'I en hule', e: '⛰️' }, { t: 'I en boks', e: '📦' }], a: 2 },
    { q: 'Hva ble flammene til under føttene til {sida}?', opts: [{ t: 'Lotusblomster', e: '🪷' }, { t: 'Steiner', e: '🪨' }, { t: 'Stjerner', e: '⭐' }], a: 0 },
    { listen: 'huachai', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'medisin', e: '🌿' }, { t: 'hjerte', e: '❤️' }, { t: 'sove', e: '😴' }], a: 1 },
    { q: 'Hvem ble konge i {ayutthaya} til slutt?', opts: [{ t: 'Totsakan', e: '👹' }, { t: 'Hanuman', e: '🐒' }, { t: 'Pra Ram', e: '👑' }], a: 2 },
  ],
});
if (typeof module !== 'undefined') module.exports = RK;
