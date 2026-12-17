// Game content: characters, vehicles, themes and tracks.
(function (RG) {
  'use strict';

  RG.CHARACTERS = [
    { id: 'fox',     name: 'Frida', animal: 'Rev',     color: '#f28c28' },
    { id: 'bear',    name: 'Bjørn', animal: 'Bjørn',    color: '#a0632d' },
    { id: 'cat',     name: 'Mia',   animal: 'Katt',     color: '#8d99a6' },
    { id: 'frog',    name: 'Fred',  animal: 'Frosk',    color: '#4fb83f' },
    { id: 'penguin', name: 'Pingo', animal: 'Pingvin', color: '#2f4a6b' },
    { id: 'rabbit',  name: 'Rosa',  animal: 'Kanin',   color: '#f07aa5' },
    { id: 'unicorn', name: 'Luna',  animal: 'Enhjørning', color: '#a679f0' },
    { id: 'robot',   name: 'Robo',  animal: 'Robot',   color: '#2fa3e6' },
  ];

  // Stats are 1..5. offroad = how well it copes with grass/sand/snow.
  RG.VEHICLES = [
    { id: 'kart',    name: 'Gokart',        speed: 3, accel: 3, handling: 4, offroad: 2, desc: 'Lett å kjøre' },
    { id: 'racer',   name: 'Racerbil',      speed: 5, accel: 3, handling: 2, offroad: 1, desc: 'Superrask' },
    { id: 'truck',   name: 'Monstertruck',  speed: 3, accel: 2, handling: 2, offroad: 5, desc: 'Kjører fint i gresset' },
    { id: 'scooter', name: 'Scooter',       speed: 2, accel: 5, handling: 5, offroad: 3, desc: 'Rask og lett å svinge' },
  ];

  // shown on the track cards (the English keys are used as CSS classes)
  RG.LEVEL_NAMES = { Easy: 'Lett', Medium: 'Middels', Hard: 'Vanskelig', Expert: 'Ekspert' };

  // What the game says out loud (Norwegian voice, see the "Stemme" part of js/audio.js).
  // Written for children who can't read yet: short and calm. tools/phrases.js builds the list of
  // voice clips from this, so every sentence the game can say must come from here.
  RG.SAY = {
    screens: { chars: 'Velg hvem som skal kjøre!', vehicles: 'Hva vil du kjøre?', tracks: 'Velg en bane!' },
    animal: { Rev: 'reven', 'Bjørn': 'bjørnen', Katt: 'katten', Frosk: 'frosken', Pingvin: 'pingvinen', Kanin: 'kaninen', 'Enhjørning': 'enhjørningen', Robot: 'roboten' },
    character: (c) => c.name + ', ' + RG.SAY.animal[c.animal] + '!',
    vehicle: (v) => v.name + '! ' + v.desc + '.',
    trackStart: (t) => t.name + ', gjør deg klar!', // one sentence: it must end before "Kjør!" (3.5 s)
    go: 'Kjør!',
    // tutorial hints: text on screen -> what is said
    hints: {
      'Gjør deg klar! Grønn KJØR kjører. Rød STOPP bremser.': null, // the track name + "Gjør deg klar!" is said instead
      'Bilen kjører av seg selv. Du bare styrer!': 'Kjør! Bilen kjører av seg selv. Du bare styrer.',
      'Hold inne den grønne KJØR-knappen!': 'Kjør! Hold inne den grønne knappen!',
      'Trykk på pilene for å svinge!': 'Trykk på pilene for å svinge!',
      'Supert! Kjør over de gule pilene, så går det fort!': 'Supert! Kjør over de gule pilene, så går det fort!',
      'Hold deg på veien. I gresset går det sakte!': 'Hold deg på veien. I gresset går det sakte!',
      'Står du fast? Hold inne røde STOPP for å rygge.': 'Står du fast? Hold inne den røde knappen for å rygge.',
    },
    splash: 'Plask!',
    numbers: ['null', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni'],
    lap: (n) => 'Runde ' + RG.SAY.numbers[n] + '!',
    lastLap: 'Siste runde!',
    finish: 'Mål!',
    wrongWay: 'Feil vei! Snu!',
    places: ['', 'Første', 'Andre', 'Tredje', 'Fjerde', 'Femte'],
    result: (place, msg) => RG.SAY.places[place] + ' plass! ' + msg,
  };
  // the message on the results screen (also said out loud)
  RG.RESULT_MSG = {
    champion: 'Du er mester på alle banene!',
    win: 'Fantastisk kjørt!',
    podium: 'Flott løp!',
    other: 'Godt forsøk! Kjør igjen for å vinne en stjerne.',
    record: ' Ny rekord!',
  };

  RG.charById = (id) => RG.CHARACTERS.find((c) => c.id === id) || RG.CHARACTERS[0];
  RG.vehById = (id) => RG.VEHICLES.find((v) => v.id === id) || RG.VEHICLES[0];

  // Physics numbers derived from the 1..5 stats.
  RG.vehicleStats = function (v) {
    return {
      maxSpeed: 390 + v.speed * 32,
      accel: 200 + v.accel * 52,
      turn: 1.35 + v.handling * 0.15,
      grip: 11 + v.handling * 2.2,
      offroad: v.offroad,
    };
  };

  // offroad: speed multiplier when off the road (before vehicle bonus).
  // grip: multiplier on tyre grip (snow is slippery).
  RG.THEMES = {
    meadow: {
      sky: '#8fd3ff',
      ground: '#7dcf5c', ground2: '#6cc04c', ground3: '#94dc72',
      road: '#5f6672', roadEdge: '#ffffff', curb: '#e8423f', line: 'rgba(255,255,255,0.65)',
      offroad: 0.45, grip: 1, dust: '#8a6a3a',
      decos: ['tree', 'tree', 'flower', 'flower', 'bush'],
    },
    river: {
      sky: '#8fd3ff',
      ground: '#69c45a', ground2: '#5bb24d', ground3: '#86d673',
      road: '#5c6370', roadEdge: '#ffffff', curb: '#2f7de1', line: 'rgba(255,255,255,0.65)',
      offroad: 0.42, grip: 1, dust: '#7a5f36',
      decos: ['tree', 'bush', 'flower', 'pond', 'tree'],
    },
    forest: {
      sky: '#a6d9f2',
      ground: '#3f9a4a', ground2: '#35883f', ground3: '#52ad58',
      road: '#605a55', roadEdge: '#f4e9d0', curb: '#c0392b', line: 'rgba(255,255,255,0.55)',
      offroad: 0.4, grip: 1, dust: '#5a4426',
      decos: ['pine', 'pine', 'pine', 'mushroom', 'bush'],
    },
    valley: {
      sky: '#8fd3ff',
      ground: '#9fd36a', ground2: '#8fc45c', ground3: '#b6e284',
      road: '#5f6672', roadEdge: '#ffffff', curb: '#f39c12', line: 'rgba(255,255,255,0.65)',
      offroad: 0.42, grip: 1, dust: '#8a6a3a',
      decos: ['tree', 'tree', 'bush', 'flower', 'pond', 'rock'],
    },
    ocean: {
      sky: '#7fd0ff',
      ground: '#f1d89c', ground2: '#e9cb87', ground3: '#f8e7bd',
      road: '#5f6672', roadEdge: '#ffffff', curb: '#1e88e5', line: 'rgba(255,255,255,0.65)',
      offroad: 0.45, grip: 1, dust: '#d9b878',
      decos: ['palm', 'palm', 'palm', 'umbrella', 'rock', 'flowerbush'],
    },
    park: {
      sky: '#9bd8ff',
      ground: '#86cf63', ground2: '#78c055', ground3: '#a2de80',
      road: '#545b68', roadEdge: '#ffffff', curb: '#9b59ff', line: 'rgba(255,255,255,0.65)',
      offroad: 0.42, grip: 1, dust: '#8a6a3a',
      decos: ['tree', 'tree', 'bush', 'flower', 'rock', 'flowerbush'],
    },
    desert: {
      sky: '#ffd9a0',
      ground: '#e9c47e', ground2: '#ddb46a', ground3: '#f2d496',
      road: '#7a6c63', roadEdge: '#fff4dd', curb: '#e67e22', line: 'rgba(255,255,255,0.6)',
      offroad: 0.4, grip: 0.92, dust: '#c99a52',
      decos: ['cactus', 'cactus', 'rock', 'rock'],
    },
    snow: {
      sky: '#dcebf8',
      ground: '#eef5fb', ground2: '#dde9f3', ground3: '#ffffff',
      road: '#6e7d8f', roadEdge: '#ffffff', curb: '#2f7de1', line: 'rgba(255,255,255,0.7)',
      offroad: 0.4, grip: 0.42, dust: '#ffffff',
      decos: ['snowpine', 'snowpine', 'snowman', 'rock'],
    },
    volcano: {
      sky: '#6b3328',
      ground: '#4a3632', ground2: '#3c2b28', ground3: '#5a423c',
      road: '#3b3b42', roadEdge: '#ffcf6b', curb: '#ff5a1f', line: 'rgba(255,220,150,0.6)',
      offroad: 0.34, grip: 0.95, dust: '#ff8a3d',
      decos: ['lavarock', 'lavarock', 'lavapool', 'rock'],
    },
  };

  // Tracks get progressively harder: narrower roads, sharper corners,
  // more laps, faster opponents, slippery oil and icy roads.
  // ai: skill (fraction of top speed) of the 4 opponents.
  // rubber: how strongly opponents wait for / catch up with the player.
  // boosts/oil: t = position along the lap (0..1), lat = sideways (-0.5..0.5 of width).
  RG.TRACKS = [
    {
      id: 'meadow', name: 'Solengen', difficulty: 'Easy', theme: 'meadow',
      autoShortcuts: 1,
      laps: 2, width: 300, tutorial: true,
      ai: [0.48, 0.53, 0.58, 0.63], rubber: 0.55,
      points: [[0, -600], [700, -600], [1100, -300], [1100, 300], [700, 600], [-700, 600], [-1100, 300], [-1100, -300], [-700, -600]],
      boosts: [{ t: 0.12, lat: 0 }, { t: 0.62, lat: 0 }],
      oil: [],
      decoCount: 170,
    },
    {
      id: 'river', name: 'Elvesvingen', difficulty: 'Easy', theme: 'river',
      autoShortcuts: 2,
      laps: 3, width: 250,
      ai: [0.6, 0.65, 0.7, 0.75], rubber: 0.45,
      points: [[0, -700], [800, -800], [1400, -400], [1300, 300], [700, 500], [300, 900], [-500, 900], [-1100, 500], [-1200, -200], [-700, -700]],
      boosts: [{ t: 0.08, lat: 0.15 }, { t: 0.45, lat: -0.15 }, { t: 0.78, lat: 0 }],
      oil: [],
      decoCount: 200,
    },
    {
      id: 'forest', name: 'Granskogen', difficulty: 'Medium', theme: 'forest',
      autoShortcuts: 3,
      laps: 3, width: 215,
      ai: [0.68, 0.73, 0.78, 0.82], rubber: 0.32,
      points: [[0, -900], [900, -900], [1400, -500], [1000, 0], [1500, 500], [1100, 1000], [300, 800], [-200, 1200], [-1000, 1000], [-1300, 300], [-800, -100], [-1300, -600], [-800, -1000]],
      boosts: [{ t: 0.05, lat: 0 }, { t: 0.5, lat: 0.2 }],
      oil: [{ t: 0.33, lat: 0.2 }, { t: 0.72, lat: -0.2 }],
      decoCount: 320,
    },
    {
      // A long track with two secret dirt-road shortcuts.
      id: 'valley', name: 'Snarveidalen', difficulty: 'Medium', theme: 'valley',
      autoShortcuts: 2,
      laps: 2, width: 230,
      ai: [0.68, 0.73, 0.78, 0.82], rubber: 0.3,
      points: [[0, -1600], [1200, -1600], [2000, -1500], [2400, -1000], [3200, -900], [3500, -200], [3200, 500], [2400, 600], [2100, 1200], [2000, 1900], [1200, 2200], [400, 2300], [0, 3000], [-800, 3200], [-1500, 2900], [-1700, 2200], [-2300, 1700], [-2500, 800], [-2400, -400], [-1800, -1300], [-1000, -1600]],
      shortcuts: [
        { from: [2400, -1000], to: [2400, 600], via: [[2550, -450], [2550, 100]], width: 150 },
        { from: [400, 2300], to: [-1700, 2200], via: [[-300, 2350], [-1000, 2330]], width: 150, oil: [0.5] },
      ],
      boosts: [{ t: 0.04, lat: 0 }, { t: 0.5, lat: 0.15 }, { t: 0.8, lat: -0.1 }],
      oil: [{ t: 0.66, lat: 0.2 }],
      decoCount: 420,
    },
    {
      // Beach track: a glass tunnel under the sea, a ramp jump over water,
      // and flowering bushes at the finish line.
      id: 'ocean', name: 'Haveventyret', difficulty: 'Medium', theme: 'ocean',
      autoShortcuts: 2,
      laps: 3, width: 230, finishBushes: true,
      ai: [0.68, 0.73, 0.78, 0.83], rubber: 0.3,
      points: [[0, -1200], [600, -1200], [900, -1200], [1200, -1200], [2000, -900], [2300, -200], [2000, 500], [1500, 900], [1300, 1600], [800, 2300], [0, 2500], [-800, 2300], [-1300, 1600], [-1500, 900], [-2100, 500], [-2400, -200], [-2000, -900], [-1200, -1200]],
      sea: [[[-4200, 1300], [-2600, 1450], [-1000, 1250], [0, 1380], [1000, 1250], [2600, 1450], [4200, 1300], [4200, 4400], [-4200, 4400]]],
      jumps: [{ at: [-2250, -560], gap: 170 }],
      loops: [{ at: [40, -1200], radius: 190 }],
      boosts: [{ at: [-2330, -330], lat: 0 }, { t: 0.08, lat: 0 }, { at: [800, 2300], lat: 0 }],
      oil: [],
      decoCount: 300,
    },
    {
      // Stunt track: two loop-the-loops (upside down!) and two wall-ride turns (sideways!).
      id: 'stunt', name: 'Stuntparken', difficulty: 'Medium', theme: 'park',
      laps: 3, width: 240,
      ai: [0.68, 0.73, 0.78, 0.83], rubber: 0.3,
      points: [[0, -1300], [700, -1300], [1050, -1300], [1400, -1300], [2200, -1100], [2500, -400], [2200, 300], [1400, 500], [700, 500], [0, 500], [-700, 500], [-1400, 500], [-2200, 300], [-2500, -400], [-2200, -1100], [-1400, -1300], [-700, -1300]],
      loops: [{ at: [250, -1300], radius: 170 }, { at: [650, 500], radius: 170 }],
      banks: [{ from: [1850, -1240], to: [1850, 440], angle: 80 }, { from: [-1850, 440], to: [-1850, -1240], angle: 70 }],
      boosts: [{ at: [80, -1300], lat: 0 }, { at: [1100, 500], lat: 0 }, { at: [-1000, -1300], lat: 0.15 }],
      oil: [],
      decoCount: 300,
    },
    {
      id: 'desert', name: 'Ørkenjuvet', difficulty: 'Medium', theme: 'desert',
      autoShortcuts: 3,
      laps: 3, width: 195,
      ai: [0.74, 0.79, 0.84, 0.88], rubber: 0.25,
      points: [[0, -1000], [1200, -1000], [1500, -700], [1200, -400], [200, -400], [-100, -100], [200, 200], [1300, 200], [1600, 550], [1300, 900], [-900, 900], [-1300, 500], [-1300, -600], [-900, -1000]],
      boosts: [{ t: 0.03, lat: 0 }, { t: 0.42, lat: 0 }, { t: 0.7, lat: 0.15 }],
      oil: [{ t: 0.2, lat: -0.15 }, { t: 0.31, lat: 0.2 }, { t: 0.58, lat: -0.2 }, { t: 0.86, lat: 0.1 }],
      decoCount: 230,
    },
    {
      id: 'snow', name: 'Snøfjellet', difficulty: 'Hard', theme: 'snow',
      autoShortcuts: 3,
      laps: 3, width: 180,
      ai: [0.78, 0.83, 0.88, 0.92], rubber: 0.2,
      points: [[0, -1100], [1000, -1100], [1500, -800], [1500, -200], [900, 0], [400, -300], [0, 0], [300, 500], [1000, 500], [1400, 900], [1000, 1300], [0, 1300], [-600, 900], [-1000, 1300], [-1600, 1000], [-1500, 200], [-900, -100], [-1400, -600], [-900, -1100]],
      boosts: [{ t: 0.04, lat: 0 }, { t: 0.55, lat: 0 }],
      oil: [{ t: 0.27, lat: 0.2 }, { t: 0.66, lat: -0.15 }, { t: 0.82, lat: 0.2 }],
      decoCount: 300,
    },
    {
      id: 'volcano', name: 'Vulkanløpet', difficulty: 'Expert', theme: 'volcano',
      autoShortcuts: 3,
      laps: 3, width: 165,
      ai: [0.82, 0.87, 0.92, 0.96], rubber: 0.14,
      points: [[0, -1100], [800, -1100], [1100, -800], [800, -500], [1100, -200], [1500, -400], [1700, 0], [1400, 400], [900, 300], [600, 600], [900, 900], [1300, 1000], [1100, 1400], [300, 1400], [-200, 1000], [-600, 1400], [-1300, 1300], [-1500, 700], [-900, 500], [-1100, 0], [-1600, -300], [-1400, -900], [-800, -1100]],
      boosts: [{ t: 0.02, lat: 0 }, { t: 0.36, lat: 0.15 }, { t: 0.64, lat: -0.1 }],
      oil: [{ t: 0.14, lat: 0.15 }, { t: 0.25, lat: -0.2 }, { t: 0.47, lat: 0.2 }, { t: 0.56, lat: -0.15 }, { t: 0.75, lat: 0.15 }, { t: 0.9, lat: -0.2 }],
      decoCount: 260,
    },
  ];
})(window.RG);
