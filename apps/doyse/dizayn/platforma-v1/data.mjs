// Platforma namunasi uchun ma'lumot: bankdan haqiqiy savollar -> data.js (node dizayn/platforma-v1/data.mjs)
import { writeFileSync } from 'fs';
const src = new URL('../../src/', import.meta.url);
const { FO } = await import(new URL('fanoyin_data.mjs', src)), { GAMES } = await import(new URL('games_data.mjs', src)), { OYIN } = await import(new URL('oyin_data.mjs', src)), { FG } = await import(new URL('fgames_data.mjs', src));
const shuf = (a, s = 7) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const quizOY = (m, n) => OYIN[m].boron.slice(0, n).map((x, i) => { const o = shuf(x.o, i + 3); return { q: x.q, o, c: o.indexOf(x.o[0]), e: x.e, s: 'JK, ' + x.s.replace(':', '-bob, ') + '-mavzu' }; });
const quizFO = (f, t, n) => FO[f].Q.filter(q => q.k === 'mc' && q.t === t).slice(0, n).map(x => ({ q: x.q, o: x.o, c: x.c, e: x.e, s: x.s }));
const pairsOK = p => p.every(([a, b]) => a.length <= 64 && b.length <= 64);
const memFO = (f, title) => { const ok = FO[f].juft.filter(x => pairsOK(x.pairs)), t = ok[0].title; return { title: title || t, pairs: ok.filter(x => x.title === t).flatMap(x => x.pairs).slice(0, 6) }; };
const memJH = () => { const all = Object.values(GAMES).flatMap(m => m.juft || []).filter(x => pairsOK(x.pairs)); return { title: "Qoida va prinsip", pairs: all[0].pairs.slice(0, 6) }; };
const tas1 = GAMES.m01.tasnif[0], tas2 = FG.dhn.tasnif.sets[0];
const G = [
 { id: 'jh-quiz', type: 'quiz', fan: 'jh', title: 'Jinoyat qonuni: asoslar', items: quizOY('m01', 10) },
 { id: 'kh-quiz', type: 'quiz', fan: 'kh', title: 'Konstitutsiya: xalq hokimiyati', items: quizFO('kh', 'k01', 10) },
 { id: 'fh-quiz', type: 'quiz', fan: 'fh', title: 'Fuqarolik huquqi: kirish', items: quizFO('fh', 'f01', 10) },
 { id: 'jh-tasnif', type: 'tasnif', fan: 'jh', title: tas1.title, cats: tas1.cats, items: tas1.cards.map(c => ({ t: c.t, c: c.c, e: c.e })) },
 { id: 'dhn-tasnif', type: 'tasnif', fan: 'dhn', title: tas2.title, cats: tas2.cats, items: tas2.items.slice(0, 9).map(c => ({ t: c.t, c: c.c })) },
 { id: 'kh-xotira', type: 'xotira', fan: 'kh', ...memFO('kh', 'Hujjat va yil') },
 { id: 'xoh-xotira', type: 'xotira', fan: 'xoh', ...memFO('xoh', 'Norma va manba') },
 { id: 'jh-xotira', type: 'xotira', fan: 'jh', ...memJH() },
 { id: 'xoh-quiz', type: 'quiz', fan: 'xoh', title: 'Xalqaro huquq: manbalar', items: quizFO('xoh', 'x01', 10) },
];
for (const g of G) if (!(g.items || g.pairs).length) throw new Error('bo‘sh: ' + g.id);
writeFileSync(new URL('data.js', import.meta.url), 'window.DATA=' + JSON.stringify(G) + ';\n');
console.log(G.map(g => g.id + ':' + (g.items || g.pairs).length + (g.cats ? '/' + g.cats.length : '')).join(' '));
