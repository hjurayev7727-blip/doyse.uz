/* ---------- Akademiya (REJA-N1-PLATFORMA 3-bo'lim): #/akademiya — katalog, #/akademiya/<kod> — kurs, #/akademiya/<kod>/<dars> — dars,
   #/akademiya/<kod>/test — yakuniy test. Matn: GET /api?action=ak (kv), rasmlar: /akademiya/<kod>/*.svg.
   Progress (12.11, qaror 26): kirgan foydalanuvchida serverda (web.ak.prog/save/final), mehmonda — brauzerda (ak_p). ---------- */
const AKD = {}, AKW = {}, AKT = {};
let AKF = '';
LU.cap = '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v6"/>';
const akQ = (kod, dars) => 'kod=' + encodeURIComponent(kod || '') + '&dars=' + encodeURIComponent(dars || '');
function akGet(kod, dars) {
  const q = akQ(kod, dars);
  if (AKD[q]) return AKD[q];
  if (!AKW[q]) {
    AKW[q] = 1;
    fetch('/api?action=ak&' + q).then(r => r.json()).catch(() => ({ err: 'net' })).then(x => { AKD[q] = x; AKW[q] = 0; if (onR(/^#\/(akademiya|kurs)/)) route(); });
  }
  return null;
}
function akLP() { try { return JSON.parse(localStorage.getItem('ak_p') || '{}'); } catch { return {}; } }
let AKG = null, AKGL = 0;   // server progressi: {p:{kod:{dars:[ok,n]}}, f:{kod:{pct}}, c:{kod:sertifikat}, r:[so'rovlar]}
const akIn = () => !guest && !!SES;
// birinchi yuklashda shu brauzerdagi eski progress (ak_p) serverga bir marta ko'chiriladi (server yozuvini bosmaydi)
function akProg(force) {
  if (!akIn() || AKGL || (AKG && !force)) return;
  AKGL = 1;
  let mig = null; try { if (!localStorage.getItem('ak_pm')) mig = akLP(); } catch { /* xotira yopiq */ }
  api({ a: 'web.ak.prog', token: SES, ...(mig ? { mig } : {}) }).then(r => {
    if (!r.ok) return;   // xato — qayta so'ralmaydi (AKGL qoladi)
    AKGL = 0; AKG = r; if (mig) try { localStorage.setItem('ak_pm', '1'); } catch { /* xotira yopiq */ }
    if (onR(/^#\/(akademiya|kurs)/)) route();
  });
}
// {kod: {dars: {ok, n}}} — eski ko'rinishda (akCard/akMod/akCourse shuni o'qiydi)
function akP() {
  if (!akIn()) return akLP();
  akProg(); const o = {};
  for (const [k, L] of Object.entries(AKG?.p || {})) o[k] = Object.fromEntries(Object.entries(L).map(([id, r]) => [id, { ok: r[0], n: r[1] }]));
  return o;
}
function akSave(kod, id, ok, n, ans) {
  if (akIn()) {
    api({ a: id === 'final' ? 'web.ak.final' : 'web.ak.save', token: SES, kod, dars: id, ans }).then(r => {
      if (!r.ok) { toast(r.err === 'darslar' ? 'Avval barcha darslarni o‘ting.' : 'Natija saqlanmadi. Qayta urinib ko‘ring.'); return; }
      if (!AKG) return;
      if (id === 'final') { AKG.f[kod] = { ok: r.ok, n: r.n, pct: r.best }; if (r.cert) AKG.c[kod] = r.cert; AKG.last = { kod, ...r }; }
      else { AKG.p[kod] = AKG.p[kod] || {}; AKG.p[kod][id] = r.r; }
      const y = scrollY; route(); scrollTo(0, y);
    });
    return;
  }
  if (id === 'final') return;   // mehmon: yakuniy natija saqlanmaydi
  const p = akLP(); p[kod] = p[kod] || {}; p[kod][id] = { ok, n }; try { localStorage.setItem('ak_p', JSON.stringify(p)); } catch { /* xotira yopiq — progress saqlanmaydi */ }
}
const akBc = L => '<div class="bc" style="margin-bottom:12px"><a href="#/kurs">Kurs</a>' + L.map(x => ' / ' + (x[1] ? '<a href="' + x[1] + '">' + esc(x[0]) + '</a>' : esc(x[0]))).join('') + '</div>';
const akWait = x => '<div class="cd gl"><p class="sub2">' + (x?.err ? (x.err === 'nf' ? 'Topilmadi.' : 'Yuklab bo‘lmadi. Sahifani yangilang.') : 'Yuklanmoqda…') + '</p></div>';
const akPar = s => String(s || '').split(/\n\n+/).map(p => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('');
const akTarif = t => t ? '<span class="ak-tf' + (/Ekspert/.test(t) && !/Hammasi/.test(t) ? ' ek' : '') + '">' + esc(t) + '</span>' : '';
const akAll = c => c.modullar.flatMap(m => m.darslar || []);
const akXd = (m, s, live) => window.XD?.(m, s, 0, live) || '';

function akCard(c, P) {
  const d = Object.keys(P[c.kod] || {}).length;
  const st = c.tayyor ? '<span class="ak-st on">' + (d ? d + '/' + c.dars + ' dars' : 'Ochiq · ' + c.dars + ' dars') + '</span>' : '<span class="ak-st">Tez kunda</span>';
  return '<a class="ak-card gl' + (c.tayyor ? ' on' : '') + '" href="#/akademiya/' + c.kod + '"><span class="ak-tag">' + esc(c.yonalish) + '</span><b>' + esc(c.nom) + '</b><small>' + esc(c.turi) + ' · ' + esc(c.davomiylik) + ' · ' + c.modul + ' modul</small>' + st + '</a>';
}
function akList() {
  const x = akGet(); if (!x || x.err === 'net') return akWait(x);
  if (!x.ok || !x.kurslar?.length) return '<div class="ld9">' + akXd('oylayapti', 96) + '<p><b>Tez kunda.</b> Kurslar ro‘yxati shu yerda ochiladi.</p><a class="pill" href="#/dars">Darsga o‘tish</a></div>';   // ro‘yxat yo‘q — «Topilmadi» emas
  // 12.11 28-poll: kurslarga obuna yo'q — «Ma’ruzalar obunasi» ro'yxatda ko'rsatilmaydi, yo'nalish nomi «Bepul»
  const L = x.kurslar.filter(c => c.kod !== 'maruzalar-obunasi').map(c => (c.yonalish === 'Bepul va obuna' ? { ...c, yonalish: 'Bepul' } : c)), Y = [...new Set(L.map(c => c.yonalish))], P = akP();
  const hero = '<section class="ak-hero gl"><div><span class="ak-kick">DOYSE Akademiya</span><h1 class="cap">Universitetda o‘qitilmaydigan <em>amaliy kurslar.</em></h1><p>Amaliyotchi yuristlar tuzgan dastur, O‘zbekiston qonunchiligi, har darsda namuna va test. Kurs oxirida — sud o‘yini va sertifikat.</p></div><div class="ak-xd">' + akXd('salom', 132, 1) + '</div></section>';
  const fc = '<div class="fc2 ak-fc"><button aria-pressed="' + (AKF === '') + '" data-akf="">Hammasi · ' + L.length + '</button>' + Y.map(y => '<button aria-pressed="' + (AKF === y) + '" data-akf="' + esc(y) + '">' + esc(y) + '</button>').join('') + '</div>';
  const F = L.filter(c => !AKF || c.yonalish === AKF), on = F.filter(c => c.tayyor), off = F.filter(c => !c.tayyor), grid = A => '<div class="ak-grid">' + A.map(c => akCard(c, P)).join('') + '</div>';
  return hero + fc + (on.length ? grid(on) : '') + (off.length ? '<details class="ak-more"><summary>Tez kunda (' + off.length + ')</summary>' + grid(off) + '</details>' : '');
}
function akMod(kod, m, P) {
  const ds = m.darslar
    ? m.darslar.map((d, i) => { const r = P[d.id]; return '<a class="ak-dr" href="#/akademiya/' + kod + '/' + d.id + '"><span class="ak-n">' + (r ? '✓' : i + 1) + '</span><span>' + esc(d.nom) + '</span><small>' + (r ? r.ok + '/' + r.n : (d.daqiqa || '') + ' daq') + '</small></a>'; }).join('')
    : (m.reja || []).map((d, i) => '<div class="ak-dr off"><span class="ak-n">' + (i + 1) + '</span><span>' + esc(d) + '</span></div>').join('');
  const t = m.topshiriq;
  const ts = t ? '<div class="ak-box"><b>Modul topshirig‘i</b>' + akPar(t.matn) + (t.natija ? '<p class="sub2">Topshiriladi: ' + esc(t.natija) + '</p>' : '') + (t.rubrika ? '<div class="ak-rb">' + t.rubrika.map(r => '<span>' + esc(r.mezon) + '<em>' + r.ball + '</em></span>').join('') + '</div>' : '') + '</div>' : '';
  const mt = m.materiallar?.length ? '<div class="ak-mat"><b>Materiallar</b><ul>' + m.materiallar.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '';
  return '<details class="ak-mod gl"' + (m.tartib === 1 ? ' open' : '') + '><summary><span class="ak-mn">' + String(m.tartib).padStart(2, '0') + '</span><div><b>' + esc(m.nom) + '</b>' + (m.maqsad ? '<small>' + esc(m.maqsad) + '</small>' : '') + '</div>' + akTarif(m.tarif) + '</summary><div class="ak-drs">' + ds + '</div>' + ts + mt + '</details>';
}
function akCourse(kod) {
  const x = akGet(kod); if (!x?.ok) return akBc([['…']]) + akWait(x);
  const c = x.kurs, P = akP()[kod] || {}, all = akAll(c), done = all.filter(d => P[d.id]).length, pc = all.length ? Math.round(done / all.length * 100) : 0, nx = all.find(d => !P[d.id]) || all[0];
  const kp = '<div class="ak-kp"><span><b>' + esc(c.davomiylik) + '</b>davomiyligi</span><span><b>' + c.modullar.length + '</b>modul</span>' + (all.length ? '<span><b>' + all.length + '</b>dars</span><span><b>' + pc + '%</b>o‘tildi</span>' : '') + '</div>';
  const go = c.tayyor && all.length ? '<div class="acts2" style="margin-top:16px"><a class="pill" href="#/akademiya/' + kod + '/' + nx.id + '">' + (done ? '▶ Davom ettirish' : '▶ Boshlash') + '</a>' + (c.yakuniy_test ? '<a class="ghost" href="#/akademiya/' + kod + '/test">Yakuniy test</a>' : '') + '</div>' : '<p class="sub2" style="margin-top:14px">Kurs tayyorlanmoqda — quyida dastur.</p>';
  let h = akBc([[c.nom]]) + '<section class="ak-hero gl"><div><span class="ak-kick">' + esc(c.yonalish) + ' · ' + esc(c.turi) + '</span><h1 class="cap">' + esc(c.nom) + '</h1><p class="ak-alt">' + esc(c.nom_ru || '') + '<br>' + esc(c.nom_en || '') + '</p>' + kp + go + '</div></section>';
  h += '<div class="ak-tfs">' + [['Asosiy', 'Video darslar, test, topshiriqni AI tekshiradi'], ['Optimal', '+ ekspert tekshiruvi va jonli vebinarlar'], ['Ekspert', '+ mentor, kapston, sud o‘yini, karyera maslahati']].map(t => '<div class="gl"><b>' + t[0] + '</b><small>' + t[1] + '</small></div>').join('') + '</div>';
  h += '<div class="hd"><h2>Dastur</h2></div><div class="ak-mods">' + c.modullar.map(m => akMod(kod, m, P)).join('') + '</div>';
  if (c.yakuniy_test && akIn()) h += akFinalRes(kod);
  if (c.kapston) h += '<div class="hd"><h2>Kapston</h2></div><div class="cd gl ak-box">' + akPar(c.kapston) + '</div>';
  return h;
}
/* test: o[0] — to'g'ri javob; ekranda barqaror tartibda aralashtiriladi */
const akMix = q => q.o.map((t, i) => [t, i]).sort((a, b) => hs(q.q + a[0]) - hs(q.q + b[0]));
function akQ1(q, i, a) {
  const os = akMix(q).map(o => { const cls = a === undefined ? '' : o[1] === 0 ? ' ok' : o[1] === a ? ' no' : ' dim'; return '<button class="ak-o' + cls + '" data-akq="' + i + '" data-ako="' + o[1] + '"' + (a === undefined ? '' : ' disabled') + '>' + esc(o[0]) + '</button>'; }).join('');
  const e = a === undefined ? '' : '<p class="ak-e' + (a === 0 ? ' ok' : '') + '">' + (a === 0 ? 'To‘g‘ri. ' : 'Noto‘g‘ri. ') + esc(q.e) + '</p>';
  return '<div class="ak-q gl"><b><span>' + (i + 1) + '</span>' + esc(q.q) + '</b><div class="ak-os">' + os + '</div>' + e + '</div>';
}
function akRes(key, Q) {
  const st = AKT[key] || {}, v = Object.values(st);
  if (v.length < Q.length) return '';
  const ok = v.filter(x => x === 0).length, m = ok === Q.length ? 'golib' : ok >= Q.length / 2 ? 'togri' : 'oylayapti';
  const t = ok === Q.length ? 'A’lo! Hammasi to‘g‘ri.' : ok >= Q.length / 2 ? 'Yaxshi. Xatolar izohini qayta o‘qing.' : 'Darsni yana bir ko‘rib chiqing.';
  return '<div class="ak-res gl">' + akXd(m, 72) + '<div><b>' + ok + ' / ' + Q.length + '</b><span>' + t + '</span></div><button class="ghost" data-akre>Qayta yechish</button></div>';
}
const akTest = (key, Q) => '<div class="ak-test" data-akt="' + key + '">' + Q.map((q, i) => akQ1(q, i, AKT[key]?.[i])).join('') + akRes(key, Q) + '</div>';
function akNamuna(nm) {
  return '<div class="hd"><h2>Namuna: ' + esc(nm.sarlavha || '') + '</h2></div><div class="ak-nm"><div class="gl ak-old"><small>Zaif</small><pre>' + esc(nm.oldin) + '</pre></div><div class="gl ak-new"><small>Kuchli</small><pre>' + esc(nm.keyin) + '</pre><button class="ghost sm" data-akcp>Nusxa olish</button></div></div>' + (nm.izoh ? '<p class="ak-iz">' + esc(nm.izoh) + '</p>' : '');
}
function akBody(kod, d) {
  const src = d.rasm?.svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d.rasm.svg) : '/akademiya/' + kod + '/' + esc(d.rasm?.fayl || '');   // 13.11: yopiq dars rasmi dars bilan keladi
  let h = d.rasm ? '<figure class="ak-img gl"><img src="' + src + '" alt="' + esc(d.rasm.alt || '') + '" loading="lazy" draggable="false"></figure>' : '';
  if (d.kirish) h += '<div class="ak-scene"><span>Vaziyat</span>' + akPar(d.kirish) + '</div>';
  h += '<article class="ak-art">' + (d.bolimlar || []).map(b => '<h2>' + esc(b.sarlavha) + '</h2>' + akPar(b.matn)).join('') + '</article>';
  if (d.namuna) h += akNamuna(d.namuna);
  if (d.tuzoq) h += '<div class="ak-trap gl"><b>Tuzoq</b>' + akPar(d.tuzoq) + '</div>';
  if (d.doysecha) h += '<div class="ak-dx gl">' + akXd('oylayapti', 64) + '<p><b>Doysecha:</b> ' + esc(d.doysecha) + '</p></div>';
  if (d.eslab_qol) h += '<div class="hd"><h2>Eslab qoling</h2></div><ul class="ak-eq">' + d.eslab_qol.map(t => '<li class="gl">' + esc(t) + '</li>').join('') + '</ul>';
  if (d.test) h += '<div class="hd"><h2>Test</h2><span class="sub2">' + d.test.length + ' savol · natija ' + (akIn() ? 'hisobingizda' : 'shu qurilmada') + ' saqlanadi</span></div>' + akTest(kod + '|' + d.id, d.test);
  return h;
}
function akLesson(kod, id) {
  const cx = akGet(kod), x = akGet(kod, id);
  if (!x?.ok || !cx?.ok) return akBc([['…']]) + akWait(x?.err ? x : cx);
  const c = cx.kurs, d = x.dars, all = akAll(c), i = all.findIndex(z => z.id === id), pv = all[i - 1], nx = all[i + 1];
  const head = akBc([[c.nom, '#/akademiya/' + kod], ['Modul ' + d.modul]]) + '<section class="ak-lh"><div><span class="ak-kick">Modul ' + d.modul + ' · dars ' + (i + 1) + '/' + all.length + (d.daqiqa ? ' · ' + d.daqiqa + ' daqiqa' : '') + '</span><h1 class="cap">' + esc(d.nom) + '</h1>' + akTarif(d.tarif) + '</div></section>';
  const next = nx ? '<a class="pill" href="#/akademiya/' + kod + '/' + nx.id + '">' + esc(nx.nom) + ' →</a>' : c.yakuniy_test ? '<a class="pill" href="#/akademiya/' + kod + '/test">Yakuniy test →</a>' : '';
  return head + akBody(kod, d) + '<div class="ak-nav">' + (pv ? '<a class="ghost" href="#/akademiya/' + kod + '/' + pv.id + '">← ' + esc(pv.nom) + '</a>' : '<span></span>') + next + '</div>';
}
// yakuniy natija va sertifikat (server javobi) — 70% dan sertifikat
function akFinalRes(kod) {
  const f = AKG?.f?.[kod], ct = AKG?.c?.[kod], L = AKG?.last?.kod === kod ? AKG.last : null;
  if (!f && !L) return '';
  const cur = L ? '<b>' + L.pct + '%</b> — ' + (L.pct >= 70 ? 'yakuniy test topshirildi.' : 'sertifikat uchun 70% kerak. Darslarni takrorlab, qayta urinib ko‘ring.') : '';
  return '<div class="ak-box gl">' + (cur ? '<p>' + cur + '</p>' : '') + (f ? '<p class="sub2">Eng yaxshi natija: ' + f.pct + '%</p>' : '') + (ct ? '<div class="acts2" style="margin-top:10px"><a class="pill" href="#/sertifikat/' + esc(ct.id) + '">Sertifikatni ochish</a></div>' : '') + '</div>';
}
function akFinal(kod) {
  const cx = akGet(kod); if (!cx?.ok) return akBc([['…']]) + akWait(cx);
  const c = cx.kurs; if (!c.yakuniy_test) return akBc([[c.nom, '#/akademiya/' + kod]]) + akWait({ err: 'nf' });
  const bc = akBc([[c.nom, '#/akademiya/' + kod], ['Yakuniy test']]) + '<section class="ak-lh"><div><span class="ak-kick">Butun kurs bo‘yicha</span><h1 class="cap">Yakuniy test</h1></div></section>';
  if (!akIn()) return bc + '<p class="sub2" style="margin-bottom:12px">Natija va sertifikat saqlanishi uchun tizimga kiring.</p>' + akTest(kod + '|final', c.yakuniy_test);
  akProg(); if (!AKG) return bc + akWait(null);
  const all = akAll(c), P = AKG.p[kod] || {}, left = all.filter(d => !P[d.id]);
  if (left.length) return bc + '<div class="cd gl"><p><b>Yakuniy test barcha darslar o‘tilgach ochiladi.</b></p><p class="sub2">O‘tildi: ' + (all.length - left.length) + ' / ' + all.length + ' dars. Har darsning testini yeching.</p><div class="acts2" style="margin-top:12px"><a class="pill" href="#/akademiya/' + kod + '/' + left[0].id + '">' + esc(left[0].nom) + ' →</a></div></div>';
  return bc + '<p class="sub2" style="margin-bottom:12px">70% va undan yuqori natijada tekshirish havolasi bilan sertifikat beriladi.</p>' + akFinalRes(kod) + akTest(kod + '|final', c.yakuniy_test);
}
V.kurs = a => V.akademiya(a);
V.akademiya = a => a[1] && a[2] === 'test' ? akFinal(a[1]) : a[1] && a[2] ? akLesson(a[1], a[2]) : a[1] ? akCourse(a[1]) : akList();
function akPick(t) {
  const key = t.closest('[data-akt]')?.dataset.akt; if (!key) return;
  if (t.hasAttribute('data-akre')) { AKT[key] = {}; route(); return; }
  AKT[key] = AKT[key] || {};
  const st = AKT[key], i = +t.dataset.akq;
  if (st[i] !== undefined) return;
  st[i] = +t.dataset.ako;
  const [kod, id] = key.split('|'), Q = id === 'final' ? AKD[akQ(kod)].kurs.yakuniy_test : AKD[akQ(kod, id)].dars.test, v = Object.values(st);
  if (v.length === Q.length) akSave(kod, id, v.filter(x => x === 0).length, Q.length, Q.map((_, j) => st[j]));
  const y = scrollY; route(); scrollTo(0, y);
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-akf],[data-akq],[data-akre],[data-akcp]'); if (!t) return;
  e.stopPropagation();
  if (t.hasAttribute('data-akf')) { AKF = t.dataset.akf; route(); return; }
  if (t.hasAttribute('data-akcp')) { const p = t.parentNode.querySelector('pre'); if (p && navigator.clipboard) navigator.clipboard.writeText(p.textContent).then(() => toast('Nusxa olindi')); return; }
  akPick(t);
}, true);
