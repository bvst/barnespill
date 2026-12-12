'use strict';
/* Ramakien – thai-ordene barna lærer. th = thai skrift, tr = uttale (enkel lydskrift), no = norsk.
   "part" sier hvilken del av historien ordet hører til. */
var RK = window.RK = window.RK || {};
RK.WORDS = {
  sawatdi:  { th: 'สวัสดี',    tr: 'sa-wat-dii',   no: 'hei',            e: '🙏', part: 1 },
  chaochai: { th: 'เจ้าชาย',   tr: 'tjao-tjaai',   no: 'prins',          e: '🤴', part: 1 },
  chaoying: { th: 'เจ้าหญิง',  tr: 'tjao-jing',    no: 'prinsesse',      e: '👸', part: 1 },
  nongchai: { th: 'น้องชาย',   tr: 'nång-tjaai',   no: 'lillebror',      e: '👦', part: 1 },
  racha:    { th: 'พระราชา',   tr: 'pra-raa-tjaa', no: 'konge',          e: '👑', part: 1 },
  pa:       { th: 'ป่า',       tr: 'paa',          no: 'skog',           e: '🌳', part: 1 },
  thanu:    { th: 'ธนู',       tr: 'ta-nuu',       no: 'bue',            e: '🏹', part: 1 },
  yak:      { th: 'ยักษ์',     tr: 'jak',          no: 'troll',          e: '👹', part: 1 },
  thale:    { th: 'ทะเล',      tr: 'ta-lee',       no: 'hav',            e: '🌊', part: 1 },
  sip:      { th: 'สิบ',       tr: 'sip',          no: 'ti',             e: '🔟', part: 1 },
  na:       { th: 'หน้า',      tr: 'naa',          no: 'ansikt',         e: '🙂', part: 1 },
  kwang:    { th: 'กวาง',      tr: 'kwaang',       no: 'hjort',          e: '🦌', part: 1 },
  thong:    { th: 'ทอง',       tr: 'tång',         no: 'gull',           e: '✨', part: 1 },
  suai:     { th: 'สวย',       tr: 'suai',         no: 'vakker',         e: '🌸', part: 1 },
  chuai:    { th: 'ช่วยด้วย',  tr: 'tjuai-duai',   no: 'hjelp!',         e: '🆘', part: 1 },
  ruesi:    { th: 'ฤๅษี',      tr: 'rue-sii',      no: 'eremitt',        e: '🧙', part: 1 },
  nok:      { th: 'นก',        tr: 'nok',          no: 'fugl',           e: '🐦', part: 1 },
  waen:     { th: 'แหวน',      tr: 'waen',         no: 'ring',           e: '💍', part: 1 },
  khopkhun: { th: 'ขอบคุณ',    tr: 'kåp-kun',      no: 'takk',           e: '💛', part: 1 },
  ling:     { th: 'ลิง',       tr: 'ling',         no: 'ape',            e: '🐒', part: 1 },
};
/* Tallene 1–10 (brukes når barna teller Totsakans ansikter). */
RK.NUMBERS = [
  { th: 'หนึ่ง', tr: 'nueng', n: 1 }, { th: 'สอง', tr: 'sång', n: 2 }, { th: 'สาม', tr: 'saam', n: 3 },
  { th: 'สี่', tr: 'sii', n: 4 }, { th: 'ห้า', tr: 'haa', n: 5 }, { th: 'หก', tr: 'hok', n: 6 },
  { th: 'เจ็ด', tr: 'tjet', n: 7 }, { th: 'แปด', tr: 'paet', n: 8 }, { th: 'เก้า', tr: 'kao', n: 9 },
  { th: 'สิบ', tr: 'sip', n: 10 },
];
/* Navnene i historien, med thai skrift. Når fortelleren sier et navn, sies det med thai stemme (th). */
RK.NAMES = {
  ram:    { no: 'Pra Ram',      th: 'พระราม' },
  lak:    { no: 'Pra Lak',      th: 'พระลักษมณ์' },
  sida:   { no: 'Sida',         th: 'สีดา' },
  totsarot: { no: 'Totsarot',  th: 'ทศรถ' },
  kaiyakesi: { no: 'Kaiyakesi', th: 'ไกยเกษี' },
  prot:   { no: 'Pra Prot',     th: 'พระพรต' },
  totsakan: { no: 'Totsakan',   th: 'ทศกัณฐ์' },
  samma:  { no: 'Sammanakha',   th: 'สำมนักขา' },
  marit:  { no: 'Marit',        th: 'มารีศ' },
  sadayu: { no: 'Sadayu',       th: 'สดายุ' },
  hanuman: { no: 'Hanuman',     th: 'หนุมาน' },
  isuan:  { no: 'Isuan',        th: 'อิศวร' },
  narai:  { no: 'Narai',        th: 'นารายณ์' },
  ramakien: { no: 'Ramakien',   th: 'รามเกียรติ์' },
  ayutthaya: { no: 'Ayutthaya', th: 'อยุธยา' },
  longka: { no: 'Longka',       th: 'ลงกา' },
  suankhwan: { no: 'Suan Khwan', th: 'สวนขวัญ' },
};
if (typeof module !== 'undefined') module.exports = RK;
