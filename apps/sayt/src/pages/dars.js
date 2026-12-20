// Dars (L1–L25, J14): kod bilan kirish tepada; guruh a'zosiga ichki tablar Bugun · Notes · Reyting · Guruh (L8),
// bir nechta guruh bo'lsa almashtirgich chiplar (L14); guruhsizga — qanday ishlaydi, ochiq guruhlar, bepul sinab ko'rish (M17).
import '@fontsource-variable/fredoka/wght.css';
import { h, sana } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { songgiQosh } from '../core/malumot.js';
import { api } from '../core/api.js';
import { blok, qator, kirishKerak, bosh, tugma, bolimBosh } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { formatKartalar } from '../ui/formatlar.js';
import { kodForma } from './kod.js';
import { qrTugma } from '../core/qr.js';
import { vazifaUrl } from './dosye.js';
import GIPER from '../data/sert-giper.json';
import { komp, fanMuqova, darsTur, GURUH_RANG, ustMatn } from '../ui/komp.js';
import './dars.css';
import '../styles/bahor.css';


// S41 (12.12): 3 ta katta plitka olib tashlandi — Bugun kartasi, kod maydoni va vazifalar to'g'ridan-to'g'ri sahifada.
const HAFTA = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

/** S43 + U22 (13.12): Du–Ya hafta tasmasi — kun ostida belgi; bosilsa o'sha kun ro'yxati. Hafta bo'sh bo'lsa ko'rinmaydi. */
function haftaTasma(vazifalar, bugunDars) {
  const d0 = new Date();
  const dush = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - ((d0.getDay() + 6) % 7));
  const K = HAFTA.map((n, i) => {
    const d = new Date(dush.getFullYear(), dush.getMonth(), dush.getDate() + i);
    const ertasi = d.getTime() + 864e5;
    const bugun = d.toDateString() === d0.toDateString();
    return { n, d, bugun, dars: bugun && bugunDars, V: vazifalar.filter(t => t.until >= d.getTime() && t.until < ertasi) };
  });
  if (!K.some(k => k.dars || k.V.length)) return null;
  const ruyxat = h('div.dars-hafta__ruyxat');
  const ochi = k => {
    ruyxat.replaceChildren(
      ...(k.dars ? [qator({ url: '/dars', nom: 'Bugungi dars', ikonka: 'dars', rang: '#0E7C66' })] : []),
      ...k.V.map(t => qator({ url: t.mine ? '/dars' : vazifaUrl(t.gid), nom: t.title, izoh: (t.mine ? 'Siz bergan · ' : '') + 'muddat ' + sana(t.until), ikonka: 'vazifa' })),
    );
    ruyxat.hidden = !ruyxat.childElementCount;
  };
  const kunlar = K.map(k =>
    h(
      'li',
      { class: [k.bugun ? 'bugun' : '', k.d < d0 && !k.bugun ? 'otgan' : ''].join(' ') },
      h(
        'button',
        { type: 'button', disabled: !(k.dars || k.V.length), 'aria-label': `${k.n} ${k.d.getDate()}: ${k.V.length} ta vazifa`, onclick: e => (e.currentTarget.closest('ol').querySelectorAll('button').forEach(b => b.classList.remove('tanlangan')), e.currentTarget.classList.add('tanlangan'), ochi(k)) },
        h('span', k.n),
        h('strong', String(k.d.getDate())),
        h('span.dars-hafta__nuqta', k.dars ? h('i.dars') : null, k.V.length ? h('i.vaz') : null),
      ),
    ),
  );
  ruyxat.hidden = true;
  return h('section.karta.dars-hafta', { 'aria-label': 'Shu hafta' }, h('ol', kunlar), ruyxat);
}

/** S52 (12.12): vazifa kartasi — ustoz, savollar soni, muddat (1 kun qolsa qizil). */
export function vazifaKarta(t, url) {
  const qoldi = (t.until - Date.now()) / 864e5;
  // U24 (13.12): o'zingiz bergan topshiriq — «Siz bergan · guruh · N bajardi»
  if (t.mine)
    return h(
      'a.karta.vz-karta.vz-karta--mening',
      { href: '/dars?rol=ustoz' },
      h('span.vz-karta__bosh', h('strong', t.title), h('span.belgi', 'Siz bergan')),
      h('span.kichik', [t.cls, (t.done || 0) + ' kishi bajardi'].filter(Boolean).join(' · ')),
      h('span.vz-karta__muddat', qoldi <= 0 ? 'Muddat o‘tdi' : 'Muddat: ' + sana(t.until)),
    );
  return h(
    'a.karta.vz-karta',
    { href: url, class: qoldi <= 1 ? 'yaqin' : '' },
    h('span.vz-karta__bosh', h('strong', t.title), t.best != null ? h('span.belgi.belgi--ok', t.best + '%') : null),
    h('span.kichik', [t.by && t.by !== 'Shtab' ? t.by : null, t.nq ? t.nq + ' savol' : null].filter(Boolean).join(' · ') || 'Ustoz topshirig‘i'),
    h('span.vz-karta__muddat', qoldi <= 0 ? 'Muddat o‘tdi' : qoldi <= 1 ? 'Ertagacha · ' + sana(t.until) : 'Muddat: ' + sana(t.until)),
  );
}

