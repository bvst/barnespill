// Skriver alt spillet kan si (TH.PHRASES i js/data.js) til tools/phrases.json,
// som brukes når taleklipp skal lages. Kjør på nytt når tekstene i js/data.js endres.
// Bruk: node tools/phrases.js
const fs = require('fs');
const path = require('path');
require('../js/data.js');
fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(globalThis.TH.PHRASES, null, 2) + '\n');
console.log(Object.keys(globalThis.TH.PHRASES).length, 'setninger skrevet til tools/phrases.json');
