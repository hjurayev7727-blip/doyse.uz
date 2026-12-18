// Chat (C1, 11.12.2026 — «asosiy funksiya, Telegram darajasida, saytda ham, mini appda ham»).
// Manba: mavjud API — y9.rooms (suhbatlar: Umumiy chat, guruh, jamoa, do'stlar), y9.chat (xabarlar), y9.say (yuborish). Kirish: stok.
// Kompyuterda ikki ustun (ro'yxat | suhbat — Telegram Desktop kabi, J4), telefonda alohida: /chat — ro'yxat, /chat/<xona> — suhbat.
// 12.12 (J3, J16, J17): eski mini app funksiyalari to'liq — reaksiya, javob, pin, o'chirish, shikoyat, @eslatma, stiker, rasm va ovoz
// (shaxsiy chatda), duel chaqiruvi «Qabul qilish» bilan, natija/savol kartasi, «yozmoqda…» va onlayn soni (WebSocket /api/chatws), coin yuborish.
import { h, mount, son } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { kirishKerak, bosh, skelet } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { harflar, korildi, korilganlar, chatSoni, coinYangila } from '../ui/qobiq.js';
import { xabarnoma } from '../ui/komponent.js';
import { holatPing, holatYashirin } from '../core/holat.js';
import { bor } from '../core/router.js';
import { duelChaqir } from '../ui/odamtanla.js';
import { komp } from '../ui/komp.js';
import './chat.css';

const KOD = r => (r === '' ? 'umumiy' : encodeURIComponent(r));
const XONA = p => (!p || p === 'umumiy' ? '' : decodeURIComponent(p));
const soat = ts => {
  if (!ts) return '';
  const d = new Date(ts),
    b = new Date();
  return d.toDateString() === b.toDateString() ? d.toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('uz', { day: '2-digit', month: '2-digit' });
};
const ERR = { slow: 'Juda tez yozyapsiz — biroz kuting.', ban: 'Chatda yozish cheklangan.', short: 'Xabar bo‘sh.', room: 'Bu suhbat yopiq.', auth: 'Qayta kiring.' };

/** Q33 (12.12): chat ro'yxatida guruh nomi qisqa — «|», «·», «—» dan keyingi qism va bezak belgilari tushadi, 26 belgigacha. */
export const qisqaNom = n => {
  const t = String(n || '')
    .split(/\s[|·—–-]\s/)[0]
    .replace(/[\p{Extended_Pictographic}\ufe0f\u200d]/gu, '')
    .replace(/\s+/g, ' ')
    .trim() || String(n || '');
  return t.length > 26 ? t.slice(0, 25).trimEnd() + '…' : t;
};

export default async function chat({ p = {}, query }) {
  const k = query?.get('k');
  const tab = k === 'odamlar' || k === 'dostlar' ? 'odamlar' : k === 'lenta' ? 'lenta' : 'chatlar';
  if (!kirganmi())
    return {
      title: 'Chat',
      node: h('div.sahifa', h('h1.h1.chat-sar', 'Chat'), h('p.kichik', 'Umumiy chat, guruh, jamoa va do‘stlar bilan yozishmalar.'), kirishKerak('Chatdan foydalanish')),
    };
  const tanlangan = p.room != null ? XONA(p.room) : null;
  // Y1: suhbatlar ro'yxati kutmasdan chiziladi; odamlar (onlayn doiralar) orqadan keladi
  const odP = api('ij.people', { stok: S.stok });
  const r = await api('y9.rooms', { stok: S.stok, seen: korilganlar() });
  const od = tab === 'chatlar' && p.room == null ? { ok: 0 } : await odP;
  if (!r.ok) return { title: 'Chat', node: h('div.sahifa', h('h1.h1.chat-sar', 'Chat'), bosh({ ikonka: 'chat', nom: 'Chat yuklanmadi', matn: xatoMatni(r.err) })) };
  const R = r.rooms || [];
  let O = od.ok ? od : { onlayn: [], tavsiya: [], dostlar: [], lenta: [], men: null, jami: 0 };

  // P27 + P33 (12.12): AI ustoz, Murojaat (yordam) va Bildirishnomalar — chat ichida, ro'yxat tepasida
  const MAXSUS_Q = [
    { room: 'ai', title: 'AI ustoz', qisqa: 'AI ustoz', izoh: 'Fan, qonun yoki sayt haqida darhol javob', ik: 'ai', cls: 'chat-av--ai' },
    { room: 'yordam', title: 'Murojaat · Doyse yordam', qisqa: 'Murojaat', izoh: 'Mutaxassis Telegram orqali javob beradi', ik: 'naushnik', cls: 'chat-av--yordam' },
    { room: 'bildirishnomalar', title: 'Bildirishnomalar', qisqa: 'E’lonlar', izoh: 'Tizim e’lonlari va eslatmalar', ik: 'qongiroq', cls: 'chat-av--bild' },
  ];
  const royxat = h(
    'div.chat-royxat',
    { role: 'list' },
    // 17.12 (Sultan karta 9/13): uchtasi bitta ixcham qatorda — suhbatlar yuqoriroqdan boshlanadi
    h(
      'div.chat-tez',
      { role: 'listitem' },
      ...MAXSUS_Q.map(x =>
        h('a.chat-tez__b', { href: '/chat/' + x.room, title: x.izoh, class: x.room === tanlangan ? 'faol' : '', 'aria-current': x.room === tanlangan ? 'page' : null }, h('span.chat-av.' + x.cls, ikon(x.ik, { o: 18 })), h('span', x.qisqa)),
      ),
    ),
    ...R.map(x =>
      h(
        'a.chat-q',
        { href: '/chat/' + KOD(x.room), role: 'listitem', class: x.room === tanlangan ? 'faol' : '', 'aria-current': x.room === tanlangan ? 'page' : null },
        h('span.chat-av', { class: [x.room === '' ? 'chat-av--u' : x.room.startsWith('f:') ? 'chat-av--d' : 'chat-av--g', x.onl && 'chat-av--onl'].filter(Boolean).join(' ') }, x.room === '' ? ikon('odamlar', { o: 22 }) : harflar(x.title)),
        h('span.chat-q__matn', h('strong', { title: x.title }, x.room.startsWith('f:') ? x.title : qisqaNom(x.title), x.yangi ? h('em.chat-yangi-tag', 'Yangi tanish') : null), h('span', x.last ? x.last.n + ': ' + x.last.t : x.onl ? 'onlayn' : 'Hali xabar yo‘q')),
        h('span.chat-q__meta', h('small', x.last ? soat(x.last.ts) : ''), x.unread > 0 && h('em', x.unread > 99 ? '99+' : String(x.unread))),
      ),
    ),
  );

  const jamiJoy = h('span.chat-jami-joy');
  const doiraJoy = h('div.chat-doira-joy');
  const odChiz = () => {
    mount(jamiJoy, O.jami > 0 && h('small.chat-jami', h('i'), O.jami + ' onlayn'));
    mount(doiraJoy, doiralar(O, () => odChiz()));
  };
  if (od.ok) odChiz();
  else
    odP.then(x => {
      if (!x.ok) return;
      O = x;
      odChiz();
    });
  const chap = h(
    'aside.chat-chap',
    h('div.chat-chap__bosh', h('h1', 'Chat'), jamiJoy, h('button.ibtn.ibtn--shisha', { type: 'button', 'aria-label': 'Mening QR kodim', title: 'Mening QR kodim', onclick: () => qrOyna(O.men) }, ikon('qr'))),
    doiraJoy,
    h(
      'nav.ichki-tab.chat-tab',
      { 'aria-label': 'Chat bo‘limlari' },
      ...[
        ['chatlar', '/chat', 'Chatlar'],
        ['odamlar', '/chat?k=odamlar', 'Odamlar'],
        ['lenta', '/chat?k=lenta', 'Lenta'],
      ].map(([id, url, nom]) => h('a', { href: url, class: tab === id ? 'faol' : '', 'aria-current': tab === id ? 'page' : null }, nom)),
    ),
    tab === 'odamlar' ? odamlar(O) : tab === 'lenta' ? lenta(O) : royxat,
    // Y4 (Sultan): Telegram kabi pastda o'ngda qalam — yangi suhbat: odam qidirish, guruhdoshlar, QR bitta oynada
    h('button.chat-qalam', { type: 'button', 'aria-label': 'Yangi suhbat', title: 'Yangi suhbat', onclick: async () => yangiSuhbat(O.men ? O : await odP.then(x => (x.ok ? (O = x) : O))) }, ikon('qalam', { o: 24 })),
  );

  const maxsus = MAXSUS_Q.find(x => x.room === tanlangan);
  // 18.12 (Sultan 3/9-punkt): AI ustoz — o'z sahnasi, kompyuterda butun ekran (chat ro'yxatisiz)
  if (maxsus?.room === 'ai') {
    const { aiUstozSahifa } = await import('../ui/ai-ustoz.js');
    korildi('ai');
    return { title: 'AI ustoz', desc: 'Doyse AI ustoz: qonun moddasi, kazus va sertifikat savollariga darhol javob.', node: h('div.chat.chat--ochiq.chat--ai', chap, aiUstozSahifa({ odamga: () => bor('/chat/yordam'), q: query?.get('q') || '' })) };
  }
  // 18.12 (Sultan «odamga yozish yana musor»): Doyse yordam — AI ustoz uslubidagi o'z sahnasi
  if (maxsus?.room === 'yordam') {
    const { yordamSahifa } = await import('../ui/yordam.js');
    korildi('yordam');
    return { title: 'Doyse jamoasi — Chat', node: h('div.chat.chat--ochiq.chat--ai', chap, yordamSahifa({ aiga: () => bor('/chat/ai') })) };
  }
  if (maxsus) {
    const ongM = await maxsusXona(maxsus);
    return { title: maxsus.title + ' — Chat', node: h('div.chat.chat--ochiq', chap, ongM) };
  }
  let xona = tanlangan != null ? R.find(x => x.room === tanlangan) : null;
  if (tanlangan != null && !xona) {
    // QR, tavsiya yoki qidiruvdan kelgan yangi suhbat — kimligini so'raymiz
    const kim = tanlangan.startsWith('f:') ? await api('ij.kim', { stok: S.stok, id: tanlangan.slice(2) }) : null;
    xona = { room: tanlangan, title: kim?.kim?.n || 'Suhbat', ...(kim?.kim?.onl ? { onl: 1 } : {}), d: kim?.kim?.d || '' };
  }
  if (xona?.room.startsWith('f:') && !xona.d) xona.d = [...O.onlayn, ...O.tavsiya, ...O.dostlar].find(x => 'f:' + x.id === xona.room)?.d || '';
  // 15A (komp-vau): kompyuterda o'ng panel bo'sh turmaydi — suhbat tanlanmagan bo'lsa Umumiy chat o'zi ochiladi.
  const avto = !xona && komp() ? R.find(x => x.room === '') : null;
  if (avto) xona = avto;
  const ong = xona ? suhbat(xona) : h('section.chat-ong.chat-ong--bosh', h('span.chat-ong__belgi', ikon('chat', { o: 40 })), h('p', 'Suhbatni tanlang'), h('a.btn.btn--oq.btn--kichik', { href: '/chat?k=odamlar' }, 'Yangi odam topish'));

  return {
    title: xona ? xona.title + ' — Chat' : 'Chat',
    desc: 'Doyse chat: umumiy, guruh, jamoa va do‘stlar bilan yozishma.',
    node: h('div.chat', { class: xona && !avto ? 'chat--ochiq' : '' }, chap, ong),
  };
}

