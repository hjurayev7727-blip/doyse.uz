// Chat (C1, 11.12.2026 — «asosiy funksiya, Telegram darajasida, saytda ham, mini appda ham»).
// Manba: mavjud API — y9.rooms (suhbatlar: Umumiy chat, guruh, jamoa, do'stlar), y9.chat (xabarlar), y9.say (yuborish). Kirish: stok.
// Kompyuterda ikki ustun (ro'yxat | suhbat — Telegram Desktop kabi, J4), telefonda alohida: /chat — ro'yxat, /chat/<xona> — suhbat.
// 12.12 (J3, J16, J17): eski mini app funksiyalari to'liq — reaksiya, javob, pin, o'chirish, shikoyat, @eslatma, stiker, rasm va ovoz
// (shaxsiy chatda), duel chaqiruvi «Qabul qilish» bilan, natija/savol kartasi, «yozmoqda…» va onlayn soni (WebSocket /api/chatws), coin yuborish.
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { kirishKerak, bosh, skelet } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { harflar, korildi, korilganlar, chatSoni, coinYangila } from '../ui/qobiq.js';
import { xabarnoma } from '../ui/komponent.js';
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

export default async function chat({ p = {}, query }) {
  const dostlarTab = query?.get('k') === 'dostlar';
  if (!kirganmi())
    return {
      title: 'Chat',
      node: h('div.sahifa', h('h1.h1.chat-sar', 'Chat'), h('p.kichik', 'Umumiy chat, guruh, jamoa va do‘stlar bilan yozishmalar.'), kirishKerak('Chatdan foydalanish')),
    };
  const tanlangan = p.room != null ? XONA(p.room) : null;
  const r = await api('y9.rooms', { stok: S.stok, seen: korilganlar() });
  if (!r.ok) return { title: 'Chat', node: h('div.sahifa', h('h1.h1.chat-sar', 'Chat'), bosh({ ikonka: 'chat', nom: 'Chat yuklanmadi', matn: xatoMatni(r.err) })) };
  const R = r.rooms || [];

  let soz = '';
  const royxat = h('div.chat-royxat', { role: 'list' });
  const chizR = () => {
    const L = R.filter(x => !soz || String(x.title).toLowerCase().includes(soz));
    mount(
      royxat,
      ...(L.length
        ? L.map(x =>
            h(
              'a.chat-q',
              { href: '/chat/' + KOD(x.room), role: 'listitem', class: x.room === tanlangan ? 'faol' : '', 'aria-current': x.room === tanlangan ? 'page' : null },
              h('span.chat-av', { class: x.room === '' ? 'chat-av--u' : x.room.startsWith('f:') ? 'chat-av--d' : 'chat-av--g' }, x.room === '' ? ikon('odamlar', { o: 22 }) : harflar(x.title)),
              h('span.chat-q__matn', h('strong', x.title), h('span', x.last ? x.last.n + ': ' + x.last.t : 'Hali xabar yo‘q')),
              h('span.chat-q__meta', h('small', x.last ? soat(x.last.ts) : ''), x.unread > 0 && h('em', x.unread > 99 ? '99+' : String(x.unread))),
            ),
          )
        : [h('p.kichik.chat-bosh', 'Suhbat topilmadi.')]),
    );
  };
  chizR();

  // 12.12 (Sultan): 2 tab — Chatlar · Do'stlar. Do'stlar shu yerda (Profildan olib tashlandi): m6.fr — juft seriya sherigi
  // va oxirgi duel sheriklari; har birida «Yozish» (shaxsiy chat) va «Duel».
  const dostlar = h('div.chat-royxat', { role: 'list' });
  if (dostlarTab) dostlarChiz(dostlar);
  const chap = h(
    'aside.chat-chap',
    h('div.chat-chap__bosh', h('h1', 'Chat'), h('a.ibtn.ibtn--shisha', { href: '/chat?k=dostlar', 'aria-label': 'Do‘stlar' }, ikon('odamlar'))),
    h(
      'nav.ichki-tab.chat-tab',
      { 'aria-label': 'Chat bo‘limlari' },
      h('a', { href: '/chat', class: dostlarTab ? '' : 'faol', 'aria-current': dostlarTab ? null : 'page' }, 'Chatlar'),
      h('a', { href: '/chat?k=dostlar', class: dostlarTab ? 'faol' : '', 'aria-current': dostlarTab ? 'page' : null }, 'Do‘stlar'),
    ),
    ...(dostlarTab
      ? [dostlar]
      : [h('label.chat-qid', ikon('qidiruv', { o: 18 }), h('input', { type: 'search', placeholder: 'Qidiring', 'aria-label': 'Suhbatlarni qidirish', oninput: e => ((soz = e.target.value.trim().toLowerCase()), chizR()) })), royxat]),
  );

  const xona = tanlangan != null ? R.find(x => x.room === tanlangan) || { room: tanlangan, title: 'Suhbat' } : null;
  const ong = xona ? suhbat(xona) : h('section.chat-ong.chat-ong--bosh', h('span.chat-ong__belgi', ikon('chat', { o: 40 })), h('p', 'Suhbatni tanlang'));

  return {
    title: xona ? xona.title + ' — Chat' : 'Chat',
    desc: 'Doyse chat: umumiy, guruh, jamoa va do‘stlar bilan yozishma.',
    node: h('div.chat', { class: xona ? 'chat--ochiq' : '' }, chap, ong),
  };
}

