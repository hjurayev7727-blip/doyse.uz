// DOYSE prototipi (docs/QARORLAR-QUIZ-NURPAY.md 23–29): tasdiqlangan v33 namunasi (dizayn/v33/namuna.html) + haqiqiy ma'lumot bilan yangi ekranlar.
//   node dizayn/darslik/prototip.mjs  → dizayn/darslik/doyse-prototip.html
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('./', import.meta.url)), R = D + '../../';
const { DQ } = await import(R + 'src/darslik_data.mjs');
const { SZ, PAIRS } = await import(R + 'src/data_sz.mjs');
const { NP } = await import(R + 'src/nurpay_data.mjs');
const TOP = JSON.parse(fs.readFileSync(R + 'src/game.mjs', 'utf8').match(/export const TOPICS = (\{.*?\});/)[1]);
const qq = q => ({ q: q.q, o: q.o, c: 0, e: q.e, s: q.s, h: q.h ? 1 : 0 });
const stage = (t, st) => Object.entries(SZ).filter(([id, x]) => id.startsWith(t + st) && (x.typ === 'mc' || x.typ === 'tf')).slice(0, 5).map(([, x]) => ({ q: x.uz.t, o: x.uz.o, c: x.c, e: x.uz.iz }));
const DATA = {
  top: Object.fromEntries(Object.entries(TOP).map(([k, v]) => [k, v.uz])),
  dq: Object.fromEntries(['m05', 'm06', 'm07'].map(t => [t, DQ.filter(q => q.t === t).slice(0, 12).map(qq)])),
  st: Object.fromEntries(['a', 'b', 'c', 'z'].map(s => [s, stage('m05', s)])),
  pairs: { m05: PAIRS.m05 || [], m06: PAIRS.m06 || [], m07: PAIRS.m07 || [] },
  np: NP
};
let s = fs.readFileSync(R + 'dizayn/v33/namuna.html', 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('topilmadi: ' + a.slice(0, 60)); s = s.replace(a, b); };
// --- konstruktor: Quiz, Moslashtirish, NurPay bobi; savol soni erkin; mavzular ✎
rep("const PAL={JH:['blits',", "const PAL={JH:['quiz','mos','np','blits',");
rep("const ksec=s=>s.n*ST[s.id][3]+90;", "const ksec=s=>s.n*(s.id==='quiz'?(s.ts||[1]).length:1)*ST[s.id][3]+90;");
rep("const def={blits:10,", "const def={quiz:10,mos:1,np:8,blits:10,");
rep("s.n=Math.min(s.id==='yomgir'?40:30,Math.max(1,s.n+d))", "s.n=Math.min(s.id==='yomgir'?40:s.id==='quiz'?60:30,Math.max(s.id==='quiz'?10:1,s.n+d))");
rep("daq</div></div>\n <div class=\"stp\"><button onclick=\"kstep(${i},-1)\">−</button><b>${s.n}</b>",
  "daq</div>${K.fan==='JH'&&!fix?`<div class=\"t2\" style=\"font-size:11px;color:var(--ac);font-weight:800;cursor:pointer;margin-top:2px\" onclick=\"kts(${i})\">📚 ${(s.ts||[]).length?s.ts.map(m=>+m.slice(1)).join(', ')+'-mavzu':'joriy mavzu'} ✎</div>`:''}</div>\n <div class=\"stp\"><button onclick=\"kstep(${i},-1)\">−</button><b onclick=\"knum(${i})\" style=\"cursor:pointer;text-decoration:underline dotted\">${s.n}</b>");
rep("const TPL={JH:{avto:[['blits',10],['brif',5],['eksp',3],['tasnif',6],['duel',9],['verdikt',2]],klassik:[['brif',8],['eksp',4],['kart',6],['verdikt',2]],oyinli:[['blits',10],['juft',4],['tasnif',6],['duel',9],['verdikt',1]],tezkor:[['blits',10],['duel',6],['verdikt',1]]},",
  "const TPL={JH:{avto:[['quiz',10],['brif',5],['juft',4],['duel',9],['verdikt',2]],klassik:[['quiz',10],['brif',6],['eksp',4],['kart',6],['verdikt',2]],oyinli:[['quiz',10],['mos',1],['duel',9],['verdikt',1]],tezkor:[['quiz',10],['duel',6],['verdikt',1]]},");
// --- doska: Quiz savoli, vaqt formulasi
rep("<span class=\"bchip\">⚡ Blits · 4 / 10</span><span class=\"bchip\">Tamom bo‘lmagan jinoyat</span>", "<span class=\"bchip\">🎯 Quiz · 7 / 24</span><span class=\"bchip\">5–6-mavzu · darslik</span>");
rep("2-bosqich yakunlandi · <span style=\"color:#FFD56E\">Blits</span>", "1-band yakunlandi · <span style=\"color:#FFD56E\">Quiz</span>");
s = s.replaceAll('BS.t/20', 'BS.t/BS.T').replace("BS.t=BS.t>0?BS.t-1:20;if(BS.t===20)", "BS.t=BS.t>0?BS.t-1:BS.T;if(BS.t===BS.T)");

const ADD = fs.readFileSync(D + 'prototip.js', 'utf8');
s = s.replace('<title>', '<title>DOYSE · Quiz, NurPay — ').replace(/<\/body>\s*<\/html>\s*$/, `<script>const PD=${JSON.stringify(DATA)};\n${ADD}</script>\n</body>\n</html>\n`);
fs.writeFileSync(D + 'doyse-prototip.html', s);
console.log('ok', (s.length / 1024 | 0) + ' KB');
