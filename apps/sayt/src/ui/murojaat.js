// «Murojaat» oynasi (12.12, H1–H2, H21): pastki o'ng burchakdagi tugmadan ochiladi.
// Avval AI yordamchi javob beradi (web.ai.ask). Javob yetmasa — «Odamga yozish»: murojaat admin(lar)ga Telegram bot orqali
// boradi (mur.send), admin botda reply qilsa javob shu oynaga (mur.list) va foydalanuvchining Telegramiga qaytadi.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { ikon } from './ikon.js';
import '../styles/murojaat.css';

let oyna = null;
const tarix = []; // AI suhbati (sahifalar orasida saqlanadi)

export function murojaatOch(rejim = 'ai') {
  if (oyna) return murojaatYop();
  const ichi = h('div.mur__ichi');
  const tab = (id, nom, ik) =>
    h('button.mur__tab', { type: 'button', role: 'tab', 'aria-selected': String(id === rejim), onclick: () => ((rejim = id), chiz()) }, ikon(ik, { o: 18 }), nom);
  const tablar = h('div.mur__tablar', { role: 'tablist' });
  oyna = h(
    'section.mur.shisha',
    { role: 'dialog', 'aria-modal': 'false', 'aria-label': 'Murojaat' },
    h(
      'header.mur__bosh',
      h('span.mur__belgi', ikon('chat', { o: 20 })),
      h('div', h('strong', 'Murojaat'), h('small', 'AI darhol javob beradi · mutaxassis — Telegram orqali')),
      h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: murojaatYop }, ikon('yop')),
    ),
    tablar,
    ichi,
  );
  const chiz = () => {
    mount(tablar, tab('ai', 'AI yordamchi', 'ai'), tab('odam', 'Odamga yozish', 'profil'));
    mount(ichi, !kirganmi() ? kirishSo() : rejim === 'ai' ? aiQism(() => ((rejim = 'odam'), chiz())) : odamQism());
    ichi.querySelector('textarea')?.focus({ preventScroll: true });
  };
  chiz();
  document.body.append(oyna);
  document.querySelector('.murojaat')?.setAttribute('aria-expanded', 'true');
  addEventListener('keydown', esc);
}
const esc = e => e.key === 'Escape' && murojaatYop();
export function murojaatYop() {
  oyna?.remove();
  oyna = null;
  document.querySelector('.murojaat')?.setAttribute('aria-expanded', 'false');
  removeEventListener('keydown', esc);
}

const kirishSo = () =>
  h('div.mur__bosh-holat', ikon('profil', { o: 32 }), h('p', 'Murojaat yuborish uchun hisobingizga kiring.'), h('a.btn.btn--sariq', { href: '/kirish?qayt=' + encodeURIComponent(location.pathname) }, 'Kirish'));

const pufak = (k, ...t) => h('div.mur__xabar', { class: 'mur__xabar--' + k }, ...t);

export function aiQism(odamga) {
  const lenta = h('div.mur__lenta', { 'aria-live': 'polite' });
  const chizL = () =>
    mount(
      lenta,
      tarix.length
        ? tarix.map(x => pufak(x.r === 'u' ? 'men' : 'u', ...(x.r === 'u' ? [h('p', x.t)] : formatla(x.t)), x.m && h('small', 'Manba: ' + x.m)))
        : h('div.mur__salom', h('p', 'Salom! Savolingizni yozing — fan, qonun moddasi yoki sayt haqida.'), ...['Jinoyat tarkibi nima?', 'Sertifikatga qanday tayyorlanaman?', 'Coin qanday topiladi?'].map(q => h('button.chip', { type: 'button', onclick: () => yubor(q) }, q))),
    );
  const matn = h('textarea.mur__kirit', { rows: 2, placeholder: 'Savolingiz…', 'aria-label': 'AI yordamchiga savol', onkeydown: e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), yubor()) });
  const holat = h('p.mur__izoh');
  async function yubor(q = matn.value.trim()) {
    if (q.length < 3) return;
    matn.value = '';
    tarix.push({ r: 'u', t: q });
    chizL();
    lenta.append(pufak('u', h('p.mur__yozmoqda', h('i'), h('i'), h('i'))));
    lenta.scrollTop = lenta.scrollHeight;
    dispatchEvent(new CustomEvent('dy:ai', { detail: { holat: 'boshla' } })); // 18.12 (karta 16): Doysecha ham o'ylaydi
    const r = await api('web.ai.ask', { token: S.token, q, h: tarix.slice(-8).map(x => ({ r: x.r, t: x.t })) }).catch(() => ({ err: 'net' }));
    dispatchEvent(new CustomEvent('dy:ai', { detail: { holat: r.err ? 'xato' : 'tayyor' } }));
    if (r.err) {
      tarix.pop();
      chizL();
      matn.value = q;
      holat.textContent = r.err === 'limit' ? `Bugungi AI limiti tugadi (${r.max || 10} ta). «Odamga yozish» orqali so‘rang.` : 'Javob olinmadi. Qayta urinib ko‘ring yoki odamga yozing.';
      return;
    }
    tarix.push({ r: 'a', t: r.answer || '', m: r.m });
    holat.textContent = r.left != null ? `Bugun yana ${r.left} ta savol` : '';
    chizL();
    lenta.scrollTop = lenta.scrollHeight;
  }
  chizL();
  return h(
    'div.mur__qism',
    lenta,
    h('div.mur__odamga', h('span', 'Javob yetmadimi?'), h('button.havola', { type: 'button', onclick: odamga }, 'Odamga yozish', ikon('ong', { o: 14 }))),
    h('form.mur__forma', { onsubmit: e => (e.preventDefault(), yubor()) }, matn, h('button.mur__yubor', { type: 'submit', 'aria-label': 'Yuborish' }, ikon('yuborish', { o: 20 }))),
    holat,
  );
}