async function dostlarChiz(joy) {
  mount(joy, skelet('qator', 3));
  const r = await api('m6.fr', { stok: S.stok });
  if (!r.ok) return mount(joy, bosh({ ikonka: 'odamlar', nom: 'Do‘stlar yuklanmadi', matn: xatoMatni(r.err) }));
  const L = r.list || [];
  if (!L.length)
    return mount(
      joy,
      bosh({ ikonka: 'odamlar', nom: 'Hali do‘st yo‘q', matn: 'Kim bilan duel o‘ynasangiz yoki juft seriya boshlasangiz, u shu yerda chiqadi va unga shaxsiy yoza olasiz.', amal: h('a.btn.btn--sariq', { href: '/duel' }, 'Duel boshlash') }),
    );
  mount(
    joy,
    ...L.map(d =>
      h(
        'div.chat-q.chat-dost',
        { role: 'listitem' },
        h('span.chat-av.chat-av--d', d.ini || harflar(d.name)),
        h('span.chat-q__matn', h('strong', d.name, d.pair ? h('span.belgi', 'juft') : null), h('span', [d.streak ? d.streak + ' kunlik seriya' : null, d.today ? 'bugun faol' : null].filter(Boolean).join(' · ') || 'Duel sherigi')),
        h('span.chat-dost__amal', h('a.btn.btn--sariq.btn--kichik', { href: '/chat/' + encodeURIComponent('f:' + d.id) }, 'Yozish'), h('a.btn.btn--oq.btn--kichik', { href: '/duel' }, 'Duel')),
      ),
    ),
  );
}

const RX = ['👏', '🔥', '❤️', '😂', '👍'];
const STK = { salom: '/rasm/stiker/salom.webp', yozadi: '/rasm/stiker/yozadi.webp', olov: '/rasm/stiker/olov.webp', zor: '/rasm/stiker/zor.webp' };
const NC = { nc_qizil: '#d92d20', nc_kok: '#1f4fb8', nc_tilla: '#b88400' };
const UN = { un_tergovchi: 'Tergovchi', un_advokat: 'Advokat', un_prokuror: 'Prokuror', un_sudya: 'Sudya', un_raisi: 'Sud raisi' };
const kunK = t => new Date(t).toDateString();
const ERR2 = { ...ERR, coins: 'Coin yetarli emas (1 coin)', own: 'Faqat o‘z xabaringizni o‘chira olasiz', item: 'Xabar topilmadi', link: 'Havola va telefon raqam yuborib bo‘lmaydi', word: 'Odobsiz so‘z — xabar yuborilmadi', bad: 'Fayl qabul qilinmadi' };

/** Natija yoki savolni umumiy chatga yuborish (J21: «Do'stdan so'rash», mashq va test ekranlaridan). */
export async function chatgaKarta(card, room = '') {
  const r = await api('y9.say', { stok: S.stok, room, card });
  xabarnoma(r.ok ? 'Umumiy chatga yuborildi' : ERR2[r.err || r.e] || 'Yuborilmadi', r.ok ? 'ok' : 'xato');
  return !!r.ok;
}

