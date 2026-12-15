// 16.12: odobsiz so'z filtri — node test/sozfiltr.unit.mjs
import assert from 'node:assert/strict';
import { sozFiltr } from '../src/soz-filtr.mjs';

// biome-ignore format: ro'yxat
const YOMON = [
  'qo‘toq', "qo'toq", 'Qotaq', 'q0t0q', 'qo_toq', 'ққўтоқ', 'қўтоқ', 'котак', 'kotak77', 'q.o.t.o.q', 'qo​toq',
  'jalab', 'JALAB', 'j@l@b', 'ja1ab', 'жалаб', 'jaaalab', 'j a l a b', 'Jalabxon',
  'sik', 's1k', 'сик', 'sikay', 's i k', 'siktir', 'сиктир', 'onangni sikay', 'Ali sikaman', 'sikishaman',
  'amingni', 'амингни', 'omjiq', 'haromi', 'ҳароми', 'haromzoda', 'qanjiq', 'fohisha', 'ahmoq', 'dalbayob', 'далбаёб', 'долбоёб', 'dolbaeb',
  'хуй', 'xuy', 'х у й', 'xyй хуй', 'хуууй', 'нахуй', 'похуй', 'хуйло', 'хуйня', 'хуёвый', 'хуесос', 'охуел', 'huy',
  'блять', 'бля', 'блядь', 'blyat', 'сука', 'суки', 'suka', 'cyka', '$uka', 'сучка',
  'пизда', 'пиздец', 'пи3да', 'pizdets', 'spizdil', 'ебать', 'ёбаный', 'ебал', 'заебал', 'наебать', 'ебанутый', 'ебло', 'уебан',
  'пидор', 'пидорас', 'пидр', 'мудак', 'гандон', 'gondon', 'g0nd0n', 'залупа', 'шлюха', 'говно', 'жопа', 'лох', 'чмо',
  'fuck', 'FUCKER', 'f.u.c.k', 'bitch', 'porno', 'seks', 'sex', 'Zo‘r jalab bola',
];
assert.deepEqual(
  YOMON.filter(s => sozFiltr(s)),
  [],
  'ushlanmadi',
);

// biome-ignore format: ro'yxat
const TOZA = [
  'Siddiq', 'Siddiqov Sardor', 'Сиддиқ', 'Sikandar', 'Сикандар', 'Iskandar', 'Sikorskiy', 'Aminov', 'Amina', 'Aminjon', 'Аминжон', 'Амангул', 'Omina', 'Omonov',
  'Jalol', 'Jaloliddin', 'Жалолиддин', 'Jaloluddin', 'Jahongir', 'Xudoyberdiyev', 'Худойберди', 'Xurshid', 'Xusan', 'Husan', 'Husniddin', 'Xushnud', 'Xuseyn', 'Хусейн', 'Nuxuyev',
  'Себастьян', 'Sebastian', 'Eberhard', 'Ebubakir', 'Эбубакир', 'Ebadullayev', 'Zebo', 'Зебо', 'Zebiniso', 'Yoqub', 'Yusupova', 'Debora',
  'Qo‘chqor', 'Qutbiddin', 'Qutlug‘', 'Qodirov', 'Kotiba', 'Otabek', 'Botir', 'Shohruh', 'Suxrob', 'Suhrob', 'Сухроб', 'Sukayna', 'Sakina', 'Musikov', 'Musixon',
  'Mudarris', 'Mudassir', 'Murod', 'Pirnazar', 'Pidayev', 'Lohutiy', 'Loyiha', 'Porsxon', 'Seksenbayev', 'Сексенбаев', 'Sexrona', 'Farangiz', 'Gandom', 'Govhar', 'Gavhar', 'Гавхар',
  'Shahlo', 'Shlomo', 'Nigora', 'Nigina', 'Javlon Abdurahmonova-Xolmirzayeva', 'Ulug‘bek G‘ulomov', 'Aziza Karimova 2',
  'A. B. Karimov', 'S. I. Aliyev', 'Ali 2007', 'Aziz1', 'Kim Yu Na', 'Tsoy Viktor', 'Li', 'Dilnoza ⭐️', 'Гулбадан', 'Мухаббат', 'Абдухалил', 'Oydin', 'Хуршида', 'Блинов', 'Blok',
  // so'z buluti: huquq atamalari
  'harom', 'жалоба', 'jalb qilish', 'sikl', 'fohishaxona', 'pornografiya', 'seksual zo‘ravonlik', 'mandat', 'sukut', 'debat', 'sud', 'qotillik', 'qo‘shmachilik', 'amaliyot', 'aminlik', 'Konstitutsiya', 'himoya', 'huquq', 'ҳуқуқ', 'xulq', 'siqish', 'komakchi',
];
assert.deepEqual(
  TOZA.filter(s => !sozFiltr(s)),
  [],
  'noto‘g‘ri ushlandi',
);
assert.ok(sozFiltr('') && sozFiltr(null) && sozFiltr('🙂'));
console.log(`sozfiltr.unit: ${YOMON.length} odobsiz, ${TOZA.length} toza — OK`);
