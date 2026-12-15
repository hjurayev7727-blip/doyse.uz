// 16.12.2026: «Talaba ko'zi bilan» — doska va telefon yonma-yon. Taqlid emas: ikkalasi saytning o'z sahifasi (iframe), repetitsiya xonasiga ulangan,
// shuning uchun talaba ko'radigan ekranning aynan o'zi. Yopilganda repetitsiya o'chiriladi, hech narsa saqlanmaydi.
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { xabarnoma, tugma } from '../ui/komponent.js';

const DOSKA = [1280, 720];
const TELEFON = [390, 780];

export async function korik(l) {
  const r = await api('web.dars.list', { token: S.token });
  if (r.err) return xabarnoma('Ochilmadi. Internetni tekshiring.', 'xato');
  if (r.live && !r.live.sinov && r.live.codes?.length && Date.now() - r.live.ts < 3 * 36e5) return xabarnoma('Hozir dars ketmoqda. Avval uni yakunlang.', 'xato');
  if (r.live?.sinov) await api('web.dars.live', { token: S.token, id: r.live.id, end: 1, codes: r.live.codes }); // tashlab ketilgan repetitsiya — ko'rik 1-bosqichdan boshlansin
  const sahifa = (src, [w, b], nom) => h('iframe', { src, title: nom, width: w, height: b, allow: 'autoplay' });
  const ramka = ([w, b], nom, ichi) => h('figure.dk-ramka', { style: { '--w': String(w), '--b': String(b) } }, h('div.dk-ekran', ichi), h('figcaption', nom));
  const doska = ramka(DOSKA, 'Doska', sahifa('/studiya/dars/' + encodeURIComponent(l.id) + '/efir?sinov=1&korik=1', DOSKA, 'Doska'));
  const telefon = ramka(TELEFON, 'Telefon', h('div.dm-yuk', h('span.dm-aylana')));
  // ikkalasi bitta masshtabda (telefon doskaga nisbatan haqiqiy kattaligida); tor ekranda ustma-ust, har biri eniga to'la
  const olcha = () => {
    const tor = innerWidth <= 900;
    const m = Math.min(1, (innerWidth - 72) / (DOSKA[0] + TELEFON[0]), (innerHeight - 130) / TELEFON[1]);
    for (const [f, [w]] of [[doska, DOSKA], [telefon, TELEFON]]) f.style.setProperty('--m', (tor ? Math.min(1, (innerWidth - 32) / w) : m).toFixed(4));
  };
  let codes = [];
  const tugadi = async () => {
    if (!oyna.isConnected) return;
    clearInterval(soroq);
    removeEventListener('message', xabar);
    removeEventListener('resize', olcha);
    oyna.close();
    oyna.remove(); // avval iframe'lar to'xtaydi, keyin repetitsiya o'chiriladi — aks holda doska uni qayta yozardi
    document.documentElement.classList.remove('toliq-ekran');
    await api('web.dars.live', { token: S.token, id: l.id, end: 1, codes });
  };
  const xabar = e => e.origin === location.origin && e.data === 'dy-korik-yop' && tugadi();
  const oyna = h(
    'dialog.dk',
    { 'aria-label': 'Talaba ko‘zi bilan' },
    h('div.dk-bosh', h('strong', l.nm), tugma('', { tur: 'oq', kichik: true, ikonka: 'yop', ariaLabel: 'Yopish', onclick: tugadi })),
    h('div.dk-ikki', doska, telefon),
  );
  oyna.addEventListener('cancel', e => (e.preventDefault(), tugadi()));
  addEventListener('message', xabar);
  addEventListener('resize', olcha);
  olcha();
  document.body.append(oyna);
  oyna.showModal();
  const soroq = setInterval(async () => {
    if (!oyna.isConnected) return;
    const x = await api('web.dars.pult', { token: S.token });
    const c = x.live?.id === l.id && x.live.codes?.at(-1);
    if (!c || String(codes) === String(x.live.codes)) return;
    codes = x.live.codes;
    telefon.firstChild.replaceChildren(sahifa('/jonli/' + c, TELEFON, 'Telefon'));
  }, 1000);
}