const holatMatn = x => (x.onl ? (x.d ? x.d : 'onlayn') : x.t ? 'oxirgi marta ' + soat(x.t) : '');
const avatar = (x, cls = '') => h('span.chat-av.chat-av--d' + cls, { class: x.onl ? 'chat-av--onl' : '', dataset: { fr: x.lk?.fr || '' } }, harflar(x.n));
const yozish = x => '/chat/' + encodeURIComponent('f:' + x.id);

// Instagram kabi: tepada doiralar — avval o'z yozuvim (Notes), keyin yozuv qoldirganlar, keyin onlayn tanishlar.
// Doira bosilsa — profil kartasi (u yerdan Yozish, Kuzatish, Duel, yozuvga javob)
function doiralar(O, yangila) {
  // story'lilar oldin, keyin yozuvlilar, keyin onlaynlar — bir odam bitta doira (maydonlar birlashadi)
  const M = new Map();
  for (const x of [...(O.stories || []), ...(O.notes || []), ...(O.onlayn || [])]) M.set(x.id, { ...x, ...M.get(x.id) });
  const L = [...M.values()].slice(0, 24);
  if (!L.length && !O.men) return null;
  const pufakcha = nt => nt && h('span.chat-note', h('span', nt));
  const men =
    O.men &&
    h(
      'button.chat-doira__b.chat-doira__b--men',
      { type: 'button', role: 'listitem', title: 'Yozuv va story (24 soat)', onclick: () => yozuvOyna(O.men, yangila) },
      O.men.nt ? pufakcha(O.men.nt) : h('span.chat-note.chat-note--bosh', 'Yozuv…'),
      h('span.chat-doira__h.chat-doira__h--men', { class: O.men.st?.length ? '' : 'chat-doira__h--oq' }, h('span.chat-av.chat-av--d', harflar(O.men.n)), h('i.chat-doira__plus', '+')),
      h('small', 'Siz'),
    );
  return h(
    'div.chat-doira',
    { role: 'list', 'aria-label': 'Yozuvlar va onlayn odamlar', class: L.some(x => x.nt) || O.men?.nt ? 'chat-doira--note' : '' },
    men,
    ...L.map(x => h('button.chat-doira__b', { type: 'button', role: 'listitem', title: x.n + (x.d ? ' — ' + x.d : ''), onclick: () => (x.st?.length ? storyKor(x, x.st) : profilOyna(x)) }, pufakcha(x.nt), h('span.chat-doira__h', { class: x.st?.length ? '' : 'chat-doira__h--oq' }, avatar(x)), h('small', String(x.n).split(' ')[0]))),
  );
}

