// Shaxsiy sahifalar: vazifalar, bildirishnomalar, to'lovlar, sozlamalar, ustoz, tariflar, maqolalar.
import { vazifaUrl } from './dosye.js';
import '../styles/bolimlar.css';
import { sana, h, son } from '../core/dom.js';
import { S, kirganmi, chiqish } from '../core/sessiya.js';
import { api, apiGet } from '../core/api.js';
import { statistika } from '../core/malumot.js';
import { sarlavha, blok, qator, kirishKerak, bosh, tugma, xato, xabarnoma } from '../ui/komponent.js';
import { tashqiOch, telegramdami } from '../core/tg.js';
import { tolovgaOt } from '../core/tolov.js';

const NOM = {
  vazifalar: 'Vazifalar',
  bildirishnomalar: 'Bildirishnomalar',
  tolovlar: "To'lovlar va hamyon",
  sozlamalar: 'Sozlamalar',
  tariflar: 'Tariflar',
  maqolalar: 'Foydali maqolalar',
};
const OCHIQ = new Set(['tariflar', 'maqolalar']);

export default async function shaxsiy({ sahifa }) {
  const nom = NOM[sahifa];
  const yol = [{ nom: 'Bosh', url: '/' }];
  const ramka = (...k) => ({ title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), ...k) });
  if (!OCHIQ.has(sahifa) && !kirganmi()) return ramka(kirishKerak(nom));
  return ramka(await (QURUVCHI[sahifa] || (() => bosh({ nom })))());
}

// 12.12 (Sultan, S1–S11): Stripe — Visa/Mastercard bilan avtomatik yangilanadigan obuna (Payme/Click yonida).
// Checkout Stripe sahifasida ochiladi (mini appda — tashqi brauzerda); bekor qilish shu yerda, muddat oxirigacha ishlaydi.
const MUD = { m: 'Oylik', q: '3 oylik', y: 'Yillik' };
async function stripeBlok() {
  const st = await api('stripe.holat', { stok: S.stok });
  if (!st.ok || !st.on) return null;
  const q = new URLSearchParams(location.search).get('stripe');
  if (q === 'ok') xabarnoma("Obuna ulandi. Premium bir necha soniyada ochiladi", 'ok');
  if (q === 'bekor') xabarnoma("To'lov bekor qilindi");
  const ol = async (tarif, plan) => {
    const r = await api('stripe.new', { stok: S.stok, tarif, plan, site: 1 });
    if (r.url) return telegramdami() ? tashqiOch(r.url) : location.assign(r.url);
    xabarnoma(r.err === 'bor' ? 'Sizda bu obuna allaqachon bor' : r.err === 'tgonly' ? 'VIP uchun Telegram bilan kiring' : "To'lov ochilmadi, qayta urinib ko'ring", 'xato');
  };
  const amal = (a, tarif) => async () => {
    if (a === 'stripe.bekor' && !confirm('Obunani bekor qilasizmi? To‘langan muddat oxirigacha ishlaydi.')) return;
    const r = await api(a, { stok: S.stok, tarif });
    if (r.ok) location.reload();
    else xabarnoma("Bajarilmadi, qayta urinib ko'ring", 'xato');
  };
  const bor = new Set(st.subs.map(x => x.tarif));
  const NOMT = t => (t === 'vip' ? 'VIP' : 'Premium');
  const HAR = { m: 'har oy', q: 'har 3 oyda', y: 'har yili' };
  return blok(
    'Kartadan avtomatik obuna',
    { id: 't-stripe' },
    h('p.kichik', 'Visa yoki Mastercard. To‘lov har davr oxirida o‘zi yechiladi, istalgan payt bekor qilasiz.' + (st.trial ? ' Birinchi ' + st.trial + ' kun bepul.' : '')),
    ...st.subs.map(x =>
      h(
        'div.ruyxat',
        qator({
          nom: NOMT(x.tarif) + ' · ' + MUD[x.k],
          ikonka: 'hamyon',
          belgi: x.cancel ? 'Bekor qilingan' : x.st === 'trialing' ? 'Bepul sinov' : 'Faol',
          izoh: x.cancel ? sana(x.end) + ' gacha ishlaydi' : 'Keyingi to‘lov: ' + sana(x.end),
        }),
        x.cancel
          ? tugma('Qayta yoqish', { tur: 'oq', kichik: true, onclick: amal('stripe.davom', x.tarif) })
          : tugma('Obunani bekor qilish', { tur: 'oq', kichik: true, onclick: amal('stripe.bekor', x.tarif) }),
      ),
    ),
    ...['premium', 'vip']
      .filter(t => !bor.has(t))
      .map(t =>
        h(
          'div.ruyxat',
          ...['m', 'q', 'y'].map(k =>
            qator({ nom: NOMT(t) + ' · ' + MUD[k], izoh: son(st.narx[t][k]) + " so'm, " + HAR[k], ikonka: t === 'vip' ? 'kubok' : 'yulduz', onclick: () => ol(t, k) }),
          ),
        ),
      ),
  );
}