function suhbat(xona) {
  const dm = xona.room.startsWith('f:');
  let L = [],
    tanl = '',
    javobga = null,
    pinBor = null,
    narx = 0,
    staff = 0,
    ws = null,
    oxirgi = '';
  const ro = h('div.chat-xab', { 'aria-live': 'polite' }, skelet('qator', 4));
  const holat = h('p.chat-holat', { role: 'status' });
  const onlayn = h('small.chat-onlayn');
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
    return h('b.xab__kim', { style: NC[lk.nc] ? { color: NC[lk.nc] } : null }, m.n, UN[lk.un] && h('small.xab__unvon', UN[lk.un]));
  };
  const tana = m => {
    if (m.card?.k === 'res') return h('span.xab-karta.xab-karta--res', h('small', 'NATIJA'), h('b', m.card.t), h('em', `${m.card.ok} / ${m.card.n}`));
    if (m.card?.k === 'q') return h('span.xab-karta', h('small', 'YORDAM KERAK'), h('b', m.card.t), ...(m.card.o || []).map((x, i) => h('i', 'ABCDEF'[i] + ') ' + x)));
    if (/^\/api\/voice\/[a-z0-9]{20}\.(webm|mp4|ogg)$/.test(m.aud || '')) return h('audio.xab__ovoz', { controls: true, preload: 'none', src: m.aud });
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
      ...RX.map(e => h('button', { type: 'button', 'aria-label': 'Reaksiya ' + e, onclick: () => ish('y9.react', { id: m.id, e }) }, e)),
      h('button.xab-amal__soz', { type: 'button', onclick: () => ((javobga = m), (tanl = ''), javobChiz(), chiz(L), matn.focus()) }, 'Javob'),
      h('button.xab-amal__soz', { type: 'button', onclick: () => ish('y9.pin', { id: m.id }) }, 'Qadash' + (narx ? ' · 1 coin' : '')),
      (m.me || staff) && h('button.xab-amal__soz', { type: 'button', onclick: () => confirm('Xabar o‘chirilsinmi?' + (narx && m.me ? ' (1 coin)' : '')) && ish('y9.del', { id: m.id }) }, 'O‘chirish'),
      !m.me && h('button.xab-amal__soz', { type: 'button', onclick: () => ((matn.value = '@' + String(m.n).split(' ')[0] + ' ' + matn.value), (tanl = ''), chiz(L), matn.focus()) }, '@'),
      !m.me && h('button.xab-amal__soz', { type: 'button', onclick: () => ish('y9.report', { id: m.id }).then(() => xabarnoma('Shikoyat yuborildi', 'ok')) }, 'Shikoyat'),
    );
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
          h(
            'div.xab',
            { class: [m.me && 'xab--men', (m.stk || m.img) && 'xab--media', tanl === m.id && 'xab--tanl'].filter(Boolean).join(' '), role: 'button', tabindex: 0, 'aria-label': 'Xabar amallari', onclick: () => ((tanl = tanl === m.id ? '' : m.id), chiz(L)), onkeydown: e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), e.currentTarget.click()) },
            !m.me && ism(m),
            m.q && h('span.xab__iqtibos', h('b', m.q.n), ' ', m.q.t),
            tana(m),
            h('small.xab__vaqt', soat(m.ts)),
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
    mount(ro, ...(L.length ? L.flatMap(pufak) : [h('p.kichik.chat-bosh', 'Hali xabar yo‘q. Birinchi bo‘lib yozing!')]));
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
    const kalit = (r.list || []).map(m => m.id + (m.rx || []).join()).join();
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
          onlayn.textContent = n > 1 ? n + ' kishi shu yerda' : '';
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
    if (!fayl || !/^image\//.test(fayl.type)) return;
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
      holat.textContent = 'Rasm yuborilmoqda…';
      await ish('y9.say', { img: c.toDataURL('image/jpeg', 0.82) });
    } catch {
      holat.textContent = 'Rasmni ochib bo‘lmadi';
    } finally {
      URL.revokeObjectURL(u);
    }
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
          await ish('y9.say', { t: `🪙 ${r.sent} coin yubordim` });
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
      dm && h('button.chip', { type: 'button', onclick: () => rasmTanla.click() }, ikon('maqola', { o: 16 }), 'Rasm'),
      dm && typeof MediaRecorder === 'function' && h('button.chip', { type: 'button', onclick: e => ovoz(e.currentTarget) }, ikon('olov', { o: 16 }), 'Ovozli xabar'),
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
      h('span.chat-av', { class: xona.room === '' ? 'chat-av--u' : dm ? 'chat-av--d' : 'chat-av--g' }, xona.room === '' ? ikon('odamlar', { o: 20 }) : harflar(xona.title)),
      h('div.chat-ong__nom', h('strong', xona.title), onlayn),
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
