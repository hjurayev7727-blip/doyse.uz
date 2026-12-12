// Kitob sotib olish (12.12.2026, Sultan: «sayt to'lovi + bosmaga buyurtma», narxlar sultonjuraev.uz dagi bilan bir xil).
// Elektron nusxa: sayt to'lovi (Payme) → to'lovdan so'ng shu o'quvchida to'liq kitob ochiladi; fayl berilmaydi.
// Bosma: rangli yoki oq-qora, ism, telefon, manzil, soni → Payme (yetkazish narx ichida) → to'langach buyurtma adminga Telegramda.
import { h, mount, son } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { tugma } from './komponent.js';
import { telegramdami, tashqiOch } from '../core/tg.js';

// Telegram mini ilovasida Payme Telegram brauzerida ochiladi (WebView ichida to'lov sahifasi ishlamasligi mumkin)
const tolovga = url => (telegramdami() ? tashqiOch(url) : location.assign(url));

const so = n => son(n) + ' so‘m';
const sess = () => ({ token: S.token, stok: S.stok || undefined });

/** Elektron nusxa: «Davomi yopiq» kartasi ichida. */
export function elektronOlish(id, narx) {
  const xabar = h('div.kbs-xabar', { role: 'status' });
  const btn = tugma('Elektron nusxani olish · ' + so(narx.pdf), {
    keng: true,
    onclick: async e => {
      const b = e.currentTarget;
      b.disabled = true;
      const r = await api('web.kitob.buy', { ...sess(), id, method: 'payme' });
      b.disabled = false;
      if (r.url) return tolovga(r.url);
      if (r.err === 'owned') return location.reload();
      if (r.pending)
        return mount(
          xabar,
          h('p', 'Buyurtma №' + r.id + ' qabul qilindi. To‘lov tasdiqlangach kitob shu yerda to‘liq ochiladi.'),
          r.karta ? h('p.kichik', r.karta) : null,
        );
      mount(xabar, h('p.imt-ogoh', r.err === 'method' ? 'Onlayn to‘lov hozir ishlamayapti. Birozdan keyin urinib ko‘ring.' : xatoMatni(r.err)));
    },
  });
  return h('div.kbs-elektron', btn, xabar);
}

/** Bosma nusxaga buyurtma: ochiladigan forma. */
export function bosmaBuyurtma(id, narx) {
  const holat = { tur: 'rangli' };
  const jami = h('b');
  const xato = h('p.imt-ogoh', { hidden: true, role: 'alert' });
  const kirit = (nom, a) => h('label.maydon', h('span', nom), h('input.kiritma', { name: a.name, ...a }));
  const forma = h(
    'form.kbs-forma',
    { novalidate: true },
    h(
      'div.kbs-turlar',
      { role: 'radiogroup', 'aria-label': 'Bosma turi' },
      ['rangli', 'oq-qora'].map(t =>
        h(
          'label.kbs-tur',
          h('input', { type: 'radio', name: 'tur', value: t, checked: t === holat.tur }),
          h('span', t === 'rangli' ? 'Rangli' : 'Oq-qora'),
          h('b', so(narx[t])),
        ),
      ),
    ),
    kirit('Ism', { name: 'ism', autocomplete: 'name', maxlength: 80, value: S.ism || '' }),
    kirit('Telefon', { name: 'tel', type: 'tel', autocomplete: 'tel', inputmode: 'tel', placeholder: '+998', maxlength: 30 }),
    kirit('Manzil', { name: 'manzil', autocomplete: 'street-address', maxlength: 200, placeholder: 'Viloyat, shahar, ko‘cha, uy' }),
    kirit('Soni', { name: 'soni', type: 'number', min: 1, max: 50, value: 1, inputmode: 'numeric' }),
    h('div.kbs-jami', h('span', 'Jami'), jami),
    xato,
    tugma('Payme orqali to‘lash', { type: 'submit', keng: true }),
    h('p.kichik', 'Yetkazish narx ichida.'),
  );
  const hisob = () => {
    const f = forma.elements;
    holat.tur = f.tur.value;
    jami.textContent = so(narx[holat.tur] * Math.max(1, Math.min(50, Math.floor(+f.soni.value) || 1)));
  };
  forma.addEventListener('input', hisob);
  forma.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(forma));
    if (!d.ism.trim() || !d.manzil.trim() || !/^[+\d][\d\s()-]{6,}$/.test(d.tel.trim())) {
      xato.textContent = 'Ism, telefon va manzilni to‘liq yozing.';
      xato.hidden = false;
      return;
    }
    const b = forma.querySelector('button[type=submit]');
    b.disabled = true;
    const r = await api('web.kitob.bosma', { ...sess(), id, ...d });
    b.disabled = false;
    if (!r.ok) {
      xato.textContent = r.err === 'forma' ? 'Ism, telefon va manzilni to‘liq yozing.' : xatoMatni(r.err);
      xato.hidden = false;
      return;
    }
    if (r.url) return tolovga(r.url);
    mount(
      forma.parentNode,
      h('p', h('strong', 'Buyurtma №' + r.id + ' qabul qilindi.')),
      h('p', 'Jami: ' + so(r.jami) + '. Onlayn to‘lov hozir ishlamayapti, siz bilan telefon orqali bog‘lanib, to‘lovni kelishamiz.'),
    );
  });
  hisob();
  return h('details.karta.kbs-bosma', h('summary', h('strong', 'Bosma nusxaga buyurtma'), h('span.kichik', ' · ' + so(narx['oq-qora']) + ' dan')), h('div.kbs-bosma-ichi', forma));
}
