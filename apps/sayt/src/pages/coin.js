// Doyse coin markazi (12.12, J6–J11, J14–J15, J22): yuqoridagi tangani bosganda — butun coin tizimi bitta joyda.
// Hamyon (balans, Olish, Yuborish, Tarix, bepul topish) · Shop (bezaklar + sovg'alar + coin paketlari, bitta ro'yxat, narx bo'yicha) ·
// Bozor (o'zaro sotish) · Auksion · Sovg'alar (mavsum poygasi va buyurtmalar) · Afsonalar.
// Manba — mavjud API: v33.home (bezaklar, egalik), y9.shop/y9.buy/y9.hist/y9.gift/y9.coin.buy, shop.buy/equip, bz.*, au.*, y9.ann, y8.pas, m6.fr.
import '../styles/coin.css';
import { h, mount, son, sana } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { telegramdami } from '../core/tg.js';
import { tolovgaOt } from '../core/tolov.js';
import { sarlavha, kirishKerak, bosh, xato, xabarnoma, skelet, tugma, qadamlar } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { transportOyna } from '../ui/transport.js';
import { maskot } from '../ui/maskot.js';
import { petLibos } from '../ui/pet.js';
import { coinYangila, tangaBelgi, harflar } from '../ui/qobiq.js';

export const BOLIM = [
  { id: '', nom: 'Hamyon', ikon: 'hamyon', izoh: 'Balans, tarix va bepul topish' },
  { id: 'olish', nom: 'Coin olish', ikon: 'plus', izoh: 'Paketlar: Payme yoki Telegram Stars' },
  { id: 'yuborish', nom: 'Yuborish', ikon: 'yuborish', izoh: 'Chatdagi istalgan odamga' },
  { id: 'shop', nom: 'Do‘kon', ikon: 'yulduz', izoh: 'Bezaklar, sovg‘alar, paketlar' },
  { id: 'transport', nom: 'Transport', ikon: 'strelka', izoh: 'Poygadagi o‘z transportingiz' },
  { id: 'bozor', nom: 'Bozor', ikon: 'ulash', izoh: 'Bezaklarni o‘zaro sotish' },
  { id: 'auksion', nom: 'Auksion', ikon: 'soat', izoh: '24 soatlik lotlar, haftalik Doyse auksioni' },
  { id: 'sovgalar', nom: 'Sovg‘alar', ikon: 'kubok', izoh: 'Mavsum poygasi va buyurtmalarim' },
  { id: 'afsonalar', nom: 'Afsonalar', ikon: 'olov', izoh: 'Noyob bezak olganlar' },
];
const RAR = { o: ['Oddiy', 'r-o'], n: ['Noyob', 'r-n'], e: ['Epik', 'r-e'], a: ['Afsonaviy', 'r-a'] };
const ERR = {
  coins: 'Coin yetarli emas',
  owned: 'Bu bezak sizda bor',
  sold: 'Sotilib bo‘ldi',
  slow: 'Biroz kuting va qayta urining',
  ban: 'Coin amallari cheklangan',
  code: 'Kod yoki do‘st topilmadi',
  sum: 'Bir martada 10–100 coin yuborish mumkin',
  daymax: 'Bugungi yuborish chegarasi (100 coin) tugadi',
  tomax: 'Do‘stingiz bugun ko‘p sovg‘a oldi',
  self: 'O‘zingizga yuborib bo‘lmaydi',
  low: 'Stavka kam',
  own: 'O‘z lotingiz',
  method: 'Bu to‘lov usuli hozir yoqilmagan',
  month: 'Bu xaridni oyiga bir marta qilish mumkin',
  item: 'Topilmadi',
  adr: 'Telefon va yetkazish manzilini to‘liq yozing',
  bad: 'Narx yoki tanlov noto‘g‘ri (bozorda kamida 10 coin)',
  retry: 'Qayta urinib ko‘ring',
  max: 'Bu narsadan ko‘proq olib bo‘lmaydi',
  ach: 'Bu bezak faqat yutuq bilan beriladi',
  ko: 'Bu hisobda coin amallari yo‘q',
  tg: 'Telegram to‘lovi ochilmadi — qayta urining',
  auth: 'Telegram orqali kirgan hisob kerak',
};
const xatoAyt = r => xabarnoma(ERR[r.err] || 'Amal bajarilmadi', 'xato');
const tg = () => window.Telegram?.WebApp;

