'use strict';
/* Sang Thong – thai-ordene barna lærer. th = thai skrift, tr = uttale (enkel lydskrift), no = norsk.
   "part" sier hvilken del av historien ordet hører til. */
var RK = window.RK = window.RK || {};
RK.WORDS = {
  // Del 1: Gullskjellet
  sawatdi:  { th: 'สวัสดี',    tr: 'sa-wat-dii',   no: 'hei',            e: '🙏', part: 1 },
  hoi:      { th: 'หอย',       tr: 'håi',          no: 'skjell',         e: '🐚', part: 1 },
  pa:       { th: 'ป่า',       tr: 'paa',          no: 'skog',           e: '🌳', part: 1 },
  ta:       { th: 'ตา',        tr: 'taa',          no: 'bestefar',       e: '👴', part: 1 },
  yai:      { th: 'ยาย',       tr: 'jaai',         no: 'bestemor',       e: '👵', part: 1 },
  kai:      { th: 'ไก่',       tr: 'kai',          no: 'høne',           e: '🐔', part: 1 },
  khao:     { th: 'ข้าว',      tr: 'khaao',        no: 'ris',            e: '🍚', part: 1 },
  mae:      { th: 'แม่',       tr: 'mää',          no: 'mamma',          e: '👩', part: 1 },
  luk:      { th: 'ลูก',       tr: 'luuk',         no: 'barnet mitt',    e: '👶', part: 1 },
  nam:      { th: 'น้ำ',       tr: 'naam',         no: 'vann',           e: '💧', part: 1 },
  nak:      { th: 'นาค',       tr: 'naak',         no: 'naga-slange',    e: '🐍', part: 1 },
  ruea:     { th: 'เรือ',      tr: 'ruea',         no: 'båt',            e: '⛵', part: 1 },
  // Del 2: Hos jak-mor Phanthurat
  yak:      { th: 'ยักษ์',     tr: 'jak',          no: 'troll',          e: '👹', part: 2 },
  rak:      { th: 'รัก',       tr: 'rak',          no: 'å være glad i',  e: '💕', part: 2 },
  bo:       { th: 'บ่อ',       tr: 'båå',          no: 'brønn',          e: '🪣', part: 2 },
  ngoen:    { th: 'เงิน',      tr: 'ngoen',        no: 'sølv',           e: '🥈', part: 2 },
  thong:    { th: 'ทอง',       tr: 'tång',         no: 'gull',           e: '✨', part: 2 },
  niu:      { th: 'นิ้ว',      tr: 'niu',          no: 'finger',         e: '☝️', part: 2 },
  rongthao: { th: 'รองเท้า',   tr: 'rång-thao',    no: 'sko',            e: '👟', part: 2 },
  maithao:  { th: 'ไม้เท้า',   tr: 'maai-thao',    no: 'stav',           e: '🦯', part: 2 },
  bin:      { th: 'บิน',       tr: 'bin',          no: 'fly',            e: '🕊️', part: 2 },
  phukhao:  { th: 'ภูเขา',     tr: 'phuu-khao',    no: 'fjell',          e: '⛰️', part: 2 },
  khothot:  { th: 'ขอโทษ',     tr: 'khåå-thoot',   no: 'unnskyld',       e: '🥺', part: 2 },
  // Del 3: Chao Ngo og blomsterkransen
  mueang:   { th: 'เมือง',     tr: 'mueang',       no: 'by',             e: '🏯', part: 3 },
  dek:      { th: 'เด็ก',      tr: 'dek',          no: 'barn',           e: '🧒', part: 3 },
  dokmai:   { th: 'ดอกไม้',    tr: 'dååk-maai',    no: 'blomst',         e: '🌺', part: 3 },
  daeng:    { th: 'แดง',       tr: 'dääng',        no: 'rød',            e: '🔴', part: 3 },
  chet:     { th: 'เจ็ด',      tr: 'tjet',         no: 'sju',            e: '7️⃣', part: 3 },
  chaoying: { th: 'เจ้าหญิง',  tr: 'tjao-jing',    no: 'prinsesse',      e: '👸', part: 3 },
  phuangmalai: { th: 'พวงมาลัย', tr: 'phuang-maa-lai', no: 'blomsterkrans', e: '💮', part: 3 },
  krathom:  { th: 'กระท่อม',   tr: 'kra-thåm',     no: 'hytte',          e: '🛖', part: 3 },
  na:       { th: 'นา',        tr: 'naa',          no: 'rismark',        e: '🌾', part: 3 },
  chaidi:   { th: 'ใจดี',      tr: 'tjai-dii',     no: 'snill',          e: '😊', part: 3 },
  // Del 4: Prøvene
  pla:      { th: 'ปลา',       tr: 'plaa',         no: 'fisk',           e: '🐟', part: 4 },
  roi:      { th: 'ร้อย',      tr: 'råi',          no: 'hundre',         e: '💯', part: 4 },
  kwang:    { th: 'กวาง',      tr: 'kwaang',       no: 'hjort',          e: '🦌', part: 4 },
  ma:       { th: 'ม้า',       tr: 'maa',          no: 'hest',           e: '🐴', part: 4 },
  chana:    { th: 'ชนะ',       tr: 'tja-na',       no: 'vinne',          e: '🏆', part: 4 },
  kaeng:    { th: 'แกง',       tr: 'kääng',        no: 'gryte',          e: '🍲', part: 4 },
  khropkhrua: { th: 'ครอบครัว', tr: 'khrååp-khrua', no: 'familie',       e: '👨‍👩‍👦', part: 4 },
  khopkhun: { th: 'ขอบคุณ',    tr: 'khååp-khun',   no: 'takk',           e: '💛', part: 4 },
};
/* Tallene 1–10 (brukes når barna teller på thai). */
RK.NUMBERS = [
  { th: 'หนึ่ง', tr: 'nueng', n: 1 }, { th: 'สอง', tr: 'sång', n: 2 }, { th: 'สาม', tr: 'saam', n: 3 },
  { th: 'สี่', tr: 'sii', n: 4 }, { th: 'ห้า', tr: 'haa', n: 5 }, { th: 'หก', tr: 'hok', n: 6 },
  { th: 'เจ็ด', tr: 'tjet', n: 7 }, { th: 'แปด', tr: 'paet', n: 8 }, { th: 'เก้า', tr: 'kao', n: 9 },
  { th: 'สิบ', tr: 'sip', n: 10 },
];
/* Navnene i historien, med thai skrift. Når fortelleren sier et navn, sies det med thai stemme (th). */
RK.NAMES = {
  sangthong: { no: 'Sang Thong', th: 'สังข์ทอง' },
  sang:      { no: 'Phra Sang',  th: 'พระสังข์' },
  ngo:       { no: 'Chao Ngo',   th: 'เจ้าเงาะ' },
  yotsawimon: { no: 'Yotsawimon', th: 'ยศวิมล' },
  chanthewi: { no: 'Chan Thewi', th: 'จันท์เทวี' },
  chantha:   { no: 'Chantha',    th: 'จันทา' },
  phuchong:  { no: 'Phuchong',   th: 'ภุชงค์' },
  phanthurat: { no: 'Phanthurat', th: 'พันธุรัต' },
  samon:     { no: 'Samon',      th: 'สามนต์' },
  montha:    { no: 'Montha',     th: 'มณฑา' },
  rochana:   { no: 'Rochana',    th: 'รจนา' },
  phrain:    { no: 'Phra In',    th: 'พระอินทร์' },
};
if (typeof module !== 'undefined') module.exports = RK;