// I1: o'z yozuvini qo'yish / o'chirish (60 harf, 24 soat)
function yozuvOyna(men, yangila) {
  const storyTanla = h('input', {
    type: 'file',
    accept: 'image/*',
    hidden: true,
    onchange: async () => {
      const f = storyTanla.files?.[0];
      storyTanla.value = '';
      const img = f && (await jpegQil(f));
      if (!img) return xabarnoma('Rasmni ochib bo‘lmadi', 'xato');
      const t = prompt('Story uchun qisqa izoh (ixtiyoriy, 80 harf)') || '';
      const r = await api('ij.story', { stok: S.stok, img, t: t.slice(0, 80) });
      if (!r.ok) return xabarnoma(ERR2[r.err] || xatoMatni(r.err), 'xato');
      men.st = r.st;
      xabarnoma('Story 24 soatga joylandi', 'ok');
      d.close();
      yangila?.();
    },
  });
  const kirit = h('input.chat-odam-qid', { maxlength: 60, value: men.nt || '', placeholder: 'Bugun nima o‘qiyapsiz? Masalan: JK 37-modda', 'aria-label': 'Yozuv' });
  const soni = h('small.kichik', (men.nt || '').length + ' / 60');
  kirit.oninput = () => (soni.textContent = kirit.value.length + ' / 60');
  const saqla = async m => {
    const r = await api('ij.note', { stok: S.stok, m });
    if (!r.ok) return xabarnoma(ERR2[r.err] || xatoMatni(r.err), 'xato');
    men.nt = r.nt || '';
    xabarnoma(m ? 'Yozuv 24 soatga qo‘yildi' : 'Yozuv o‘chirildi', 'ok');
    d.close();
    yangila?.();
  };
  const d = h(
    'dialog.qv-qr.chat-yangi',
    { 'aria-label': 'Yozuv', onclose: () => d.remove(), onclick: e => e.target === d && d.close() },
    h('div.chat-yangi__bosh', h('h2', 'Yozuv'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
    h('div.chat-yozuv', h('p.kichik', 'Doirangiz ustida 24 soat turadi. Har kim ko‘radi va javob yozishi mumkin.'), kirit, soni),
    h('div.qv-qr__amal', h('button.btn.btn--sariq', { type: 'button', onclick: () => kirit.value.trim() && saqla(kirit.value.trim()) }, 'Ulashish'), men.nt && h('button.btn.btn--oq', { type: 'button', onclick: () => saqla('') }, 'O‘chirish')),
    h('h3.chat-yangi__h3', 'Story (rasm, 24 soat)'),
    h('div.qv-qr__amal', h('button.btn.btn--oq', { type: 'button', onclick: () => storyTanla.click() }, ikon('plus', { o: 16 }), 'Rasm qo‘shish'), men.st?.length ? h('button.btn.btn--oq', { type: 'button', onclick: () => (d.close(), storyKor(men, men.st, 0, true, yangila)) }, 'Story’larim (' + men.st.length + ')') : null),
    storyTanla,
  );
  document.body.append(d);
  d.showModal();
  kirit.focus();
}

// rasm → ≤1280 px JPEG (chat rasmi va story uchun)
async function jpegQil(fayl) {
  if (!/^image\//.test(fayl.type)) return '';
  const u = URL.createObjectURL(fayl);
  try {
    const im = new Image();
    im.src = u;
    await im.decode();
    const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k);
    c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } catch {
    return '';
  } finally {
    URL.revokeObjectURL(u);
  }
}

// I9: story ko'rish — Instagram kabi: tepada chiziqchalar, 5 s dan keyin keyingisi, o'ng/chap bosish, pastda javob
function storyKor(x, L, i = 0, oziniki = false, yangila) {
  let tm = 0;
  const chiziq = h('div.story__chiziq', ...L.map(() => h('i', h('b'))));
  const rasm = h('img.story__rasm', { alt: '' });
  const izoh = h('p.story__izoh');
  const vaqt = h('small');
  const javob = !oziniki && h('input.story__javob', { maxlength: 200, placeholder: x.n.split(' ')[0] + 'ga javob…', 'aria-label': 'Story’ga javob', onfocus: () => clearTimeout(tm), onkeydown: e => e.key === 'Enter' && (e.preventDefault(), yubor()) });
  const d = h(
    'dialog.story',
    { 'aria-label': x.n + ' story', onclose: () => (clearTimeout(tm), d.remove()) },
    chiziq,
    h('div.story__bosh', avatar(x), h('b', x.n), vaqt, h('span.story__bos'), oziniki ? h('button.ibtn', { type: 'button', 'aria-label': 'O‘chirish', onclick: ochir }, ikon('yop', { o: 18 })) : h('button.story__shik', { type: 'button', onclick: shikoyat }, 'Shikoyat'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
    h('div.story__tana', { onclick: e => (e.clientX < innerWidth / 3 ? kor(i - 1) : kor(i + 1)) }, rasm, izoh),
    javob && h('div.story__past', javob, h('button.btn.btn--sariq.btn--kichik', { type: 'button', onclick: () => yubor() }, 'Yuborish'), h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => (d.close(), profilOyna(x)) }, 'Profil')),
  );
  function kor(j) {
    clearTimeout(tm);
    if (j < 0) j = 0;
    if (j >= L.length) return d.close();
    i = j;
    const s = L[i];
    rasm.src = s.u;
    izoh.textContent = s.t || '';
    izoh.hidden = !s.t;
    vaqt.textContent = soat(s.ts);
    [...chiziq.children].forEach((c, k) => (c.className = k < i ? 'tugadi' : k === i ? 'hozir' : ''));
    tm = setTimeout(() => kor(i + 1), 5000);
  }
  async function yubor() {
    const t = javob.value.trim();
    if (!t) return;
    const r = await api('y9.say', { stok: S.stok, room: 'f:' + x.id, t: '📷 Story’ga javob: ' + t });
    if (!r.ok) return xabarnoma(ERR2[r.err || r.e] || xatoMatni(r.err), 'xato');
    d.close();
    bor(yozish(x));
  }
  async function shikoyat() {
    if (!confirm('Bu story’dan shikoyat qilasizmi?')) return;
    await api('ij.story.rep', { stok: S.stok, id: x.id, u: L[i].u });
    xabarnoma('Shikoyat yuborildi', 'ok');
    d.close();
  }
  async function ochir() {
    if (!confirm('Story o‘chirilsinmi?')) return;
    await api('ij.story.del', { stok: S.stok, u: L[i].u });
    L.splice(i, 1);
    xabarnoma('O‘chirildi', 'ok');
    yangila?.();
    d.close();
  }
  document.body.append(d);
  d.showModal();
  kor(i);
}

// I3 + I4: Instagram kabi profil kartasi
async function profilOyna(x) {
  const ich = h('div.chat-profil', skelet('qator', 3));
  const d = h('dialog.qv-qr.chat-yangi', { 'aria-label': x.n, onclose: () => d.remove(), onclick: e => e.target === d && d.close() }, h('div.chat-yangi__bosh', h('h2', x.n), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))), ich);
  d.addEventListener('click', e => e.target.closest('a[href]') && d.close());
  document.body.append(d);
  d.showModal();
  const r = await api('ij.profil', { stok: S.stok, id: x.id });
  if (!r.ok) return mount(ich, h('p.kichik', xatoMatni(r.err)));
  const p = r.p;
  const foiz = p.akt.n ? Math.round((100 * p.akt.ok) / p.akt.n) : 0;
  const kuzN = h('b', son(p.kuz));
  const kuzT = h('button.btn.btn--kichik', { type: 'button', class: p.kz ? 'btn--oq' : 'btn--sariq' }, p.kz ? 'Kuzatyapsiz' : 'Kuzatish');
  kuzT.onclick = async () => {
    const on = p.kz ? 0 : 1;
    const q = await api('ij.follow', { stok: S.stok, id: p.id, on });
    if (!q.ok) return xabarnoma(xatoMatni(q.err), 'xato');
    p.kz = on;
    p.kuz = Math.max(0, p.kuz + (on ? 1 : -1));
    kuzN.textContent = son(p.kuz);
    kuzT.textContent = on ? 'Kuzatyapsiz' : 'Kuzatish';
    kuzT.className = 'btn btn--kichik ' + (on ? 'btn--oq' : 'btn--sariq');
  };
  const javob = p.nt && h('input.chat-odam-qid', { maxlength: 200, placeholder: 'Yozuvga javob…', 'aria-label': 'Yozuvga javob' });
  const javobYubor = async () => {
    const t = javob.value.trim();
    if (!t) return;
    const q = await api('y9.say', { stok: S.stok, room: 'f:' + p.id, t: '«' + p.nt + '» — ' + t });
    if (!q.ok) return xabarnoma(ERR2[q.err || q.e] || xatoMatni(q.err), 'xato');
    d.close();
    bor(yozish(p));
  };
  if (javob) javob.onkeydown = e => e.key === 'Enter' && (e.preventDefault(), javobYubor());
  mount(
    ich,
    h('div.chat-profil__bosh', h('span.chat-profil__av', p.nt && h('span.chat-note', h('span', p.nt)), avatar(p, '.chat-av--katta')), h('div', h('strong', p.n), h('span', { class: p.onl ? 'chat-odam__onl' : '' }, [holatMatn(p), p.gr && p.gr + '-guruh', p.dost && 'Do‘stingiz'].filter(Boolean).join(' · ') || 'Doyse talabasi'))),
    h('div.chat-profil__son', h('span', kuzN, h('small', 'kuzatuvchi')), h('span', h('b', son(p.kzn)), h('small', 'kuzatadi')), h('span', h('b', son(p.akt.n)), h('small', '30 kunda javob')), h('span', h('b', foiz + '%'), h('small', 'to‘g‘ri'))),
    javob && h('div.chat-odam-tepa', javob, h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: javobYubor }, 'Yuborish')),
    h('div.chat-profil__amal', h('a.btn.btn--sariq.btn--kichik', { href: yozish(p) }, ikon('chat', { o: 16 }), 'Yozish'), kuzT, h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => (d.close(), duelChaqir({ id: p.id, n: p.n })) }, ikon('oyinlar', { o: 16 }), 'Duel')),
  );
}