export function odamQism() {
  const lenta = h('div.mur__lenta', { 'aria-live': 'polite' }, h('p.mur__izoh', 'Yuklanmoqda…'));
  const holat = h('p.mur__izoh', 'Mutaxassis javobi shu oynaga va Telegramingizga keladi.');
  const chizL = L =>
    mount(
      lenta,
      L.length
        ? L.map(x => pufak(x.k === 'u' ? 'men' : 'u', h('p', x.t), h('small', new Date(x.ts).toLocaleString('uz', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + (x.k === 'a' ? ' · Doyse yordam' : ''))))
        : h('div.mur__salom', h('p', 'Muammo, taklif yoki to‘lov masalasi bo‘lsa yozing. Doyse jamoasi Telegram orqali javob beradi.')),
    );
  api('mur.list', { token: S.token }).then(r => chizL(r.list || []));
  const matn = h('textarea.mur__kirit', { rows: 3, placeholder: 'Murojaatingizni yozing…', 'aria-label': 'Mutaxassisga murojaat' });
  const yubor = async e => {
    e.preventDefault();
    const t = matn.value.trim();
    if (t.length < 3) return (holat.textContent = 'Kamida 3 ta belgi yozing.');
    const tug = e.target.querySelector('button');
    tug.disabled = true;
    const r = await api('mur.send', { token: S.token, t, yol: location.pathname });
    tug.disabled = false;
    if (r.err) return (holat.textContent = r.err === 'slow' ? 'Bir soatda 5 tadan ko‘p yuborib bo‘lmaydi.' : 'Yuborilmadi. Qayta urinib ko‘ring.');
    matn.value = '';
    chizL(r.list || []);
    lenta.scrollTop = lenta.scrollHeight;
    holat.textContent = 'Yuborildi. Javob shu yerga va Telegramingizga keladi.';
  };
  return h('div.mur__qism', lenta, h('form.mur__forma', { onsubmit: yubor }, matn, h('button.mur__yubor', { type: 'submit', 'aria-label': 'Yuborish' }, ikon('yuborish', { o: 20 }))), holat);
}

/** P96 (12.12): AI javobi — sarlavha, ro'yxat, qalin matn (markdown'ning xavfsiz kichik qismi; HTML yo'q). */
function qator_(t) {
  const out = [];
  const re = /\*\*([^*]+)\*\*/g;
  let i = 0,
    m;
  while ((m = re.exec(t))) {
    if (m.index > i) out.push(t.slice(i, m.index));
    out.push(h('strong', m[1]));
    i = re.lastIndex;
  }
  if (i < t.length) out.push(t.slice(i));
  return out;
}
export function formatla(matn) {
  const L = String(matn || '').replace(/\r/g, '').split('\n');
  const out = [];
  let ro = null;
  const yop = () => (ro = null);
  for (const raw of L) {
    const s = raw.trim();
    if (!s) { yop(); continue; }
    let m;
    if ((m = /^#{1,4}\s+(.*)$/.exec(s))) { yop(); out.push(h('h4.mur__sar', ...qator_(m[1]))); continue; }
    if ((m = /^[-*•]\s+(.*)$/.exec(s))) {
      if (!ro || ro.tagName !== 'UL') ((ro = h('ul')), out.push(ro));
      ro.append(h('li', ...qator_(m[1])));
      continue;
    }
    if ((m = /^(\d+)[.)]\s+(.*)$/.exec(s))) {
      if (!ro || ro.tagName !== 'OL') ((ro = h('ol')), out.push(ro));
      ro.append(h('li', ...qator_(m[2])));
      continue;
    }
    yop();
    out.push(h('p', ...qator_(s)));
  }
  return out;
}