export default async function coin({ p = {} }) {
  const bolim = BOLIM.find(b => b.id === (p.bolim || '')) || BOLIM[0];
  const yol = [{ nom: 'Bosh', url: '/' }, { nom: 'Profil', url: '/kabinet' }];
  // 17.12 (Sultan, do'kon 2B): mehmon ham transportlarni ko'radi — sotib olish uchun kirish kerak
  if (!kirganmi() && bolim.id === 'transport')
    return { title: 'Transport — Hamyon', node: h('div.sahifa', sarlavha({ yol, nom: 'Transport do‘koni' }), transportOyna({ mehmon: true, amal: () => bor('/kirish?qayt=' + encodeURIComponent('/coin/transport')) })) };
  if (!kirganmi()) return { title: 'Doyse coin', node: h('div.sahifa', sarlavha({ yol, nom: 'Doyse coin' }), kirishKerak('Coin markazi'), qadamlar("Coin qanday yig'iladi", [{ rasm: '/rasm/mashq/kun.webp', nom: "Har kuni mashq qiling", izoh: "Bugungi vazifa va testlar" }, { rasm: '/rasm/oyin/race.webp', nom: "O'yin va duelda yuting", izoh: "G'alaba uchun qo'shimcha coin" }, { rasm: '/rasm/oyin/gold.webp', nom: "Shopda almashtiring", izoh: "Bezaklar, ramkalar va imkoniyatlar" }])) };
  // P65 (12.12): «fan tanlang» darvozasi yo'q — profil topilmasa sessiya qayta yuklanadi
  if (!S.stok) await (await import('../core/sessiya.js')).yuklash().catch(() => {});
  if (!S.stok) return { title: 'Doyse coin', node: h('div.sahifa', sarlavha({ yol, nom: 'Doyse coin' }), bosh({ ikonka: 'tanga', nom: 'Hamyon yuklanmadi', matn: 'Birozdan keyin qayta urinib ko‘ring.', amal: tugma('Qayta urinish', { onclick: () => location.reload() }) })) };
  const [shop, uy] = await Promise.all([api('y9.shop', { stok: S.stok }), api('v33.home', { stok: S.stok })]);
  if (shop.err && uy.err) return { title: 'Doyse coin', node: h('div.sahifa', sarlavha({ yol, nom: 'Doyse coin' }), xato(shop.err)) };
  if (uy.ok) S.uy = uy;
  // P1 (12.12): bitta server balansi — hamma joyda v33.home coins (sarlavha bilan bir xil manba)
  const D = { shop, uy: uy.ok ? uy : S.uy || {}, bal: uy.coins ?? shop.yb ?? S.tanga };
  if (D.bal !== S.tanga) coinYangila(D.bal);
  const ichi = h('div.coin-ichi');
  const qayta = async () => {
    const [a, b] = await Promise.all([api('y9.shop', { stok: S.stok }), api('v33.home', { stok: S.stok })]);
    if (a.ok) D.shop = a;
    if (b.ok) D.uy = S.uy = b;
    D.bal = b.coins ?? a.yb ?? D.bal;
    balansEl.textContent = son(D.bal);
    if (D.bal !== S.tanga) coinYangila(D.bal);
    return D;
  };
  const balansEl = h('strong.coin-hero__son', { 'data-sanoq': '' }, son(D.bal));
  const hero = h(
    'section.coin-hero',
    h('div.coin-hero__chap', h('span.coin-hero__tanga', tangaBelgi(56)), h('div', h('span.kichik', 'Balansingiz'), h('div.coin-hero__qator', balansEl, h('span', 'coin')), poygaQisqa(D.shop.season))),
    h(
      'nav.coin-hero__amallar',
      { 'aria-label': 'Coin amallari' },
      ...[
        ['olish', 'Olish', 'plus'],
        ['yuborish', 'Yuborish', 'yuborish'],
        ['sovgalar', 'Sovg‘alar', 'kubok'],
        ['', 'Tarix', 'soat'],
      ].map(([id, nom, ik]) => h('a.coin-amal', { href: '/coin' + (id ? '/' + id : '') + (nom === 'Tarix' ? '#tarix' : ''), class: id === bolim.id && nom !== 'Tarix' ? 'faol' : '' }, h('span', ikon(ik, { o: 20 })), nom)),
    ),
  );
  const menyu = h(
    'nav.coin-menyu.karta',
    { 'aria-label': 'Coin markazi bo‘limlari' },
    ...BOLIM.map(b =>
      h('a.band', { href: '/coin' + (b.id ? '/' + b.id : ''), class: b.id === bolim.id ? 'faol' : '', 'aria-current': b.id === bolim.id ? 'page' : null }, h('span.band__ik', ikon(b.ikon, { o: 20 })), h('span.band__nom', b.nom)),
    ),
  );
  // 12.12 15:36 (Sultan, Z7): bitta Hamyon sahifasi — telefonda ham tablar: Hamyon · Do'kon · Bozor · Auksion
  // 17.12 (Sultan karta 10/13): Transport — Do'kon ichida (4 ta yorliq sig'adi); Do'konda «Bezaklar · Transport» tanlovi
  const tabId = ['', 'shop', 'bozor', 'auksion'];
  const dokonda = bolim.id === 'shop' || bolim.id === 'transport';
  const tablar = h(
    'nav.ichki-tab.coin-tablar',
    { 'aria-label': 'Hamyon bo‘limlari' },
    ...tabId.map(id => {
      const b = BOLIM.find(x => x.id === id);
      const faol = id === bolim.id || (id === 'shop' && dokonda) || (!id && !tabId.includes(bolim.id) && !dokonda);
      return h('a', { href: '/coin' + (id ? '/' + id : ''), class: faol ? 'faol' : '', 'aria-current': faol ? 'page' : null }, b.nom);
    }),
  );
  mount(ichi, await (QISM[bolim.id] || QISM[''])(D, qayta));
  const dokonTanlov = dokonda
    ? h(
        'nav.chiplar.coin-dokon-tanlov',
        { 'aria-label': 'Do‘kon bo‘limlari' },
        ...[
          ['shop', 'Bezaklar va sovg‘alar'],
          ['transport', 'Transport'],
        ].map(([id, nom]) => h('a.chip', { href: '/coin/' + id, class: id === bolim.id ? 'faol' : '', 'aria-current': id === bolim.id ? 'page' : null }, nom)),
      )
    : null;
  return {
    title: bolim.id ? bolim.nom + ' — Hamyon' : 'Hamyon — Doyse coin',
    node: h('div.sahifa', sarlavha({ yol, nom: 'Hamyon' }), hero, tablar, dokonTanlov, h('div.coin-joy', menyu, ichi)),
  };
}