function odamKarta(x, izoh) {
  const matn = izoh || [holatMatn(x), x.sabab !== 'Hozir onlayn' || !x.onl ? x.sabab : ''].filter(Boolean).join(' · ') || 'Doyse talabasi';
  // Telegram kabi: butun qator bosiladi — suhbat ochiladi; o'ngda kichik Duel tugmasi
  return h(
    'a.chat-q.chat-odam',
    { href: yozish(x), role: 'listitem' },
    h('span.chat-odam__av', { role: 'button', tabindex: 0, 'aria-label': x.n + ' profili', onclick: e => (e.preventDefault(), e.stopPropagation(), profilOyna(x)) }, avatar(x)),
    h('span.chat-q__matn', h('strong', x.n), h('span', { class: x.onl ? 'chat-odam__onl' : '' }, matn)),
    h('span.chat-odam__duel', { role: 'link', tabindex: 0, title: 'Duelga chaqirish', 'aria-label': 'Duelga chaqirish', onclick: e => (e.preventDefault(), e.stopPropagation(), duelChaqir({ id: x.id, n: x.n })) }, ikon('oyinlar', { o: 20 })),
  );
}

// Z15: hamma hammaga yozadi — lekin bloklash va shikoyat bor
async function bloklash(xona) {
  if (!confirm(xona.title + ' bloklansinmi? U sizga yoza olmaydi va tavsiyada chiqmaydi.')) return;
  const r = await api('ij.block', { stok: S.stok, id: xona.room.slice(2), on: 1 });
  if (!r.ok) return xabarnoma(xatoMatni(r.err), 'xato');
  xabarnoma('Bloklandi', 'ok');
  bor('/chat', { almashtir: true });
}

// Odamlar: qidirish, QR, hozir onlayn, tavsiya (guruhdosh, fandosh, faol), do'stlar (duel bilan)
function odamlar(O) {
  const natija = h('div.chat-royxat', { role: 'list', 'aria-live': 'polite' });
  let tm = 0;
  const kirit = h('input.chat-odam-qid', {
    type: 'search',
    placeholder: 'Ism yoki guruh raqami',
    'aria-label': 'Ism yoki guruh raqami bo‘yicha odam topish',
    oninput: () => {
      clearTimeout(tm);
      const q = kirit.value.trim();
      if (q.length < 2) return mount(natija);
      tm = setTimeout(async () => {
        const r = await api('ij.find', { stok: S.stok, q });
        if (kirit.value.trim() !== q) return;
        mount(natija, ...(r.list?.length ? r.list.map(x => odamKarta(x)) : [h('p.kichik.chat-bosh', r.ok ? 'Hech kim topilmadi.' : xatoMatni(r.err))]));
      }, 300);
    },
  });
  const yashir = h('input', { type: 'checkbox', checked: !holatYashirin(), onchange: e => (localStorage.setItem('dy_holat', e.target.checked ? '1' : '0'), holatPing(location.pathname, true), xabarnoma(e.target.checked ? 'Holatingiz boshqalarga ko‘rinadi' : 'Holatingiz yashirildi', 'ok')) });
  const guruh = (nom, L, izoh) => L?.length ? h('section.chat-odam-g', h('h3', nom, h('small', String(L.length))), h('div.chat-royxat', { role: 'list' }, ...L.map(x => odamKarta(x, izoh?.(x))))) : null;
  const hech = !O.onlayn.length && !O.tavsiya.length && !O.dostlar.length;
  return h(
    'div.chat-odamlar',
    h('div.chat-odam-tepa', kirit, h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => qrOyna(O.men) }, ikon('qr', { o: 16 }), 'QR')),
    natija,
    guruh('Hozir onlayn', O.onlayn),
    guruh('Sizga tavsiya', O.tavsiya),
    guruh('Do‘stlar', O.dostlar),
    hammasi(),
    hech && bosh({ ikonka: 'odamlar', nom: 'Hali tanish yo‘q', matn: 'Guruhdoshingizni ismi bilan qidiring yoki QR kodingizni ko‘rsating.', amal: h('a.btn.btn--sariq', { href: '/duel' }, 'Duel boshlash') }),
    h('label.chat-yashir', yashir, h('span', h('b', 'Holatimni ko‘rsatish'), h('small', 'Boshqalar onlayn ekaningizni va qaysi bo‘limdaligingizni ko‘radi'))),
  );
}

// 17:18 Sultan: chat to'liq ochiq — barcha foydalanuvchilar kontakt kabi, tanish-notanish hammaga yozish mumkin
function hammasi() {
  const royxat = h('div.chat-royxat', { role: 'list' });
  const soni = h('small', '');
  const tugma = h('button.btn.btn--oq.btn--kichik.chat-kop', { type: 'button', hidden: true }, 'Ko‘proq ko‘rsatish');
  let o = 0,
    jami = 0;
  const yukla = async () => {
    tugma.disabled = true;
    const r = await api('ij.all', { stok: S.stok, o });
    tugma.disabled = false;
    if (!r.ok) return royxat.childElementCount || royxat.append(h('p.kichik.chat-bosh', xatoMatni(r.err)));
    royxat.append(...r.list.map(x => odamKarta(x)));
    jami += r.list.length;
    soni.textContent = String(jami) + (r.keyingi != null ? '+' : '');
    o = r.keyingi ?? o;
    tugma.hidden = r.keyingi == null;
  };
  tugma.onclick = yukla;
  yukla();
  return h('section.chat-odam-g', h('h3', 'Barcha foydalanuvchilar', soni), royxat, tugma);
}

// Lenta (Threads/X kabi): tanishlar va guruhdoshlar hozir nima qilyapti, bugungi natijalar
function lenta(O) {
  // 17.12 03:28 (Sultan karta): ustoz kanali bosh sahifadan shu yerga ko'chdi
  const kanal = h('div.chat-lenta__kanal');
  import('./bosh.js').then(m => m.kanalBlok && kanal.append(m.kanalBlok())).catch(() => {});
  return h('div', kanal, lentaIchi(O));
}
function lentaIchi(O) {
  if (!O.lenta?.length) return bosh({ ikonka: 'odamlar', nom: 'Lenta hozircha bo‘sh', matn: 'Guruhdoshlaringiz test ishlasa, o‘yin o‘ynasa yoki darsga kirsa — shu yerda ko‘rinadi.', amal: h('a.btn.btn--sariq', { href: '/chat?k=odamlar' }, 'Odam topish') });
  return h(
    'div.chat-lenta',
    { role: 'list' },
    ...O.lenta.map(x =>
      h(
        'article.chat-lenta__q',
        { role: 'listitem' },
        avatar(x),
        h('div.chat-lenta__m', h('p', h('b', x.n), h('span', x.m)), h('small', soat(x.ts) + (x.onl ? ' · onlayn' : ''))),
        h('span.chat-lenta__amal', h('a.btn.btn--oq.btn--kichik', { href: yozish(x) }, 'Yozish'), x.akt ? null : h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => duelChaqir({ id: x.id, n: x.n }) }, 'Duel')),
      ),
    ),
  );
}