export default async function dars({ p, query }) {
  songgiQosh({ nom: 'Dars', url: '/dars', ikonka: 'dars' });
  const bolim = p.bolim || '';
  // Manba: A+ guruh (web.aplus → dars.home), Doyse sinflari (web.cls.my), ustoz topshiriqlari (web.gt.my), ustoz darslari (web.dars.list)
  const [ap, cls, gt, dl] = kirganmi()
    ? await Promise.all([api('web.aplus', { token: S.token, x: 'dars.home' }), api('web.cls.my', { token: S.token }), api('web.gt.my', { token: S.token }), api('web.dars.list', { token: S.token })])
    : [{}, {}, {}, {}];
  const aplus = ap.ok && ap.student ? ap : null;
  const sinflar = cls.ok ? cls.list || [] : [];
  const ustozG = ap.ok ? ap.teacher || [] : [];
  const darslarim = dl?.ok ? dl.les || [] : [];
  const vazifalar = (gt.list || []).filter(t => t.open !== 0);
  // S56 (12.12): Dars rol bo'yicha; ikkalasi bo'lsa — almashtirgich
  const ustozmi = ustozG.length > 0 || darslarim.length > 0;
  const oquvchimi = !!aplus || sinflar.length > 0 || vazifalar.length > 0;
  // 17.12 (Sultan 19A, 38B): «O'quvchi sifatida / Ustoz sahifasi» almashtirgichi yo'q — talaba qismi tepada, ustoz bloklari sahifa pastida
  // 18.12 (Sultan: «kreativ, kattaroq, chiroyli»): sariq banner (maskotsiz — ekranda pet bor, Sultan 15:37), 6 katak, alohida QR tugmasi («Kodsiz o'ynash» olindi — talaba chalg'imasin, Sultan 15:38)
  const forma = kodForma();
  const soni = h('span.dars-kod__soni', { hidden: true });
  const kod = h(
    'section.dars-kod.dars-kod--vau',
    ...['⚖️', '🎓', '📚', '⭐'].map((b, i) => h('span.dars-kod__belgi', { class: 'dars-kod__belgi--' + (i + 1), 'aria-hidden': 'true' }, b)),
    // 19.12 (Sultan): kompyuterda brend ranglari + Gemini rasmi
    h('img.dars-kod__rasm', { src: '/rasm/bezak/dars.webp', alt: '', 'aria-hidden': 'true', loading: 'lazy', width: 220, height: 220 }),
    h('div.dars-kod__bosh', h('h2.dars-kod__nom', 'Darsga qo‘shil!'), soni),
    forma,
  );
  // 18.12 16:17 (Sultan): «necha kishi darsda» — faqat haqiqiy son (ochiq jonli xonalar), 0 bo'lsa ko'rinmaydi
  api('web.live.soni', {})
    .then(r => {
      const n = Number(r?.n) || 0;
      if (n > 0) {
        soni.textContent = '🔥 ' + n.toLocaleString('ru-RU') + ' kishi hozir darsda';
        soni.hidden = false;
      }
    })
    .catch(() => {});
  // 18.12 15:51 (Sultan): sarlavha markazda, QR skaner «Kirish»dan oldin va ko'zga tashlanadigan
  forma.insertBefore(h('div.dars-kod__tugmalar', qrTugma(forma.qoy, forma.fokus)), forma.querySelector('button[type=submit]'));

  // S44 (12.12): barcha guruhlarim bitta joyda — A+ va Doyse, o'quvchi yoki ustoz sifatida
  // 17A (komp-vau): kompyuterda har guruh o'z rangida va a'zolar soni bilan
  const K = komp();
  const gR = i => (K ? GURUH_RANG[i % GURUH_RANG.length] : null);
  const aSoni = g => Number(g?.members ?? g?.n ?? g?.soni ?? g?.count) || null;
  const guruhlarim = [
    ...(aplus?.student?.group?.name ? [qator({ url: '/dars/guruh', nom: aplus.student.group.name, izoh: 'A+ Huquq · o‘quvchi', ikonka: 'odamlar', rang: '#0E7C66', soni: K ? aSoni(aplus.student.group) : null })] : []),
    ...sinflar.map(c => qator({ url: '/dars', nom: c.nom, izoh: [c.ustoz, 'o‘quvchi'].filter(Boolean).join(' · '), ikonka: 'odamlar' })),
    ...ustozG.map(g => qator({ url: '/ustoz/aplus/' + g.id, nom: g.name, izoh: 'A+ Huquq · ustoz', ikonka: 'ustoz', rang: '#0E7C66', soni: K ? aSoni(g) : null })),
  ].map((el, i) => {
    const r = gR(i);
    if (r) {
      el.classList.add('kv-guruh');
      el.style.setProperty('--gr', r);
      el.style.setProperty('--gt', ustMatn(r));
      el.querySelector('.qator__ikon')?.style.setProperty('--r', r);
    }
    return el;
  });
  // 16A (komp-vau): kompyuterda Darslarim — fan rangidagi muqovali grid
  const dlKarta = l =>
    h(
      'div.kv-dl',
      h('a.kv-dl__bosh', { href: '/studiya/dars/' + l.id }, fanMuqova((l.set || l.fk || '').split('-')[0], darsTur(l)), h('strong', l.nm), h('small', [l.fanN, (l.sg || []).length + ' qadam'].filter(Boolean).join(' · '))),
      tugma('Doskada boshlash', { kichik: true, ikonka: 'oyna', href: '/studiya/dars/' + l.id + '/efir' }),
    );

  // ustoz bloklari (avvalgi «Ustoz sahifasi»)
  const ustozQism = kirganmi() && ustozmi ? [
      ustozG.length ? blok('Mening guruhlarim', { id: 'd-mg', izoh: 'Siz olib boradigan guruhlar' }, h('div.ruyxat', ...ustozG.map(g => qator({ url: '/ustoz/aplus/' + g.id, nom: g.name, izoh: 'A+ Huquq · qarzdorlar, eslatish, materiallar', ikonka: 'ustoz', rang: '#0E7C66' })))) : null,
      blok(
        'Darslarim',
        { id: 'd-dl', barchasi: '/studiya?t=ishlar' },
        darslarim.length
          ? K
            ? h('div.kv-dl-grid', ...darslarim.slice(0, 6).map(dlKarta))
            : h('div.ruyxat', ...darslarim.slice(0, 6).map(l => h('div.qator.dl-qator', h('span.qator__matn', h('strong', l.nm), h('small', [l.fanN, (l.sg || []).length + ' qadam'].filter(Boolean).join(' · '))), tugma('Doskada boshlash', { kichik: true, ikonka: 'oyna', href: '/studiya/dars/' + l.id + '/efir' }))))
          : bosh({ ikonka: 'studiya', nom: 'Hali dars yo‘q', amal: tugma('Dars yaratish', { href: '/studiya' }) }),
      ),
    ] : [];
  let ichi;
  if (!kirganmi()) {
    ichi = [kirishKerak('Guruh darslari va topshiriqlar'), guruhsiz(ap.join, true)];
  } else if (!aplus && !sinflar.length && !vazifalar.length) {
    ichi = ustozmi ? [] : [guruhsiz(ap.join)];
  } else {
    // 18.12 (Sultan karta 12): Bugun · Notes · Reyting tablari yo'q — hammasi bitta sahifada pastma-past
    const mod = await import('./dars-azo.js');
    const ol = async b => [await mod.default({ bolim: b, aplus, sinflar, vazifalar })].flat().filter(Boolean);
    const guruhda = bolim === 'guruh';
    const [mazmun, notes, reyting] = await Promise.all([ol(guruhda ? 'guruh' : ''), guruhda ? [] : ol('notes'), guruhda ? [] : ol('reyting')]);
    // reyting hali bo'lmasa bo'sh blok ko'rsatilmaydi
    const reytingB = reyting.filter(x => x.matches?.('section.blok'));
    // Q25 (12.12): tepada bitta «Bugun» kartasi, kod maydoni darhol uning ostida
    const bugunK = mazmun[0]?.classList?.contains('bugun-karta') ? mazmun.shift() : null;
    ichi = [bugunK, haftaTasma(vazifalar, aplus?.student?.is_today), ...mazmun, ...notes.filter(x => !x.querySelector?.('.bosh-holat')), ...reytingB];
    if (bolim === 'notes' || bolim === 'reyting') setTimeout(() => document.getElementById(bolim === 'notes' ? 'dn' : 'dr')?.closest('section')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 400);
  }

  // 17.12 03:30 (Sultan karta): telefonda Dars = kod + bugungi dars + vazifalar; guruhlar va dastur Profil → «Guruhlarim» (/dars?k=guruhlar)
  const faqatGuruh = query?.get?.('k') === 'guruhlar';
  return {
    title: faqatGuruh ? 'Guruhlarim' : 'Dars',
    desc: "Guruh darslari, ustoz topshiriqlari, seminar va jonli o'yinlar.",
    node: h(
      'div.sahifa',
      { class: faqatGuruh ? 'dars--guruhlar' : 'dars--asosiy' },
      faqatGuruh && h('h1.h1.dars-guruh-nom', 'Guruhlarim'),
      bolimBosh({
        nom: 'Dars',
        izoh: 'A+ guruh, repetitor va seminar darslari',
        qidiruv: 'Mavzu yoki topshiriq qidiring',
      }),
      ...(!faqatGuruh && !aplus?.student && !ustozmi ? [bahorPlitka(), formatKartalar({ sarlavha: 'A+ sertifikat darslari' })] : []),
      kod, // 39A: kod bilan kirish eng tepada
      ...[ichi].flat(),
      ...ustozQism,
      kirganmi() && guruhlarim.length ? blok('Guruhlarim', { id: 'd-gl', izoh: guruhlarim.length + ' ta guruh' }, h('div.ruyxat', ...guruhlarim)) : null,
      // 13.12 (Sultan: «GIPERni Dars tabiga o'tkaz») — Sertifikatdan ko'chirildi
      blok('Tayyorlov dasturi', { id: 'd-giper' }, h('div.ruyxat', qator({ url: '/sertifikat/giper', nom: 'GIPER dasturi', izoh: GIPER.length + ' kunlik tayyorlov', ikonka: 'kalendar', rang: '#C99400' }))),
    ),
  };
}