function poygaQisqa(s) {
  if (!s || s.staff) return null;
  return h('a.coin-hero__poyga', { href: '/coin/sovgalar' }, ikon('kubok', { o: 16 }), s.place ? `${s.name}: ${s.place}-o‘rin · ${son(s.mine)} coin topdingiz` : `${s.name} — poygaga qo‘shiling`);
}

const narx = (n, birlik = 'coin') => h('span.narx', birlik === 'coin' ? tangaBelgi(16) : null, h('strong', son(n)), birlik === 'coin' ? '' : " so'm");
const belgi = ic => h('span.coin-ik', /^\p{Extended_Pictographic}|\p{Emoji_Presentation}/u.test(ic || '') ? ic : tangaBelgi(26));

/* ---------- bo'limlar ---------- */
// P91: tarix — sana + vaqt, Kirim/Chiqim filtri
const vaqt = v => {
  const d = new Date(v);
  return isNaN(d) ? '' : sana(v) + ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};
function tarixRoyxat(t) {
  const L = (t.list || []).slice(0, 60);
  const qator = x => h('div.qator', { 'data-tur': x.n > 0 ? 'kirim' : 'chiqim' }, h('span.qator__ikon', ikon(x.n > 0 ? 'plus' : 'tanga', { o: 20 })), h('span.qator__matn', h('span.qator__nom', x.w), h('span.qator__meta', h('span', vaqt(x.t)))), h('strong', { class: x.n > 0 ? 'ortiq' : 'kam' }, (x.n > 0 ? '+' : '−') + son(Math.abs(x.n))));
  const ruyxat = h('div.ruyxat', ...L.map(qator), t.quiz > 0 && h('div.qator', { 'data-tur': 'kirim' }, h('span.qator__ikon', ikon('vazifa', { o: 20 })), h('span.qator__matn', h('span.qator__nom', 'Mashqda topilgan'), h('span.qator__meta', h('span', 'jami'))), h('strong.ortiq', '+' + son(t.quiz))));
  const bosqich = h(
    'div.ichki-tab.tarix-filtr',
    { role: 'tablist' },
    ...[
      ['', 'Hammasi'],
      ['kirim', 'Kirim'],
      ['chiqim', 'Chiqim'],
    ].map(([id, nom], i) =>
      h(
        'button',
        {
          type: 'button',
          role: 'tab',
          'aria-selected': i === 0 ? 'true' : 'false',
          class: i === 0 ? 'faol' : '',
          onclick: e => {
            for (const b of bosqich.children) {
              b.classList.toggle('faol', b === e.currentTarget);
              b.setAttribute('aria-selected', b === e.currentTarget ? 'true' : 'false');
            }
            for (const r of ruyxat.children) r.hidden = !!id && r.dataset.tur !== id;
          },
        },
        nom,
      ),
    ),
  );
  return h('div', bosqich, ruyxat);
}