function yangiSuhbat(O) {
  const d = h('dialog.qv-qr.chat-yangi', { 'aria-label': 'Yangi suhbat', onclose: () => d.remove(), onclick: e => e.target === d && d.close() }, h('div.chat-yangi__bosh', h('h2', 'Yangi suhbat'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))), odamlar(O));
  d.addEventListener('click', e => e.target.closest('a[href]') && d.close());
  document.body.append(d);
  d.showModal();
  d.querySelector('.chat-odam-qid')?.focus();
}

// Mening QR kodim — skaner qilgan odam to'g'ridan-to'g'ri menga yozadi
async function qrOyna(men) {
  if (!men?.id) return xabarnoma('QR hozircha tayyor emas, birozdan keyin urinib ko‘ring', 'xato');
  const url = location.origin + '/chat/' + encodeURIComponent('f:' + men.id);
  const { renderSVG } = await import('uqr');
  const rasm = h('div.qv-qr__rasm', { 'aria-label': 'QR kod' });
  rasm.innerHTML = renderSVG(url, { border: 1 });
  const d = h(
    'dialog.qv.qv-qr',
    { 'aria-label': 'Mening QR kodim', onclose: () => d.remove(), onclick: e => e.target === d && d.close() },
    h('div.qv__ich', h('h2', men.n), h('p.kichik', 'Guruhdoshingiz shu kodni skaner qilsa, sizga darhol yoza oladi.'), rasm, h('div.qv-qr__amal', h('button.btn.btn--sariq', { type: 'button', onclick: () => (navigator.share ? navigator.share({ title: 'Doyse chat', url }).catch(() => {}) : navigator.clipboard?.writeText(url).then(() => xabarnoma('Havola nusxalandi', 'ok'))) }, ikon('ulash', { o: 16 }), 'Ulashish'), h('button.btn.btn--oq', { type: 'button', onclick: () => d.close() }, 'Yopish'))),
  );
  document.body.append(d);
  d.showModal();
}

const RX = ['❤️', '😂', '😮', '🔥', '👏', '👍'];
const STK = { salom: '/rasm/stiker/salom.webp', yozadi: '/rasm/stiker/yozadi.webp', olov: '/rasm/stiker/olov.webp', zor: '/rasm/stiker/zor.webp' };
const NC = { nc_qizil: '#d92d20', nc_kok: '#1f4fb8', nc_tilla: '#b88400', nc_qor: '#2b8fd6' };
const UN = { un_tergovchi: 'Tergovchi', un_advokat: 'Advokat', un_prokuror: 'Prokuror', un_sudya: 'Sudya', un_raisi: 'Sud raisi', un_qorbobo: 'Qorbobo' };
const kunK = t => new Date(t).toDateString();
const ERR2 = { ...ERR, coins: 'Coin yetarli emas (1 coin)', own: 'Faqat o‘z xabaringizni o‘chira olasiz', item: 'Xabar topilmadi', link: 'Havola va telefon raqam yuborib bo‘lmaydi', word: 'Odobsiz so‘z — xabar yuborilmadi', bad: 'Fayl qabul qilinmadi' };

/** Natija yoki savolni umumiy chatga yuborish (J21: «Do'stdan so'rash», mashq va test ekranlaridan). */
export async function chatgaKarta(card, room = '') {
  const r = await api('y9.say', { stok: S.stok, room, card });
  xabarnoma(r.ok ? 'Umumiy chatga yuborildi' : ERR2[r.err || r.e] || 'Yuborilmadi', r.ok ? 'ok' : 'xato');
  return !!r.ok;
}

// I5 (Sultan): Instagram kabi ulashish oynasi — natija yoki savolni istalgan suhbatga (guruh, fan, odam) yuborish
export async function yuborishOyna(card) {
  const royxat = h('div.chat-royxat', { role: 'list' }, skelet('qator', 3));
  const qator = (x, room) => {
    const tg = h('button.btn.btn--sariq.btn--kichik', { type: 'button' }, 'Yuborish');
    tg.onclick = async () => {
      tg.disabled = true;
      const r = await api('y9.say', { stok: S.stok, room, card });
      if (!r.ok) return ((tg.disabled = false), xabarnoma(ERR2[r.err || r.e] || xatoMatni(r.err), 'xato'));
      tg.textContent = 'Yuborildi ✓';
      tg.className = 'btn btn--oq btn--kichik';
    };
    return h('div.chat-q.chat-ulash', { role: 'listitem' }, x.room === '' ? h('span.chat-av.chat-av--u', ikon('odamlar', { o: 20 })) : avatar({ n: x.title || x.n, onl: x.onl }), h('span.chat-q__matn', h('strong', x.title || x.n), h('span', x.sabab || (room.startsWith('f:') ? 'Shaxsiy' : 'Guruh chati'))), tg);
  };
  let tm = 0;
  const kirit = h('input.chat-odam-qid', {
    type: 'search',
    placeholder: 'Ism yoki guruh raqami',
    'aria-label': 'Kimga yuborish',
    oninput: () => {
      clearTimeout(tm);
      const q = kirit.value.trim();
      if (q.length < 2) return mount(royxat, ...asos);
      tm = setTimeout(async () => {
        const r = await api('ij.find', { stok: S.stok, q });
        if (kirit.value.trim() === q) mount(royxat, ...(r.list?.length ? r.list.map(x => qator(x, 'f:' + x.id)) : [h('p.kichik.chat-bosh', 'Hech kim topilmadi.')]));
      }, 300);
    },
  });
  const d = h('dialog.qv-qr.chat-yangi', { 'aria-label': 'Chatga yuborish', onclose: () => d.remove(), onclick: e => e.target === d && d.close() }, h('div.chat-yangi__bosh', h('h2', 'Yuborish'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))), card.k === 'res' ? h('p.xab-karta.xab-karta--res', h('small', 'NATIJA'), h('b', card.t), h('em', card.ok + ' / ' + card.n)) : h('p.kichik', card.t), kirit, royxat);
  document.body.append(d);
  d.showModal();
  const r = await api('y9.rooms', { stok: S.stok, seen: korilganlar() });
  const asos = r.ok ? r.rooms.map(x => qator(x, x.room)) : [h('p.kichik', xatoMatni(r.err))];
  mount(royxat, ...asos);
}