export const QURUVCHI = {
  async vazifalar() {
    // Doyse sinf topshiriqlari (web.gt.my) + A+ guruh topshiriqlari (web.aplus → dars.extra). Muddati yaqinlari birinchi, bajarilgani oxirida.
    const [gt, ap] = await Promise.all([api('web.gt.my', { token: S.token }), api('web.aplus', { token: S.token, x: 'dars.extra' })]);
    const L = [
      ...(gt.list || []).filter(t => !t.mine).map(t => ({ nom: t.title, url: vazifaUrl(t.gid), n: t.n, muddat: t.until, tayyor: t.best != null, guruh: t.cls })),
      ...(ap.tasks || []).map(t => ({ nom: t.title, url: '/dars', n: t.question_count, muddat: t.due_at && Date.parse(t.due_at), tayyor: !!t.done, guruh: 'A+' })),
    ].sort((a, b) => a.tayyor - b.tayyor || (a.muddat || 9e15) - (b.muddat || 9e15));
    if (!L.length) return bosh({ ikonka: 'vazifa', nom: "Vazifa yo'q", matn: "Ustoz topshiriq bersa, shu yerda ko'rinadi.", amal: tugma("Dars bo'limi", { href: '/dars', tur: 'oq' }) });
    const kech = v => v.muddat && v.muddat < Date.now() && !v.tayyor;
    return h('div.ruyxat', ...L.map(v => qator({ url: v.url, nom: v.nom, izoh: [v.guruh, v.n && v.n + ' savol', v.muddat && 'muddat: ' + sana(v.muddat)].filter(Boolean).join(' · '), ikonka: 'vazifa', belgi: v.tayyor ? 'Bajarildi' : kech(v) ? 'Qarz' : null })));
  },
  bildirishnomalar() {
    return bosh({ ikonka: 'qongiroq', nom: "Yangi xabar yo'q", matn: 'Dars, vazifa va natijalar haqidagi xabarlar shu yerda va Telegram botda.' });
  },
  async tolovlar() {
    // Talaba uchun: sub.status (tarif holati va rejalar) + pay.new (to'lov havolasi). pay.list — faqat admin.
    const st = S.stok ? await api('sub.status', { stok: S.stok }) : { err: 'nofan' };
    const reja = st.plans || [];
    const tolov = async (plan, method) => {
      const r = await api('pay.new', { stok: S.stok, plan, method, site: 1 });
      if (r.url) return tolovgaOt(r);
      else xabarnoma(r.err === 'tgonly' ? 'Bu usul faqat Telegram ilovasida' : "To'lov ochilmadi, qayta urinib ko'ring", 'xato');
    };
    const kartaBlok = S.stok ? await stripeBlok() : null;
    // 13.12 (Sultan poll): Payme + kartaga o'tkazma — karta raqami va chek rasmi (pay.receipt), ustoz/admin tasdiqlaydi
    const kartaJoy = h('div');
    const kartaOch = p => {
      const xb = h('p.kichik', { role: 'status' });
      const fayl = h('input', { type: 'file', accept: 'image/*', hidden: true });
      fayl.onchange = async () => {
        const f = fayl.files?.[0];
        if (!f) return;
        if (f.size > 1.3e6) return (xb.textContent = 'Rasm juda katta (1,3 MB gacha). Skrinshot yuboring.');
        xb.textContent = 'Yuborilmoqda…';
        const img = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(f); });
        const r = await api('pay.receipt', { stok: S.stok, plan: p.k, img });
        xb.textContent = r.ok ? 'Chek qabul qilindi. Tasdiqlangach Premium ochiladi va botga xabar keladi.' : r.err === 'img' ? 'Rasm o‘qilmadi, boshqa rasm yuboring.' : r.err === 'big' ? 'Rasm juda katta.' : "Yuborilmadi, qayta urinib ko'ring";
      };
      kartaJoy.replaceChildren(
        h('section.karta', h('h3.h3', 'Karta orqali to‘lov'), h('p', String(p.manual).replace(/\s*So[‘'’`]ng shu yerda[\s\S]*$/, '')), tugma('Chek rasmini yuborish', { onclick: () => fayl.click() }), fayl, xb),
      );
      kartaJoy.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    const usullar = Object.entries(st.methods || {}).filter(([k, v]) => v && k !== 'manual' && k !== 'stars').map(([k]) => k);
    // 18.12 (sotuv tahlili): Tariflar → «Tanlash» ?tarif=vip|premium olib keladi. Avval VIP bu sahifada umuman yo'q edi
    // (faqat bot orqali sotilardi). VIP — web.vip.buy (Payme), Premiumni o'z ichiga oladi.
    const qs = new URLSearchParams(location.search);
    const tanlov = qs.get('tarif');
    if (qs.get('paid')) xabarnoma('To‘lov qabul qilinsa, tarif bir necha daqiqada ochiladi va botga xabar keladi.', 'ok');
    const vipNarx = st.err ? 0 : (await statistika().catch(() => ({}))).p?.v || 0;
    const vipOl = async () => {
      const r = await api('web.vip.buy', { token: S.token, method: 'payme' });
      if (r.url) return tolovgaOt(r);
      xabarnoma(r.err === 'slow' ? 'Biroz kutib, qayta urinib ko‘ring' : "To'lov ochilmadi, qayta urinib ko'ring", 'xato');
    };
    const vipBlok =
      !st.err && vipNarx && usullar.includes('payme')
        ? blok(
            S.vip ? 'VIP faol' : 'VIP olish',
            { id: 't-vip' },
            h(
              'div.tariflar',
              h(
                'section.karta.tarif',
                { 'data-asosiy': tanlov === 'vip' ? '' : null },
                h('h3.h3', 'VIP · 30 kun'),
                h('strong.h2', son(vipNarx) + " so'm"),
                h('span.kichik', 'Premiumdagi hammasi + ustoz bilan guruh darslari'),
                h('div.qator-amal', tugma(S.vip ? 'Uzaytirish' : 'Payme', { tur: 'sariq', kichik: true, onclick: vipOl })),
              ),
            ),
          )
        : null;
    if (tanlov) setTimeout(() => document.getElementById(tanlov === 'vip' ? 't-vip' : 't-reja')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50);
    return h(
      'div',
      h(
        'div.vidjetlar',
        h('div.vidjet', h('span.kichik', 'Coin'), h('strong.h2', son(S.tanga || 0))),
        h('div.vidjet', h('span.kichik', 'Tarif'), h('strong.h2', S.vip ? 'VIP' : S.premium ? 'Premium' : 'Bepul'), st.until && h('span.kichik', 'gacha: ' + sana(st.until))),
      ),
      st.err === 'nofan'
        ? bosh({ ikonka: 'hamyon', nom: 'Ma’lumot yuklanmadi', matn: 'Birozdan keyin qayta urinib ko‘ring.', amal: tugma('Qayta urinish', { onclick: () => location.reload() }) })
        : st.err
          ? xato(st.err)
          : blok(
              // P89 (12.12): faol Premium — «Uzaytirish · N kun qoldi»
              st.on && st.until ? 'Uzaytirish · ' + Math.max(0, Math.ceil((st.until - Date.now()) / 864e5)) + ' kun qoldi' : 'Premium olish',
              { id: 't-reja' },
              h(
                'div.tariflar',
                ...reja.map(p =>
                  h(
                    'section.karta.tarif',
                    h('h3.h3', p.k === 'y' ? 'Yillik' : p.k === 'q' ? '3 oylik' : 'Oylik'),
                    h('strong.h2', son(p.price) + " so'm"),
                    p.perMonth && h('span.kichik', 'oyiga ' + son(p.perMonth) + " so'm"),
                    // P90: to'lov tugmalari — sariq asosiy
                    h('div.qator-amal', ...usullar.map((m, j) => tugma(m === 'payme' ? 'Payme' : m === 'click' ? 'Click' : m, { tur: j === 0 ? 'sariq' : 'oq', kichik: true, onclick: () => tolov(p.k, m) })), st.methods?.manual && p.manual ? tugma('Karta orqali', { tur: 'oq', kichik: true, onclick: () => kartaOch(p) }) : null),
                  ),
                ),
              ),
            ),
      kartaJoy,
      vipBlok,
      kartaBlok,
      // P88 (12.12): to'lovlar tarixi (chek)
      !st.err &&
        blok(
          'To‘lovlar tarixi',
          { id: 't-tarix' },
          st.hist?.length
            ? h(
                'div.ruyxat',
                ...st.hist.map(x =>
                  h(
                    'div.qator.tolov-q',
                    h('span.qator__matn', h('strong', son(x.amount) + ' so‘m · ' + (x.days ? x.days + ' kun' : 'Premium')), h('small', [sana(x.done || x.ts), String(x.method || '').replace(/^./, c => c.toUpperCase()), 'Chek №' + x.id].join(' · '))),
                    h('span.belgi' + (x.status === 'paid' ? '.belgi--yashil' : ''), { paid: 'To‘langan', pending: 'Tekshiruvda', cancel: 'Bekor qilingan', refund: 'Qaytarilgan' }[x.status] || x.status),
                  ),
                ),
              )
            : bosh({ ikonka: 'coin', nom: 'Hali to‘lov yo‘q', amal: tugma('Tariflar', { href: '/tariflar', kichik: true }) }),
        ),
    );
  },
  sozlamalar() {
    return h(
      'div',
      blok('Hisob', { id: 's-his' }, h('div.ruyxat', qator({ url: '/kabinet', nom: 'Profilim', ikonka: 'profil' }), qator({ url: '/maxfiylik', nom: 'Maxfiylik siyosati', ikonka: 'maqola' }), qator({ url: '/shartlar', nom: 'Foydalanish shartlari', ikonka: 'maqola' }))),
      tugma('Chiqish', { tur: 'oq', ikonka: 'chiqish', onclick: () => chiqish() }),
    );
  },
  async tariflar() {
    // stats.p: { m (oylik Premium), y (yillik), v (VIP oylik), trial } — so'mda
    const s = await statistika();
    const pr = s.p || {};
    const T = [
      { nom: 'Bepul', narx: null, L: ['Barcha fanlar va mavzular', "O'yinlar va mashqlar", 'Kunlik test'] },
      { nom: 'Premium', narx: pr.m, yil: pr.y, L: ['AI ustoz va AI generator', 'Cheksiz sinov imtihonlari', 'Batafsil statistika'] },
      { nom: 'VIP', narx: pr.v, L: ['Premiumdagi hammasi', 'Ustoz bilan guruh darslari', 'Natija kafolati'] },
    ];
    // P75 (12.12): bitta «Tariflar» sahifasi — Premium, A+ guruh darslari va kurslar narxlari yonma-yon
    const [gr, ak] = await Promise.all([
      kirganmi() ? api('web.aplus', { token: S.token, x: 'dars.home' }).catch(() => null) : null,
      apiGet('ak', {}, { ttl: 600_000 }).catch(() => null),
    ]);
    const G = gr?.join?.groups || [];
    const gNarx = G.flatMap(g => (g.options || []).map(o => o.price_uzs)).filter(Boolean);
    const K = (Array.isArray(ak?.kurslar) ? ak.kurslar : Object.values(ak?.kurslar || {})).filter(k => k && !k.hidden && k.tayyor !== false && k.tayyor !== 0);
    const st = S.premium && kirganmi() ? await api('sub.status', { stok: S.stok }).catch(() => null) : null;
    const qoldi = st?.until ? Math.max(0, Math.ceil((st.until - Date.now()) / 864e5)) : null;
    const kartalar = h(
      'div.tariflar',
      ...T.map((t, i) =>
        h(
          'section.karta.tarif',
          { 'data-asosiy': i === 1 ? '' : null },
          h('h2.h3', t.nom),
          h('strong.h2', t.narx ? son(t.narx) + " so'm" : i ? '—' : "0 so'm"),
          h('span.kichik', i ? 'oyiga' : 'doim bepul'),
          t.yil > 0 && h('span.kichik', 'Yillik: ' + son(t.yil) + " so'm"),
          h('ul', ...t.L.map(x => h('li', x))),
          i > 0 &&
            tugma(i === 1 && S.premium ? 'Uzaytirish' + (qoldi != null ? ' · ' + qoldi + ' kun qoldi' : '') : 'Tanlash', {
              href: kirganmi() ? '/kabinet/tolovlar?tarif=' + t.nom.toLowerCase() : '/kirish?qayt=' + encodeURIComponent('/kabinet/tolovlar?tarif=' + t.nom.toLowerCase()), // 18.12: kirgach to'g'ri to'lovga
              tur: i === 1 ? 'sariq' : 'oq',
              keng: true,
            }),
        ),
      ),
    );
    return h(
      'div',
      blok('Obuna', { id: 'tr-o' }, kartalar),
      blok(
        'A+ guruh darslari',
        { id: 'tr-g', izoh: 'Ustoz bilan jonli guruh, vazifalar va sertifikat formatidagi testlar. To‘lov alohida.' },
        h(
          'div.ruyxat',
          G.length
            ? G.map(g => qator({ url: '/dars/yozilish?g=' + g.id, nom: g.name, izoh: [g.teacher_name, (g.options || []).map(o => o.price_uzs).filter(Boolean).length ? son(Math.min(...g.options.map(o => o.price_uzs).filter(Boolean))) + ' so‘mdan' : null].filter(Boolean).join(' · '), ikonka: 'odamlar' }))
            : qator({ url: '/dars/yozilish', nom: 'Guruhlar ro‘yxati', izoh: gNarx.length ? son(Math.min(...gNarx)) + ' so‘mdan' : 'ochiq guruhlar va narxlar', ikonka: 'odamlar' }),
        ),
      ),
      blok(
        'Kurslar',
        { id: 'tr-k', izoh: 'Har kurs alohida sotib olinadi (Payme). Narx kurs sahifasida.' },
        h('div.ruyxat', ...(K.length ? K.slice(0, 8).map(k => qator({ url: '/kurslar/' + k.kod, nom: k.nom, izoh: k.davomiylik || '', ikonka: 'fanlar' })) : [qator({ url: '/kurslar', nom: 'Barcha kurslar', ikonka: 'fanlar' })])),
      ),
    );
  },
  maqolalar() {
    return bosh({ ikonka: 'maqola', nom: 'Maqolalar tez orada', matn: "Qonun moddalari bo'yicha qisqa va aniq maqolalar shu yerda bo'ladi." });
  },
};
