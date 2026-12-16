'use strict';
/* Norske eventyr – del 2: Pannekaken. */
var RK = window.RK = window.RK || {};
(function () {
const be = (hvem) => `«Kjære mi pannekake, trill ikke så fort. Vent litt, og la meg få spise deg», sa ${hvem}.`;
const videre = { task: 'reveal', say: 'Trykk på pannekaken, så triller den videre!', target: 'pk' };
const pk0 = { kind: 'pannekake', x: -120, y: 830, s: 0.9 };
const inn = (id) => [['go', id, { x: 1120 }, 1400]];
const ut = (id) => [['go', 'pk', { y: 760 }, 200], ['go', 'pk', { y: 830 }, 200], ['go', id, { x: -300 }, 1600]];

RK.PARTS.push({
  id: 2, title: 'Pannekaken', e: '🥞', ready: true,
  blurb: 'En pannekake vil ikke bli spist. Den triller ut av panna og bortetter veien, fra den ene etter den andre.',
  scenes: [
    {
      id: 'stua', title: 'Sju sultne unger', bg: 'stue',
      actors: {
        gamlefar: { kind: 'gamlefar', x: 480, y: 800, s: 0.95 },
        u1: { kind: 'unge1', x: 610, y: 800, s: 0.55 }, u2: { kind: 'unge2', x: 710, y: 800, s: 0.6 }, u3: { kind: 'unge3', x: 810, y: 800, s: 0.5 }, u4: { kind: 'unge4', x: 910, y: 800, s: 0.58 },
        u5: { kind: 'unge5', x: 660, y: 850, s: 0.5 }, u6: { kind: 'unge6', x: 760, y: 850, s: 0.52 }, u7: { kind: 'unge7', x: 860, y: 850, s: 0.45 },
        kone: { kind: 'kone', x: 1040, y: 810, s: 1 },
        panne: { kind: 'panne', x: 1250, y: 700, s: 0.8 },
        pk: { kind: 'pannekake', x: 1240, y: 690, s: 0.8, hide: true },
      },
      steps: [
        { n: 'Det var en gang en kone som hadde sju sultne unger, og dem stekte hun pannekaker til.' },
        { n: 'Pannekaken lå i panna og este seg så tykk og god at det var en fryd å se på.' },
        { n: 'Ungene sto rundt, og gamlefar satt og så på.', do: [['mood', 'gamlefar', 'happy']] },
        { task: 'countTap', say: 'Hvor mange sultne unger er det? Trykk på hver av dem, og tell!', targets: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7'] },
        { n: '«Å, la meg få litt pannekake, mor mi, jeg er så sulten», sa den ene ungen.', do: [['go', 'u1', { y: 770 }, 200], ['go', 'u1', { y: 800 }, 200]] },
        { n: '«Å kjære deg», sa den andre. «Å kjære, vene deg», sa den tredje. «Å kjære, vene, snille deg», sa den fjerde.' },
        { n: '«Å kjære, vakre, vene, snille deg», sa den femte. «Å kjære, vakre, vene, gode, snille deg», sa den sjette.' },
        { n: '«Å kjære, vakre, vene, gode, snille, søte deg», sa den sjuende. Så pent ba de, alle sammen.' },
        { n: '«Ja, barna mine, vent nå bare til den vender seg», sa kona. Til jeg får vendt den, skulle hun ha sagt.', do: [['mood', 'kone', 'happy']] },
        { n: 'Da pannekaken hørte det, ble den redd.' },
        { task: 'reveal', say: 'Trykk på pannekaken i panna, og se hva som skjer!', target: 'panne' },
        { n: 'Brått vendte pannekaken seg selv og ville ut av panna. Men den falt ned igjen på den andre siden.', do: [['show', 'pk'], ['mood', 'pk', 'scared'], ['go', 'pk', { y: 520 }, 350], ['go', 'pk', { y: 690 }, 350], ['mood', 'kone', 'scared']] },
        { n: 'Da den hadde stekt seg litt på den siden også, så den ble fastere, spratt den ut på gulvet.', do: [['go', 'pk', { x: 1100, y: 480 }, 400], ['go', 'pk', { x: 900, y: 840, s: 0.9 }, 400]] },
        { n: 'Og så trillet den av sted som et hjul, ut gjennom døra og bortetter veien.', do: [['go', 'pk', { x: 200, y: 770, s: 0.5 }, 1600], ['go', 'pk', { x: 160, y: 700, s: 0.2 }, 600], ['mood', 'gamlefar', 'scared']] },
      ],
    },
    {
      id: 'veien', title: 'Knip den, ta den!', bg: 'vei',
      actors: {
        gamlefar: { kind: 'gamlefar', x: -640, y: 800, s: 0.9 },
        u1: { kind: 'unge1', x: -200, y: 800, s: 0.55 }, u2: { kind: 'unge2', x: -280, y: 820, s: 0.6 }, u3: { kind: 'unge3', x: -350, y: 800, s: 0.5 }, u4: { kind: 'unge4', x: -420, y: 825, s: 0.58 },
        u5: { kind: 'unge5', x: -480, y: 805, s: 0.5 }, u6: { kind: 'unge6', x: -540, y: 830, s: 0.52 }, u7: { kind: 'unge7', x: -590, y: 810, s: 0.45 },
        kone: { kind: 'konepanne', x: -60, y: 810, s: 0.95 },
        pk: { kind: 'pannekake', x: 620, y: 830, s: 0.9 },
      },
      steps: [
        { n: 'Kona løp etter, med panna i den ene hånden og sleiva i den andre, så fort hun kunne.', do: [['mood', 'pk', 'scared'], ['go', 'kone', { x: 240 }, 900]] },
        { n: 'Ungene løp etter henne igjen, og gamlefar kom hinkende til slutt.', do: [...['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7'].map((u, i) => ['go', u, { x: 150 - i * 45 }, 1100 + i * 80]), ['go', 'gamlefar', { x: -30 }, 2200]] },
        { n: '«Hei, vil du vente! Knip den, ta den, hei da!» skrek de i munnen på hverandre.' },
        { task: 'chase', say: 'Trykk på pannekaken, så triller den fra dem!', target: 'pk', hunter: 'kone', spots: [[920, 820, 0.9], [1180, 835, 0.9], [1450, 820, 0.9]] },
        { n: 'Men pannekaken trillet og trillet, og snart var den så langt foran at de ikke kunne se den. For pannekaken var raskere til beins enn noen av dem.', do: [['mood', 'pk', 'happy'], ['go', 'pk', { x: 1800 }, 900], ['mood', 'kone', 'sad']] },
      ],
    },
    {
      id: 'mannen', title: 'Mann brann og høne pøne', bg: 'vei',
      actors: { pk: pk0, mann: { kind: 'mann', x: 1900, y: 800, s: 1, flip: true }, hone: { kind: 'hone', x: 1900, y: 810, s: 1.2, flip: true } },
      steps: [
        { n: 'Da den hadde trillet en stund, møtte den en mann.', do: [['mood', 'pk', 'happy'], ['go', 'pk', { x: 560 }, 1200], ...inn('mann')] },
        { n: '«God dag, pannekake», sa mannen. «Gud signe, mann brann», sa pannekaken.' },
        { n: be('mannen') },
        { n: '«Når jeg har gått fra kone krone, gamlefar og sju skrikerunger, så kan jeg vel gå fra deg, mann brann», sa pannekaken.' },
        videre,
        { n: 'Og så trillet og trillet den, til den møtte en høne.', do: [...ut('mann'), ...inn('hone')] },
        { n: '«God dag, pannekake», sa høna. «God dag, høne pøne», sa pannekaken.' },
        { n: be('høna') },
        { n: '«Når jeg har gått fra kone krone, gamlefar, sju skrikerunger og fra mann brann, så kan jeg vel gå fra deg, høne pøne», sa pannekaken, og trillet som et hjul bortetter veien.', do: ut('hone') },
      ],
    },
    {
      id: 'hanen', title: 'Hane pane og ande vande', bg: 'vei',
      actors: { pk: pk0, hane: { kind: 'hane', x: 1900, y: 810, s: 1.2, flip: true }, and: { kind: 'and', x: 1900, y: 815, s: 1.2, flip: true } },
      steps: [
        { n: 'Så møtte den en hane.', do: [['mood', 'pk', 'happy'], ['go', 'pk', { x: 560 }, 1200], ...inn('hane')] },
        { n: '«God dag, pannekake», sa hanen. «God dag, hane pane», sa pannekaken.' },
        { n: be('hanen') },
        { n: '«Når jeg har gått fra kone krone, gamlefar, sju skrikerunger, fra mann brann og høne pøne, så kan jeg vel gå fra deg, hane pane», sa pannekaken.' },
        videre,
        { n: 'Da den hadde trillet en lang stund, møtte den en and.', do: [...ut('hane'), ...inn('and')] },
        { n: '«God dag, pannekake», sa anda. «God dag, ande vande», sa pannekaken.' },
        { n: be('anda') },
        { n: '«Når jeg har gått fra kone krone, gamlefar, sju skrikerunger, fra mann brann, høne pøne og hane pane, så kan jeg vel gå fra deg, ande vande», sa pannekaken, og tok til å trille det forteste den kunne.', do: ut('and') },
      ],
    },
    {
      id: 'gasa', title: 'Gåse våse og gasse vasse', bg: 'vei',
      actors: { pk: pk0, gas: { kind: 'gas', x: 1900, y: 815, s: 1.25, flip: true }, gasse: { kind: 'gasse', x: 1900, y: 815, s: 1.35, flip: true } },
      steps: [
        { n: 'Da den hadde trillet en lang, lang stund, møtte den en gås.', do: [['mood', 'pk', 'happy'], ['go', 'pk', { x: 560 }, 1200], ...inn('gas')] },
        { n: '«God dag, pannekake», sa gåsa. «God dag, gåse våse», sa pannekaken.' },
        { n: be('gåsa') },
        { n: '«Når jeg har gått fra kone krone, gamlefar, sju skrikerunger, fra mann brann, høne pøne, hane pane og ande vande, så kan jeg vel gå fra deg, gåse våse», sa pannekaken, og trillet av sted.' },
        videre,
        { n: 'Da den hadde trillet en lang, lang stund igjen, møtte den en gasse.', do: [...ut('gas'), ...inn('gasse')] },
        { n: '«God dag, pannekake», sa gassen. «God dag, gasse vasse», sa pannekaken.' },
        { n: be('gassen') },
        { n: '«Når jeg har gått fra kone krone, gamlefar, sju skrikerunger, fra mann brann, høne pøne, hane pane, ande vande og gåse våse, så kan jeg vel gå fra deg, gasse vasse», sa pannekaken, og tok til å trille fortere og fortere.', do: ut('gasse') },
      ],
    },
    {
      id: 'grisen', title: 'Gylte grisesylte', bg: 'bekk',
      actors: { pk: pk0, gris: { kind: 'gris', x: 620, y: 815, s: 1.1, flip: true } },
      steps: [
        { n: 'Da den hadde trillet en lang, lang stund, møtte den en gris.', do: [['mood', 'pk', 'happy'], ['go', 'pk', { x: 250 }, 1000]] },
        { n: '«God dag, pannekake», sa grisen. «God dag, gylte grisesylte», sa pannekaken, og tok til å trille og trille.' },
        { n: '«Nei, vent litt», sa grisen. «Du trenger ikke skynde deg slik. Vi to kan da gå i ro og mak og slå følge over skogen. Det skal ikke være riktig trygt der.»' },
        { n: 'Det syntes pannekaken kunne være lurt, og så gikk de sammen. Men da de hadde gått en stund, kom de til en bekk.', do: [['put', 'gris', { flip: false }], ['go', 'gris', { x: 740 }, 1200], ['go', 'pk', { x: 470 }, 1200]] },
        { n: 'Grisen fløt på flesket, så det var ingen sak for den. Men pannekaken kunne ikke komme over.', do: [['mood', 'pk', 'sad']] },
        { n: '«Sett deg på trynet mitt», sa grisen, «så skal jeg frakte deg over.»', do: [['mood', 'gris', 'happy']] },
        { task: 'drag', say: 'Dra pannekaken bort til trynet på grisen!', item: 'pk', target: 'gris', at: [150, -150] },
        { n: '«Nøff, nøff!» sa grisen, og tok pannekaken i én jafs.', do: [['fx', 'poof', 890, 680], ['hide', 'pk']] },
        { n: 'Og da pannekaken ikke kom lenger, er ikke regla lenger heller.' },
      ],
    },
  ],
  quiz: [
    { q: 'Hvor mange sultne unger hadde kona?', opts: [{ t: 'Tre', e: '3️⃣' }, { t: 'Sju', e: '7️⃣' }, { t: 'Ti', e: '🔟' }], a: 1 },
    { q: 'Hva gjorde pannekaken da den ble redd?', opts: [{ t: 'Den trillet av sted', e: '🥞' }, { t: 'Den gjemte seg i skapet', e: '🚪' }, { t: 'Den sovnet', e: '😴' }], a: 0 },
    { q: 'Hva kalte pannekaken høna?', opts: [{ t: 'Høne brune', e: '🟤' }, { t: 'Høne krone', e: '👑' }, { t: 'Høne pøne', e: '🐔' }], a: 2 },
    { q: 'Hvorfor kom ikke pannekaken over bekken?', opts: [{ t: 'Den var for trøtt', e: '🥱' }, { t: 'Den kunne ikke svømme', e: '💧' }, { t: 'Broen var borte', e: '🌉' }], a: 1 },
    { q: 'Hvem spiste pannekaken til slutt?', opts: [{ t: 'Grisen', e: '🐷' }, { t: 'Kona', e: '👩' }, { t: 'Hanen', e: '🐓' }], a: 0 },
  ],
});
})();