function suhbat(xona) {
  const dm = xona.room.startsWith('f:');
  let L = [],
    tanl = '',
    javobga = null,
    pinBor = null,
    narx = 0,
    staff = 0,
    korildiT = 0,
    ws = null,
    oxirgi = '';
  const ro = h('div.chat-xab', { 'aria-live': 'polite' }, skelet('qator', 4));
  const holat = h('p.chat-holat', { role: 'status' });
  const dmHolat = dm ? (xona.onl ? xona.d || 'onlayn' : xona.seen ? 'oxirgi marta ' + soat(xona.seen) : '') : '';
  const onlayn = h('small.chat-onlayn', { class: xona.onl ? 'chat-onlayn--ha' : '' }, dmHolat);
  const yozmoqda = h('p.chat-yozmoqda', { hidden: true }, 'yozmoqda…');
  const pinJoy = h('div.chat-pin', { hidden: true });
  const javobJoy = h('div.chat-javob', { hidden: true });
  const qosh = h('div.chat-qosh', { hidden: true });
  const xato = r => (holat.textContent = ERR2[r.err || r.e] || xatoMatni(r.err || r.e));
  const matn = h('textarea.chat-kirit', {
    rows: 1,
    maxlength: 300,
    placeholder: 'Xabar yozing',
    'aria-label': 'Xabar',
    onkeydown: e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        yubor();
      }
    },
    oninput: () => {
      if (ws?.readyState === 1 && Date.now() - (ws.t || 0) > 2500) (ws.t = Date.now()), ws.send('typing');
      matn.style.height = 'auto';
      matn.style.height = Math.min(140, matn.scrollHeight) + 'px';
    },
  });

  const ism = m => {
    const lk = m.lk || {};
    return h('b.xab__kim', { style: NC[lk.nc] ? { color: NC[lk.nc] } : null }, m.n, m.adm ? h('small.xab__admin', 'Admin') : null, UN[lk.un] && h('small.xab__unvon', UN[lk.un]));
  };
  const tana = m => {
    if (m.coin) return h('span.xab-karta.xab-karta--coin', h('small', 'COIN SOVG‘A'), h('b', '🪙 ' + m.coin + ' coin'), h('em', m.me ? 'Siz yubordingiz' : 'Hisobingizga tushdi'));
    if (m.card?.k === 'res') return h('span.xab-karta.xab-karta--res', h('small', 'NATIJA'), h('b', m.card.t), h('em', `${m.card.ok} / ${m.card.n}`));
    if (m.card?.k === 'q') return h('span.xab-karta', h('small', 'YORDAM KERAK'), h('b', m.card.t), ...(m.card.o || []).map((x, i) => h('i', 'ABCDEF'[i] + ') ' + x)));
    if (/^\/api\/voice\/[a-z0-9]{20}\.(webm|mp4|ogg)$/.test(m.aud || '')) return ovozPleyer(m.aud, m.id);
    if (/^D[A-Za-z0-9]{4,15}$/.test(m.duel || ''))
      return h('span.xab-duel', h('img', { src: '/rasm/stiker/duel.webp', alt: '', width: 40, height: 40 }), h('span', h('b', 'Duel chaqiruvi'), h('small', '10 savol · kim ko‘p topadi')), !m.me && h('a.btn.btn--sariq.btn--kichik', { href: '/duel/' + m.duel, onclick: e => e.stopPropagation() }, 'Qabul qilish'));
    if (m.stk && STK[m.stk]) return h('img.xab__stiker', { src: STK[m.stk], alt: 'Stiker', width: 120, height: 120 });
    if (/^\/api\/story\/[a-z0-9]{20}\.jpg$/.test(m.img || '')) return h('a', { href: m.img, target: '_blank', rel: 'noopener', onclick: e => e.stopPropagation() }, h('img.xab__rasm', { src: m.img, alt: 'Rasm' }));
    return h('span.xab__matn', m.t);
  };
  const amallar = m =>
    h(
      'div.xab-amal',
      { onclick: e => e.stopPropagation() },
      h('button.xab-amal__soz', { type: 'button', onclick: () => ((javobga = m), (tanl = ''), javobChiz(), chiz(L), matn.focus()) }, 'Javob'),
      h('button.xab-amal__soz', { type: 'button', onclick: () => ish('y9.pin', { id: m.id }) }, 'Qadash' + (narx ? ' · 1 coin' : '')),
      m.me || staff ? h('button.xab-amal__soz', { type: 'button', onclick: () => confirm('Xabar o‘chirilsinmi?' + (narx && m.me ? ' (1 coin)' : '')) && ish('y9.del', { id: m.id }) }, 'O‘chirish') : null,
      !m.me && h('button.xab-amal__soz', { type: 'button', onclick: () => ((matn.value = '@' + String(m.n).split(' ')[0] + ' ' + matn.value), (tanl = ''), chiz(L), matn.focus()) }, '@'),
      !m.me && h('button.xab-amal__soz', { type: 'button', onclick: () => ish('y9.report', { id: m.id }).then(() => xabarnoma('Shikoyat yuborildi', 'ok')) }, 'Shikoyat'),
    );
  // I10: bosib turganda xabar ustida Instagram kabi emoji qatori
  const emojiQator = m => h('div.xab-emoji', { onclick: e => e.stopPropagation() }, ...RX.map(e => h('button', { type: 'button', 'aria-label': 'Reaksiya ' + e, class: m.rx?.some(([x, , men]) => x === e && men) ? 'men' : '', onclick: () => ish('y9.react', { id: m.id, e }) }, e)));
  // I2: ikki marta bosish — ❤️ (yana ikki marta — olib tashlash); bir marta — amallar
  let bosTm = 0,
    bosId = '';
  const bosish = (m, el) => {
    if (Date.now() - bosildi < 600) return;
    if (bosTm && bosId === m.id) {
      clearTimeout(bosTm);
      bosTm = 0;
      // ro'yxat qayta chizilsa ham ko'rinsin — sahifa ustida, xabar joyida
      const q = el.getBoundingClientRect(),
        y = h('span.xab-yurak', { 'aria-hidden': 'true', style: { position: 'fixed', left: q.left + 'px', top: q.top + 'px', width: q.width + 'px', height: q.height + 'px', zIndex: 50 } }, '❤️');
      document.body.append(y);
      setTimeout(() => y.remove(), 800);
      navigator.vibrate?.(10);
      return ish('y9.react', { id: m.id, e: '❤️' });
    }
    clearTimeout(bosTm);
    bosId = m.id;
    bosTm = setTimeout(() => {
      bosTm = 0;
      tanl = tanl === m.id ? '' : m.id;
      chiz(L);
    }, 260);
  };
  // Y8 (Sultan): Telegram kabi — chapga surish = javob, bosib turish = reaksiya va amallar
  let bosildi = 0;
  const ishora = m => {
    let x0 = 0,
      y0 = 0,
      dx = 0,
      tm = 0,
      el = null;
    const tozala = () => {
      clearTimeout(tm);
      if (el) (el.style.transform = ''), (el.style.transition = 'transform 160ms');
    };
    return {
      ontouchstart: e => {
        const t = e.touches[0];
        x0 = t.clientX;
        y0 = t.clientY;
        dx = 0;
        el = e.currentTarget;
        el.style.transition = '';
        tm = setTimeout(() => {
          bosildi = Date.now();
          navigator.vibrate?.(15);
          tanl = m.id;
          chiz(L);
        }, 450);
      },
      ontouchmove: e => {
        const t = e.touches[0];
        dx = t.clientX - x0;
        if (Math.abs(dx) > 8 || Math.abs(t.clientY - y0) > 8) clearTimeout(tm);
        if (dx < 0 && Math.abs(dx) > Math.abs(t.clientY - y0)) el.style.transform = `translateX(${Math.max(dx, -80)}px)`;
      },
      ontouchend: () => {
        tozala();
        if (dx < -60) {
          bosildi = Date.now();
          navigator.vibrate?.(10);
          javobga = m;
          tanl = '';
          javobChiz();
          chiz(L);
          matn.focus();
        }
      },
      ontouchcancel: tozala,
      oncontextmenu: e => e.preventDefault(),
    };
  };
  const pufak = (m, i) => {
    const kun = !i || kunK(L[i - 1].ts) !== kunK(m.ts);
    const sana = kun && h('div.chat-kun', kunK(m.ts) === kunK(Date.now()) ? 'Bugun' : new Date(m.ts).toLocaleDateString('uz', { day: 'numeric', month: 'long' }));
    if (m.sys) return [sana, h('div.xab-tizim', m.t)];
    return [
      sana,
      h(
        'div.xab-q',
        { class: m.me ? 'xab-q--men' : '' },
        !m.me && h('span.chat-av.chat-av--kichik', { dataset: { fr: m.lk?.fr || '' } }, harflar(m.n)),
        h(
          'div.xab-ust',
          tanl === m.id && emojiQator(m),
          h(
            'div.xab',
            { class: [m.me && 'xab--men', (m.stk || m.img) && 'xab--media', tanl === m.id && 'xab--tanl'].filter(Boolean).join(' '), role: 'button', tabindex: 0, 'aria-label': 'Xabar amallari', ...ishora(m), onclick: e => bosish(m, e.currentTarget), onkeydown: e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), e.currentTarget.click()) },
            !m.me && ism(m),
            m.q && h('span.xab__iqtibos', h('b', m.q.n), ' ', m.q.t),
            tana(m),
            h('small.xab__vaqt', soat(m.ts), m.me ? h('span.xab__ptichka', { class: m.o ? 'oqildi' : '', title: m.o ? (dm ? 'O‘qildi' : m.o + ' kishi o‘qidi') : 'Yuborildi' }, m.o ? '✓✓' + (dm || m.o < 2 ? '' : ' ' + m.o) : '✓') : null),
          ),
          m.rx && h('div.xab-rx', ...m.rx.map(([e, n, men]) => h('button', { type: 'button', class: men ? 'men' : '', onclick: () => ish('y9.react', { id: m.id, e }) }, e + ' ' + n))),
          tanl === m.id && amallar(m),
        ),
      ),
    ];
  };
  function chiz(L_, pastga) {
    L = L_;
    const pastda = ro.scrollHeight - ro.scrollTop - ro.clientHeight < 80;
    const top = ro.scrollTop;
    const oxir = L.at(-1);
    mount(ro, ...(L.length ? L.flatMap(pufak) : [h('div.chat-bosh', h('p', 'Birinchi bo‘lib yozing 👋'), h('button.btn.btn--sariq.btn--kichik', { type: 'button', onclick: () => ((matn.value = 'Salom! 👋'), matn.focus()) }, 'Salom yozish'))]), dm && oxir?.me && korildiT >= oxir.ts ? h('small.chat-korildi', 'Ko‘rildi ' + soat(korildiT)) : null);
    ro.scrollTop = pastga || pastda ? ro.scrollHeight : top;
  }
  const javobChiz = () => {
    javobJoy.hidden = !javobga;
    mount(javobJoy, javobga && h('span', h('b', 'Javob: ' + javobga.n), ' ', String(javobga.t || 'media').slice(0, 80)), javobga && h('button.ibtn', { type: 'button', 'aria-label': 'Javobni bekor qilish', onclick: () => ((javobga = null), javobChiz()) }, ikon('yop', { o: 16 })));
  };
  const qabul = (r, pastga) => {
    narx = r.modCost || 0;
    staff = r.staff || 0;
    pinBor = r.pin || null;
    pinJoy.hidden = !pinBor;
    mount(pinJoy, pinBor && h('span', ikon('qulf', { o: 14 }), h('b', pinBor.n), ' ', pinBor.t), pinBor && h('button.ibtn', { type: 'button', 'aria-label': 'Pinni olib tashlash', onclick: () => ish('y9.pin', { id: '' }) }, ikon('yop', { o: 16 })));
    korildiT = r.seen || 0;
    const kalit = (r.list || []).map(m => m.id + (m.rx || []).join()).join() + korildiT;
    if (kalit !== oxirgi || pastga) {
      oxirgi = kalit;
      chiz(r.list || [], pastga);
    }
    korildi(xona.room);
    wsOch(r.ws);
  };
  async function ish(a, o) {
    tanl = '';
    const r = await api(a, { stok: S.stok, room: xona.room, ...o });
    if (!r.ok) return (xato(r), chiz(L), r);
    holat.textContent = '';
    qabul(r, a === 'y9.say');
    if (narx && (a === 'y9.pin' || a === 'y9.del')) coinYangila(S.tanga - 1);
    return r;
  }
  const ol = async pastga => {
    const r = await api('y9.chat', { stok: S.stok, room: xona.room });
    if (r.ok) qabul(r, pastga);
    else if (pastga) mount(ro, bosh({ ikonka: 'chat', nom: 'Suhbat ochilmadi', matn: ERR2[r.err || r.e] || xatoMatni(r.err) }));
  };
  function wsOch(t) {
    if (!t || ws || typeof WebSocket !== 'function') return;
    try {
      const w = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/chatws?t=' + encodeURIComponent(t));
      ws = w;
      let yt;
      w.onmessage = e => {
        if (!bolim.isConnected) return w.close();
        if (/^on:\d+$/.test(e.data)) {
          const n = +e.data.slice(3);
          if (dm) onlayn.textContent = n > 1 ? 'onlayn · shu suhbatda' : dmHolat;
          else onlayn.textContent = n > 1 ? n + ' kishi shu yerda' : '';
        } else if (e.data === 'new') ol(false);
        else if (e.data === 'typing') {
          yozmoqda.hidden = false;
          clearTimeout(yt);
          yt = setTimeout(() => (yozmoqda.hidden = true), 3000);
        }
      };
      w.onclose = () => ws === w && (ws = null);
    } catch {}
  }
  let band = false;
  async function yubor() {
    const t = matn.value.trim();
    if (!t || band) return;
    band = true;
    holat.textContent = '';
    matn.value = '';
    matn.style.height = '';
    ro.querySelector('.chat-bosh')?.remove();
    const vaqtli = h('div.xab-q.xab-q--men', h('div.xab-ust', h('div.xab.xab--men.xab--ketmoqda', h('span.xab__matn', t), h('small.xab__vaqt', 'yuborilmoqda…'))));
    ro.append(vaqtli);
    ro.scrollTop = ro.scrollHeight;
    const r = await api('y9.say', { stok: S.stok, room: xona.room, t, ...(javobga ? { rp: javobga.id } : {}) });
    band = false;
    if (r.ok) {
      javobga = null;
      javobChiz();
      qabul(r, true);
    } else {
      vaqtli.remove();
      if (!matn.value) matn.value = t;
      xato(r);
    }
  }
  // «+» menyusi: stiker, rasm va ovoz (faqat shaxsiy chat), duel chaqiruvi, coin yuborish (shaxsiy chat)
  const rasmTanla = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => rasmYubor(rasmTanla) });
  async function rasmYubor(f) {
    const fayl = f.files?.[0];
    f.value = '';
    if (!fayl) return;
    const img = await jpegQil(fayl);
    if (!img) return (holat.textContent = 'Rasmni ochib bo‘lmadi');
    holat.textContent = 'Rasm yuborilmoqda…';
    await ish('y9.say', { img });
  }
  let yozuv = null;
  async function ovoz(btn) {
    if (yozuv) return yozuv.stop();
    let st;
    try {
      st = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return (holat.textContent = 'Mikrofonga ruxsat berilmadi');
    }
    const qism = [];
    const r = new MediaRecorder(st, { audioBitsPerSecond: 24000 });
    const tug = setTimeout(() => r.state !== 'inactive' && r.stop(), 30000);
    r.ondataavailable = e => qism.push(e.data);
    r.onstop = () => {
      clearTimeout(tug);
      yozuv = null;
      st.getTracks().forEach(x => x.stop());
      btn.classList.remove('yozmoqda');
      holat.textContent = '';
      const fr = new FileReader();
      fr.onload = () => ish('y9.say', { aud: String(fr.result).replace(/^data:[^,]*,/, '') });
      fr.readAsDataURL(new Blob(qism, { type: r.mimeType }));
    };
    yozuv = r;
    r.start();
    btn.classList.add('yozmoqda');
    holat.textContent = 'Yozilmoqda… tugatish uchun yana bosing (30 s gacha)';
  }
  const coinForma = () => {
    const inp = h('input.kiritma.kiritma--kichik', { type: 'number', min: 10, max: 100, value: 20, 'aria-label': 'Coin soni' });
    return h(
      'form.chat-coin',
      {
        onsubmit: async e => {
          e.preventDefault();
          const r = await api('y9.gift', { stok: S.stok, fid: xona.room, n: Number(inp.value) });
          if (r.err) return (holat.textContent = { sum: '10–100 coin', coins: 'Coin yetarli emas', daymax: 'Bugungi chegara tugadi', tomax: 'Do‘stingiz bugun ko‘p oldi' }[r.err] || 'Yuborilmadi');
          coinYangila(r.coin, { qayerdan: e.target });
          qosh.hidden = true;
          await ol(true); // Q38: karta va bot xabarini server o'zi qo'shadi
        },
      },
      h('span', 'Coin yuborish'),
      inp,
      h('button.btn.btn--sariq.btn--kichik', { type: 'submit' }, 'Yuborish'),
      h('small.kichik', '10% komissiya'),
    );
  };
  mount(
    qosh,
    h('div.chat-stikerlar', ...Object.entries(STK).map(([k, src]) => h('button', { type: 'button', 'aria-label': 'Stiker', onclick: () => ((qosh.hidden = true), ish('y9.say', { stk: k })) }, h('img', { src, alt: '', width: 56, height: 56 })))),
    h(
      'div.chat-qosh__tug',
      h('button.chip', { type: 'button', onclick: () => rasmTanla.click() }, ikon('maqola', { o: 16 }), 'Rasm'),
      typeof MediaRecorder === 'function' && h('button.chip', { type: 'button', onclick: e => ovoz(e.currentTarget) }, ikon('olov', { o: 16 }), 'Ovozli xabar'),
      h(
        'button.chip',
        {
          type: 'button',
          onclick: async () => {
            qosh.hidden = true;
            const d = await api('duel.new', { stok: S.stok });
            if (!d.id) return (holat.textContent = d.err === 'premium' ? 'Duel yaratish — Premium’da' : 'Chaqiruv yaratilmadi');
            await ish('y9.say', { duel: d.id });
          },
        },
        ikon('oyinlar', { o: 16 }),
        'Duelga chaqirish',
      ),
      dm && h('button.chip', { type: 'button', onclick: () => qosh.querySelector('.chat-coin') || qosh.append(coinForma()) }, ikon('tanga', { o: 16 }), 'Coin yuborish'),
    ),
    rasmTanla,
  );
  const bolim = h(
    'section.chat-ong',
    { 'aria-label': xona.title },
    h(
      'header.chat-ong__bosh',
      h('a.ibtn.chat-orqa', { href: '/chat', 'aria-label': 'Suhbatlar ro‘yxati' }, ikon('chap')),
      h('span.chat-av', { class: xona.room === '' ? 'chat-av--u' : dm ? 'chat-av--d chat-av--bos' : 'chat-av--g', ...(dm ? { role: 'button', tabindex: 0, 'aria-label': 'Profil', onclick: () => profilOyna({ id: xona.room.slice(2), n: xona.title }) } : {}) }, xona.room === '' ? ikon('odamlar', { o: 20 }) : harflar(xona.title)),
      h('div.chat-ong__nom', h('strong', xona.title), onlayn),
      dm && h('button.ibtn', { type: 'button', 'aria-label': 'Duelga chaqirish', title: 'Duelga chaqirish', onclick: () => duelChaqir({ id: xona.room.slice(2), n: xona.title }) }, ikon('oyinlar')),
      dm && h('button.ibtn', { type: 'button', 'aria-label': 'Bloklash', title: 'Bloklash', onclick: () => bloklash(xona) }, ikon('qulf')),
      dm && h('button.ibtn', { type: 'button', 'aria-label': 'Coin yuborish', title: 'Coin yuborish', onclick: () => ((qosh.hidden = false), qosh.querySelector('.chat-coin') || qosh.append(coinForma())) }, ikon('tanga')),
    ),
    pinJoy,
    ro,
    yozmoqda,
    holat,
    javobJoy,
    qosh,
    h(
      'form.chat-yoz',
      { onsubmit: e => (e.preventDefault(), yubor()) },
      h('button.chat-plus', { type: 'button', 'aria-label': 'Stiker, rasm, ovoz, duel', 'aria-expanded': 'false', onclick: e => ((qosh.hidden = !qosh.hidden), e.currentTarget.setAttribute('aria-expanded', String(!qosh.hidden))) }, ikon('plus', { o: 20 })),
      matn,
      h('button.chat-yubor', { type: 'submit', 'aria-label': 'Yuborish' }, ikon('yuborish', { o: 20 })),
    ),
  );
  ol(true).then(() => chatSoni());
  // WebSocket ochiq bo'lsa 30 s da bir, bo'lmasa 5 s da bir yangilanadi; sahifadan chiqilganda to'xtaydi
  let n = 0;
  const t = setInterval(() => {
    if (!bolim.isConnected) return clearInterval(t), ws?.close();
    n++;
    if (document.visibilityState === 'visible' && (!(ws?.readyState === 1) || n % 6 === 0)) ol(false);
  }, 5000);
  return bolim;
}