// P93 (12.12): jismoniy sovg'a — yetkazish uchun telefon va manzil so'raladi
function manzilSora(x) {
  return new Promise(ok => {
    const saqlangan = JSON.parse(localStorage.getItem('dy_adr') || '{}');
    const tel = h('input.kiritma#adr-tel', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', required: true, placeholder: '+998 90 123 45 67', value: saqlangan.tel || '' });
    const m = h('textarea.kiritma#adr-m', { rows: 3, required: true, maxlength: 300, autocomplete: 'street-address', placeholder: 'Viloyat, tuman, ko‘cha, uy' }, saqlangan.manzil || '');
    const xat = h('p.maydon-xato', { hidden: true, role: 'alert' });
    let natija = null;
    const d = h(
      'dialog.coin-varaq.adr-oyna',
      { 'aria-label': 'Yetkazish manzili' },
      h(
        'form',
        {
          method: 'dialog',
          onsubmit: e => {
            const t = tel.value.replace(/[^\d+]/g, ''),
              mz = m.value.trim();
            if (t.replace(/\D/g, '').length < 9) return (e.preventDefault(), (xat.hidden = false), (xat.textContent = 'Telefon raqamini to‘liq yozing'), tel.focus());
            if (mz.length < 8) return (e.preventDefault(), (xat.hidden = false), (xat.textContent = 'Manzilni to‘liqroq yozing'), m.focus());
            natija = { tel: t, manzil: mz };
            localStorage.setItem('dy_adr', JSON.stringify(natija));
          },
        },
        h('div.coin-varaq__bosh', h('div', h('span.kichik', 'Sovg‘a'), h('strong.h3', x.n)), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
        h('label.maydon', { for: 'adr-tel' }, h('span', 'Telefon'), tel),
        h('label.maydon', { for: 'adr-m' }, h('span', 'Yetkazish manzili'), m),
        xat,
        h('p.kichik', `${son(x.narx)} coin yechiladi. Holatini «Sovg‘alar» bo‘limida kuzatasiz.`),
        tugma('Buyurtma berish', { type: 'submit', keng: true }),
      ),
    );
    d.addEventListener('close', () => (d.remove(), ok(natija)));
    document.body.append(d);
    d.showModal();
  });
}

const QISM = {
  // Hamyon: bepul topish (J10) + tarix
  async ''(D) {
    const t = await api('y9.hist', { stok: S.stok });
    const EARN = [
      ['Bugungi vazifa', 'Har kuni', '+10', '/sertifikat'],
      ['Har 10 ta to‘g‘ri javob', 'Mashqda, kuniga 30 gacha', '+1', '/oyinlar'],
      ['Duelda yutish', 'Har g‘alaba', '+10', '/duel'],
      ['Serialning yangi qismi', 'Har qism', '+5', '/sertifikat'],
      ['7 kunlik seriya', 'Bosqich', '+50', '/kabinet/natijalar'],
      ['Natijani ulashish', 'Kuniga 1 marta', '+10', '/kabinet/natijalar'],
    ];
    return h(
      'div',
      h('section.blok', h('h2.h2', 'Bepul topish'), h('div.ruyxat', ...EARN.map(([n, i, v, url]) => h('a.qator', { href: url }, h('span.qator__ikon', tangaBelgi(24)), h('span.qator__matn', h('span.qator__nom', n), h('span.qator__meta', h('span', i))), h('strong.ortiq', v))))),
      h(
        'section.blok#tarix',
        h('h2.h2', 'Tarix'),
        t.err
          ? xato(t.err)
          : (t.list || []).length || t.quiz
            ? tarixRoyxat(t)
            : bosh({ ikonka: 'soat', nom: 'Hali harakat yo‘q', matn: 'Mashq qiling yoki bugungi vazifani bajaring — coin shu yerda ko‘rinadi.', amal: tugma('Bugungi vazifa', { href: '/sertifikat' }) }),
      ),
    );
  },

  // Coin olish (J8): saytda Payme, Telegram ichida Stars
  async olish(D) {
    const P = D.shop.packs || [];
    // 12.12 15:34 (Sultan, Z5): mini appda tanlov — Payme yoki Telegram Stars; saytda faqat Payme
    const tgda = telegramdami();
    let stars = false;
    const izoh = h('p.kichik', 'Payme orqali to‘lanadi. Birinchi xaridga +50% bonus.');
    const usul = tgda
      ? h(
          'div.tolov-usul',
          { role: 'radiogroup', 'aria-label': 'To‘lov usuli' },
          ...[
            [false, 'Payme', 'karta orqali'],
            [true, 'Telegram Stars', 'yulduzlar bilan'],
          ].map(([v, nom, iz]) => {
            const b = h('button.tolov-usul__b', { type: 'button', role: 'radio', 'aria-checked': String(v === stars), onclick: () => {
              stars = v;
              for (const x of usul.children) x.setAttribute('aria-checked', String(x === b));
              izoh.textContent = (v ? 'Telegram Stars' : 'Payme') + ' orqali to‘lanadi. Birinchi xaridga +50% bonus.';
            } }, h('strong', nom), h('span.kichik', iz));
            return b;
          }),
        )
      : null;
    const ol = async (k, e) => {
      e.currentTarget.disabled = true;
      const btn = e.currentTarget;
      // Stars yoqilmagan bo'lsa — Payme (Telegram'da openLink bilan tashqi oynada ochiladi)
      let r = await api('y9.coin.buy', { stok: S.stok, k, ...(stars ? { m: 'stars' } : {}) });
      if (stars && (r.err === 'method' || r.err === 'tg')) {
        xabarnoma('Stars hozir yoqilmagan — Payme ochilmoqda');
        r = await api('y9.coin.buy', { stok: S.stok, k });
      }
      btn.disabled = false;
      if (r.err) return xatoAyt(r);
      if (r.invoice && tg()?.openInvoice) return tg().openInvoice(r.invoice, st => st === 'paid' && (xabarnoma('To‘lov qabul qilindi — coin qo‘shildi', 'ok'), setTimeout(() => location.reload(), 1500)));
      if (!r.url) return xabarnoma('To‘lov havolasi kelmadi — qayta urining', 'xato');
      return tolovgaOt(r); // 13.12: mini ilovada — bot chatiga Payme tugmasi
    };
    if (!P.length) return bosh({ ikonka: 'tanga', nom: 'Paketlar hozircha yo‘q' });
    return h(
      'section.blok',
      usul,
      izoh,
      h(
        'div.paketlar',
        ...P.map(p =>
          h(
            'button.paket',
            { type: 'button', class: p.k === '5k' ? 'paket--tavsiya' : '', onclick: e => ol(p.k, e) },
            p.b && h('em.paket__bonus', '+' + p.b + '%'),
            h('span.paket__tanga', tangaBelgi(36)),
            h('strong', son(p.n) + ' coin'),
            h('span.kichik', son(p.p) + " so'm"),
            p.k === '5k' && h('span.paket__teg', 'Ko‘p olinadi'),
          ),
        ),
      ),
    );
  },

  // Yuborish (Q1–Q3, 12.12): chatdagi har qanday odamga — suhbatlar ro'yxati + ism bo'yicha qidiruv. Kod bilan yuborish olib tashlandi.
  // Chegaralar (Q2): 10–100 coin, 10% komissiya. Yuborilgach shaxsiy chatda karta va bot xabari (Q38).
  async yuborish(D, qayta) {
    const r0 = await api('y9.rooms', { stok: S.stok });
    const dm = (r0.rooms || r0.list || []).filter(x => String(x.room || '').startsWith('f:')).map(x => ({ id: x.room.slice(2), n: x.title || x.n || 'Suhbatdosh', fr: x.lk?.fr || x.fr || '' }));
    const tanlov = { id: new URLSearchParams(location.search).get('f') || '', n: '' };
    if (tanlov.id) tanlov.n = dm.find(x => x.id === tanlov.id)?.n || '';
    const soni = h('input.kiritma', { type: 'number', min: 10, max: 100, value: 20, inputmode: 'numeric', 'aria-label': 'Coin soni' });
    const kimga = h('strong');
    const holat = h('p.kichik', { role: 'status' });
    const ruyxat = h('div.ruyxat');
    const yubor = async () => {
      const n = Number(soni.value);
      if (!tanlov.id) return (holat.textContent = 'Kimga yuborishni tanlang');
      if (!(n >= 10 && n <= 100)) return (holat.textContent = ERR.sum);
      const r = await api('y9.gift', { stok: S.stok, n, fid: tanlov.id });
      if (r.err) return (holat.textContent = ERR[r.err] || 'Yuborilmadi');
      xabarnoma(`${r.to} ga ${r.sent} coin yuborildi`, 'ok');
      if (r.coin != null) coinYangila(r.coin);
      await qayta();
    };
    const qatorOdam = x =>
      h(
        'button.qator',
        { type: 'button', class: tanlov.id === x.id ? 'qator--tanl' : '', 'aria-pressed': String(tanlov.id === x.id), onclick: () => ((tanlov.id = x.id), (tanlov.n = x.n), (kimga.textContent = x.n), chiz(oxirgi)) },
        h('span.avatar', { dataset: { fr: x.fr || '' } }, harflar(x.n)),
        h('span.qator__matn', h('span.qator__nom', x.n)),
        tanlov.id === x.id ? ikon('tasdiq') : null,
      );
    let oxirgi = dm;
    const chiz = L => ((oxirgi = L), mount(ruyxat, ...(L.length ? L.map(qatorOdam) : [h('p.kichik', 'Hech kim topilmadi')])));
    let t;
    const izla = h('input.kiritma', {
      type: 'search',
      placeholder: 'Ism yoki guruh raqami',
      'aria-label': 'Odam qidirish',
      oninput: e => {
        clearTimeout(t);
        const q = e.target.value.trim();
        if (q.length < 2) return chiz(dm);
        t = setTimeout(async () => {
          const r = await api('ij.find', { stok: S.stok, q });
          chiz((r.list || []).map(x => ({ id: x.id, n: x.n, fr: x.lk?.fr || '' })));
        }, 250);
      },
    });
    kimga.textContent = tanlov.n || 'tanlanmagan';
    chiz(dm);
    return h(
      'div',
      h('section.karta.coin-yubor', h('p', 'Kimga: ', kimga), h('label.maydon', { for: 'coin-son' }, h('span', 'Nechta coin (10–100)'), Object.assign(soni, { id: 'coin-son' })), tugma('Yuborish', { keng: true, onclick: yubor }), holat, h('p.kichik', '10% komissiya ushlanadi.')),
      h('section.blok', h('h2.h2', 'Kimga'), izla, ruyxat),
    );
  },

  // Shop (J7): bitta ro'yxat — bezaklar, sovg'alar va coin paketlari, narx bo'yicha
  async shop(D, qayta) {
    const ega = new Set(D.uy.own || []);
    const taqilgan = new Set(['fr', 'th', 'nc', 'un', 'dk', 'gb', 'ul'].map(f => D.uy[f]).filter(Boolean));
    const L = [
      ...(D.uy.shop || []).filter(x => !x.ach && x.cur === 't' && x.cos !== 'm6' && x.cos !== 'ul' && x.cos !== 'dk').map(x => ({ tur: 'bezak', ...x, narx: x.p })),
      ...(D.shop.items || []).filter(x => !x.grand && x.q > 0).map(x => ({ tur: 'sovga', id: x.id, n: x.n, d: x.d, narx: x.p, left: x.q })),
    ].sort((a, b) => a.narx - b.narx);
    const ol = async (x, e) => {
      const btn = e.currentTarget;
      // coin yetmasa tugma o'chirilmaydi (o'chiq tugma «ishlamayapti» bo'lib ko'rinardi) — sababini aytib, Coin olishga olib boradi
      if (D.bal < x.narx) {
        xabarnoma('Coin yetarli emas: yana ' + son(x.narx - D.bal) + ' coin kerak', 'xato');
        return bor('/coin/olish');
      }
      let adr = null;
      if (x.tur === 'sovga') {
        adr = await manzilSora(x);
        if (!adr) return;
      }
      btn.disabled = true;
      const r = x.tur === 'sovga' ? await api('y9.buy', { stok: S.stok, id: x.id, ...adr }) : await api('shop.buy', { stok: S.stok, id: x.id });
      btn.disabled = false;
      if (r.err) return xatoAyt(r);
      xabarnoma(x.tur === 'sovga' ? 'Buyurtma qabul qilindi — Sovg‘alar bo‘limida kuzating' : x.n + ' — sizniki!', 'ok');
      await qayta();
      mount(btn.closest('.coin-ichi'), await QISM.shop(D, qayta));
    };
    const taq = async (x, yech, e) => {
      e.currentTarget.disabled = true;
      const r = await api('shop.equip', { stok: S.stok, [x.cos]: yech ? '' : x.id });
      if (r.err) return xatoAyt(r);
      if (x.cos === 'dk') petLibos(yech ? null : x.id); // Doysecha shu zahoti kiyadi
      await qayta();
      mount(e.target.closest('.coin-ichi'), await QISM.shop(D, qayta));
    };
    // 17.12 (Sultan karta 12): «Doysecha» bo'limi — maskot kiyimlari rasm bilan, alohida
    const DK = (D.uy.shop || []).filter(x => x.cos === 'dk' && x.cur === 't' && !x.ach).map(x => ({ tur: 'bezak', ...x, narx: x.p })).sort((a, b) => a.narx - b.narx);
    const amal = x => {
      if (x.tur === 'sovga') return tugma('Buyurtma', { kichik: true, onclick: e => ol(x, e) });
      if (ega.has(x.id) && x.cos) return taqilgan.has(x.id) ? tugma('Yechish', { kichik: true, tur: 'oq', onclick: e => taq(x, true, e) }) : tugma('Taqish', { kichik: true, tur: 'oq', onclick: e => taq(x, false, e) });
      if (x.left === 0) return h('span.belgi', 'Sotilgan');
      return tugma('Olish', { kichik: true, onclick: e => ol(x, e) });
    };
    return h(
      'div',
      DK.length > 0 &&
        h(
          'section.blok.shop-dk',
          h('h2.h2', 'Doysecha'),
          h('p.kichik', 'Kiyimni olgach «Taqish» bosing — Doysecha darhol kiyadi. Uni ekrandagi Doysechani uzoq bosib ham almashtirasiz.'),
          h(
            'div.shop-dk__panjara',
            ...DK.map(x =>
              h(
                'div.shop-dk__k',
                { class: ega.has(x.id) ? 'shop-dk__k--bor' : '' },
                maskot({ kay: 'salom', libos: x.id, o: 76 }),
                h('strong', x.n),
                x.r && x.r !== 'o' && h('span.rar', { class: RAR[x.r][1] }, RAR[x.r][0]),
                !ega.has(x.id) && narx(x.narx),
                amal(x),
              ),
            ),
          ),
        ),
      h(
        'div.ruyxat.shop-royxat',
        ...L.map(x =>
          h(
            'div.qator.shop-q',
            { class: ega.has(x.id) ? 'shop-q--bor' : '' },
            x.tur === 'sovga' ? h('span.coin-ik', ikon('kubok', { o: 24 })) : belgi(x.ic),
            h(
              'span.qator__matn',
              h('span.qator__nom', x.n, x.r && x.r !== 'o' && h('span.rar', { class: RAR[x.r][1] }, RAR[x.r][0]), x.tur === 'sovga' && h('span.rar.r-s', 'Sovg‘a')),
              h('span.qator__meta', h('span', x.d || ''), x.left != null && x.left > 0 && h('span', 'qoldi: ' + son(x.left)), x.was && h('s', son(x.was))),
            ),
            narx(x.narx),
            amal(x),
          ),
        ),
      ),
      (D.shop.packs || []).length > 0 &&
        h('section.blok', h('h2.h2', 'Coin paketlari'), h('div.ruyxat', ...D.shop.packs.map(p => h('a.qator.shop-q', { href: '/coin/olish' }, h('span.coin-ik', tangaBelgi(26)), h('span.qator__matn', h('span.qator__nom', son(p.n) + ' coin', p.b && h('span.rar.r-e', '+' + p.b + '%')), h('span.qator__meta', h('span', 'Payme yoki Telegram Stars'))), narx(p.p, 'som'), ikon('ong', { o: 18, sinf: 'qator__strelka' }))))),
    );
  },

  // 17.12 (Sultan, do'kon 8 karta): poyga transportlari — rasmli kartalar; olingani «Tanlash», taqilgani hamma poygada
  async transport(D, qayta) {
    const chiz = async el => mount(el.closest('.coin-ichi'), await QISM.transport(D, qayta));
    const amal = async (x, tur, e) => {
      const btn = e.currentTarget;
      if (tur === 'ol' && D.bal < x.p) {
        xabarnoma('Coin yetarli emas: yana ' + son(x.p - D.bal) + ' coin kerak', 'xato');
        return bor('/coin/olish');
      }
      btn.disabled = true;
      const r = tur === 'ol' ? await api('shop.buy', { stok: S.stok, id: x.id }) : await api('shop.equip', { stok: S.stok, ul: tur === 'yech' ? '' : x.id });
      btn.disabled = false;
      if (r.err) return xatoAyt(r);
      // sotib olingach darrov taqiladi — talaba poygada uni ko'rishi uchun
      if (tur === 'ol') await api('shop.equip', { stok: S.stok, ul: x.id });
      xabarnoma(tur === 'ol' ? x.n + ' — sizniki! Poygada shu bilan yurasiz' : tur === 'yech' ? 'O‘yinning o‘z transporti qaytdi' : x.n + ' tanlandi', 'ok');
      await qayta();
      chiz(btn);
    };
    return transportOyna({ own: D.uy.own || [], ul: D.uy.ul || '', amal });
  },

  // Bozor: bezaklarni o'zaro sotish (10% platforma ulushi)
  async bozor(D, qayta) {
    const r = await api('bz.list', { stok: S.stok });
    if (r.err) return xato(r.err);
    const chiz = async el => mount(el.closest('.coin-ichi'), await QISM.bozor(D, qayta));
    const ol = async (x, e) => {
      const q = await api('bz.buy', { stok: S.stok, l: x.l });
      if (q.err) return xatoAyt(q);
      xabarnoma(x.n + ' — sizniki!', 'ok');
      await qayta();
      chiz(e.target);
    };
    const ol_ = async (x, e) => {
      const q = await api('bz.off', { stok: S.stok, l: x.l });
      if (q.err) return xatoAyt(q);
      chiz(e.target);
    };
    const sotiladigan = (D.uy.shop || []).filter(x => (D.uy.own || []).includes(x.id) && x.cos && x.cos !== 'm6');
    const tanla = h('select.kiritma', { 'aria-label': 'Sotiladigan bezak' }, ...sotiladigan.map(x => h('option', { value: x.id }, x.n)));
    const narxI = h('input.kiritma', { type: 'number', min: 10, value: 100, 'aria-label': 'Narx (coin)' });
    const qoy = async e => {
      e.preventDefault();
      const q = await api('bz.put', { stok: S.stok, id: tanla.value, p: Number(narxI.value) });
      if (q.err) return xatoAyt(q);
      xabarnoma('Bozorga qo‘yildi', 'ok');
      chiz(e.target);
    };
    return h(
      'div',
      h('p.kichik.coin-qoida', 'Sotuvchiga narxning 90% i tushadi, 10% — platforma ulushi. Taqilgan bezak sotuvga qo‘yilsa yechiladi.'),
      (r.list || []).length
        ? h('div.ruyxat', ...r.list.map(x => h('div.qator.shop-q', belgi(x.ic), h('span.qator__matn', h('span.qator__nom', x.n, x.r && x.r !== 'o' && h('span.rar', { class: RAR[x.r][1] }, RAR[x.r][0])), h('span.qator__meta', h('span', 'Sotuvchi: ' + (x.who || 'Doyse foydalanuvchisi')))), narx(x.p), x.me ? tugma('Qaytarish', { kichik: true, tur: 'oq', onclick: e => ol_(x, e) }) : tugma('Sotib olish', { kichik: true, onclick: e => ol(x, e) }))))
        : bosh({ ikonka: 'ulash', nom: 'Bozor hozircha bo‘sh', matn: 'Birinchi bo‘lib bezagingizni sotuvga qo‘ying.' }),
      sotiladigan.length > 0 && h('section.blok', h('h2.h2', 'Sotuvga qo‘yish'), h('form.karta.forma-qator', { onsubmit: qoy }, tanla, narxI, tugma('Qo‘yish', { type: 'submit' }))),
    );
  },

  // Auksion: 24 soatlik lotlar, oxirgi 2 daqiqada stavka — muddat uzayadi
  async auksion(D, qayta) {
    const [r, m] = await Promise.all([api('au.list', { stok: S.stok }), api('au.mine', { stok: S.stok })]);
    if (r.err) return xato(r.err);
    const qoldi = t => {
      const s = Math.max(0, Math.floor((t - Date.now()) / 1000));
      return s > 3600 ? Math.floor(s / 3600) + ' soat ' + Math.floor((s % 3600) / 60) + ' daq' : Math.floor(s / 60) + ' daq ' + (s % 60) + ' s';
    };
    const chiz = async el => mount(el.closest('.coin-ichi'), await QISM.auksion(D, qayta));
    const lot = x => {
      const inp = h('input.kiritma.kiritma--kichik', { type: 'number', min: x.min, value: x.min, 'aria-label': 'Stavka (coin)' });
      const st = { leading: 'Siz oldindasiz', outbid: 'Stavkangiz oshirildi', won: 'Yutdingiz', lost: 'Boshqasi yutdi', seller: 'Sizning lotingiz' }[x.my_status];
      return h(
        'div.lot.karta',
        { class: x.doyse ? 'lot--doyse' : '' },
        h('div.lot__bosh', belgi(x.ic), h('div', h('strong', x.n), h('span.kichik', x.doyse ? 'Doyse auksioni' : 'Sotuvchi: ' + (x.who || 'Doyse foydalanuvchisi'))), x.r && x.r !== 'o' && h('span.rar', { class: RAR[x.r][1] }, RAR[x.r][0])),
        h('div.lot__son', h('div', h('span.kichik', x.c ? 'Joriy stavka' : 'Boshlang‘ich'), narx(x.p || x.start)), h('div', h('span.kichik', x.st === 'on' ? 'Tugashiga' : 'Holat'), h('strong', x.st === 'on' ? qoldi(x.ends_at) : 'Yakunlangan'))),
        x.lead && h('p.kichik', 'Oldinda: ' + x.lead + ' · ' + son(x.c) + ' stavka'),
        st && h('p.lot__holat', st),
        // P95: har kartada pastda "Stavka" tugmasi (mumkin bo'lmasa — o'chiq, sababi bilan)
        !(x.st === 'on' && x.my_status !== 'seller' && x.my_status !== 'leading') &&
          h('div.forma-qator.lot__past', tugma(x.st !== 'on' ? 'Yakunlangan' : x.my_status === 'seller' ? 'Sizning lotingiz' : 'Siz oldindasiz', { kichik: true, tur: 'kulrang', disabled: true })),
        x.st === 'on' &&
          x.my_status !== 'seller' &&
          x.my_status !== 'leading' &&
          h(
            'form.forma-qator.lot__past',
            {
              onsubmit: async e => {
                e.preventDefault();
                const q = await api('au.bid', { stok: S.stok, l: x.l, amount: Number(inp.value) });
                if (q.err) return xabarnoma(q.err === 'low' ? `Kamida ${son(q.min)} coin` : ERR[q.err] || 'Stavka qabul qilinmadi', 'xato');
                xabarnoma('Stavka qabul qilindi', 'ok');
                await qayta();
                chiz(e.target);
              },
            },
            inp,
            tugma('Stavka', { type: 'submit', kichik: true }),
          ),
      );
    };
    const tanla = h('select.kiritma', { 'aria-label': 'Auksionga qo‘yiladigan bezak' }, ...(m.can || []).map(x => h('option', { value: x.id }, x.n)));
    const boshI = h('input.kiritma', { type: 'number', min: 10, value: 50, 'aria-label': 'Boshlang‘ich narx' });
    return h(
      'div',
      h('p.kichik.coin-qoida', 'Lot 24 soat turadi. Oxirgi 2 daqiqada stavka qo‘yilsa, vaqt 2 daqiqaga uzayadi. Yutqazgan stavka to‘liq qaytadi.'),
      (r.on || []).length ? h('div.lotlar', ...r.on.map(lot)) : bosh({ ikonka: 'soat', nom: 'Faol lot yo‘q', matn: 'Har hafta Doyse auksioni bo‘ladi. O‘z bezagingizni ham qo‘yishingiz mumkin.' }),
      (m.can || []).length > 0 &&
        h(
          'section.blok',
          h('h2.h2', 'Lot qo‘yish'),
          h(
            'form.karta.forma-qator',
            {
              onsubmit: async e => {
                e.preventDefault();
                const q = await api('au.put', { stok: S.stok, id: tanla.value, start: Number(boshI.value) });
                if (q.err) return xatoAyt(q);
                xabarnoma('Lot qo‘yildi', 'ok');
                chiz(e.target);
              },
            },
            tanla,
            boshI,
            tugma('Qo‘yish', { type: 'submit' }),
          ),
        ),
      (r.ended || []).length > 0 && h('section.blok', h('h2.h2', 'Yakunlanganlar'), h('div.lotlar', ...r.ended.slice(0, 6).map(lot))),
    );
  },

  // Sovg'alar (J11): mavsum poygasi (bosh sovrin + mening o'rnim) va buyurtmalarim
  async sovgalar(D) {
    const s = D.shop.season;
    const bosh_ = (D.shop.items || []).find(x => x.grand);
    const ST = { new: 'Kutilmoqda', done: 'Topshirildi', no: 'Rad etildi (coin qaytdi)' };
    return h(
      'div',
      s
        ? h(
            'section.karta.poyga',
            h('div.poyga__bosh', h('span.coin-ik', ikon('kubok', { o: 26 })), h('div', h('h2.h2', s.name), h('span.kichik', 'Tugaydi: ' + sana(s.until))), !s.staff && h('div.poyga__men', h('strong', s.place ? s.place + '-o‘rin' : '—'), h('span.kichik', son(s.mine) + ' coin topdingiz'))),
            bosh_ && h('p.poyga__sovrin', ikon('yulduz', { o: 18 }), 'Bosh sovrin: ', h('strong', bosh_.n), bosh_.d ? ' — ' + bosh_.d : ''),
            h('p.kichik', 'Mavsumda topilgan coin hisoblanadi (sarflangani ayirilmaydi). Ustoz va adminlar qatnashmaydi.'),
            h('ol.poyga__top', ...(s.top || []).slice(0, 10).map((x, i) => h('li', { class: x.me ? 'men' : '' }, h('span.poyga__o', i + 1), h('span', x.name), h('strong', son(x.yb))))),
          )
        : bosh({ ikonka: 'kubok', nom: 'Mavsum hali boshlanmagan', matn: 'Yangi mavsum ochilganda shu yerda poyga va bosh sovrin chiqadi.' }),
      h(
        'section.blok',
        h('h2.h2', 'Buyurtmalarim'),
        (D.shop.orders || []).length
          ? h('div.ruyxat', ...D.shop.orders.map(o => h('div.qator', h('span.qator__ikon', ikon('kubok', { o: 20 })), h('span.qator__matn', h('span.qator__nom', o.item), h('span.qator__meta', o.ts && h('span', sana(o.ts)), o.m && h('span', o.m))), h('span.belgi', { class: o.st === 'done' ? 'belgi--yashil' : '' }, ST[o.st] || o.st))))
          : bosh({ ikonka: 'kubok', nom: 'Buyurtma yo‘q', matn: 'Sovg‘alarni Shop ro‘yxatida coin evaziga buyurtma qilasiz.', amal: tugma('Shop', { href: '/coin/shop' }) }),
      ),
    );
  },

  // Afsonalar (J13): noyob, epik va afsonaviy bezak olganlar
  async afsonalar() {
    const r = await api('y9.ann', { stok: S.stok });
    const L = (r.list || []).filter(x => x.r !== 'o');
    return L.length
      ? h('div.ruyxat', ...L.map(x => h('div.qator', h('span.qator__ikon', ikon('olov', { o: 20 })), h('span.qator__matn', h('span.qator__nom', x.n), h('span.qator__meta', h('span', x.it), h('span', sana(x.ts)))), h('span.rar', { class: RAR[x.r]?.[1] }, RAR[x.r]?.[0] || ''))))
      : bosh({ ikonka: 'olov', nom: 'Hali afsona yo‘q', matn: 'Noyob yoki afsonaviy bezak olgan birinchi bo‘ling — ismingiz shu yerda va umumiy chatda chiqadi.', amal: tugma('Shop', { href: '/coin/shop' }) });
  },
};

export { skelet };