// 20.12 (Sultan): A+ BAHOR 2027 sotuvi — Dars tabining eng tepasida (A+ guruhida bo'lmaganlarga)
const bahorPlitka = () =>
  h('a.bh-plitka', { href: '/bahor' }, h('img.bh-plitka__belgi', { src: '/rasm/bezak/bahor.webp', alt: '', 'aria-hidden': 'true', width: 64, height: 64, decoding: 'async' }), h('span.bh-plitka__matn', h('small', 'Sotuv ochildi'), h('strong', 'A+ BAHOR 2027'), h('span', 'Bepul test · 5 daqiqa')), ikon('strelka', { o: 20, sinf: 'bh-plitka__str' }));

/** M17 + U25 (13.12): guruhsiz yoki mehmon — qadamlar bir qatorda, ochiq guruhlar; mehmonga «Bepul sinab ko'rish» yo'q (kirish yetarli). */
function guruhsiz(join, mehmon = false) {
  const ochiq = join?.status === 'open' ? join.groups || [] : [];
  const yozil = '/dars/yozilish';
  return [
    h('p.dars-qadam-qator.kichik', 'Guruhni tanlang → yoziling, ustoz tasdiqlaydi → har kuni dars va topshiriq.'),
    blok(
      'Ochiq guruhlar',
      { id: 'd-och', izoh: join?.status === 'pending' ? 'Arizangiz ko‘rib chiqilmoqda' : null },
      ochiq.length
        ? h('div.ruyxat', ...ochiq.map(g => qator({ url: yozil + '?g=' + g.id, nom: g.name, izoh: [g.teacher_name, g.members && g.members + ' a’zo'].filter(Boolean).join(' · '), ikonka: 'odamlar', rang: '#0E7C66' })))
        : h('div.karta.qator-amal', h('p', "Guruhlar ro'yxati va yozilish shartlari."), tugma("Guruhlarni ko'rish", { href: yozil, ikonka: 'odamlar' })),
    ),
    mehmon ? null : blok("Bepul sinab ko'rish", { id: 'd-sin' }, h('div.karta.qator-amal', h('p', 'Guruhga yozilmasdan: kunlik test — har kuni bepul.'), tugma('Boshlash', { tur: 'oq', href: '/sertifikat/kunlik' }))),
  ];
}