/* ---------- P18 (12.12): ovozli xabar — Telegram kabi to'lqin + haqiqiy davomiylik ---------- */
const mmss = t => (isFinite(t) && t > 0 ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '0:00');
function ovozPleyer(src, id = '') {
  const a = new Audio();
  a.preload = 'metadata';
  a.src = src;
  // to'lqin — xabar id sidan barqaror balandliklar (har safar bir xil)
  let x = [...String(id || src)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const bar = Array.from({ length: 28 }, () => ((x = (x * 1103515245 + 12345) >>> 0), 25 + (x % 75)));
  const tolqin = h('span.ovoz__tolqin', ...bar.map(v => h('i', { style: 'height:' + v + '%' })));
  const vaqt = h('small.ovoz__vaqt', '0:00');
  const tugma = h('button.ovoz__tug', { type: 'button', 'aria-label': 'Ovozli xabarni tinglash' }, ikon('strelka', { o: 18 }));
  const davom = () => {
    // webm da duration ba'zan Infinity — oxiriga surib aniqlanadi
    if (a.duration === Infinity) {
      a.currentTime = 1e7;
      a.addEventListener('timeupdate', function f() { a.removeEventListener('timeupdate', f); a.currentTime = 0; vaqt.textContent = mmss(a.duration); }, { once: true });
    } else vaqt.textContent = mmss(a.duration);
  };
  a.addEventListener('loadedmetadata', davom);
  a.addEventListener('timeupdate', () => {
    const p = a.duration && isFinite(a.duration) ? a.currentTime / a.duration : 0;
    const n = Math.round(p * bar.length);
    tolqin.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < n));
    if (!a.paused) vaqt.textContent = mmss(a.currentTime);
  });
  a.addEventListener('ended', () => ((el.dataset.holat = ''), (vaqt.textContent = mmss(a.duration))));
  a.addEventListener('pause', () => (el.dataset.holat = ''));
  a.addEventListener('play', () => (el.dataset.holat = 'ijro'));
  tugma.onclick = e => {
    e.stopPropagation();
    document.querySelectorAll('.ovoz[data-holat=ijro]').forEach(o => o !== el && o.querySelector('button')?.click());
    a.paused ? a.play() : a.pause();
  };
  tolqin.onclick = e => {
    e.stopPropagation();
    const r = tolqin.getBoundingClientRect();
    if (a.duration && isFinite(a.duration)) a.currentTime = ((e.clientX - r.left) / r.width) * a.duration;
  };
  const el = h('span.ovoz', tugma, tolqin, vaqt);
  return el;
}

/* ---------- P27 / P33 / P96 (12.12): AI ustoz, Murojaat va Bildirishnomalar — chat ichida ---------- */
async function maxsusXona(x) {
  const mur = await import('../ui/murojaat.js');
  let ichi;
  if (x.room === 'ai') ichi = mur.aiQism(() => bor('/chat/yordam'));
  else if (x.room === 'yordam') ichi = mur.odamQism();
  else ichi = await (await import('./shaxsiy.js')).QURUVCHI.bildirishnomalar();
  korildi(x.room);
  return h(
    'section.chat-ong.chat-maxsus',
    h(
      'header.chat-ong__bosh',
      h('a.ibtn.chat-orqaga', { href: '/chat', 'aria-label': 'Chatlar' }, ikon('chap')),
      h('span.chat-av.' + x.cls, ikon(x.ik, { o: 20 })),
      h('div.chat-ong__nom', h('strong', x.title), h('small', x.izoh)),
    ),
    h('div.chat-maxsus__ichi', ichi),
  );
}
