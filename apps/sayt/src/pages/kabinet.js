// Shaxsiy kabinet (12.12 G7–G17, H19): profil, natijalar, vazifalar, to'lovlar, bildirishnomalar va sozlamalar — BITTA joyda.
// Kompyuter: chapda kabinet menyusi + o'ngda bo'lim. Telefon: kabinet boshida my.gov uslubidagi qatorlar (ikonka, nom, strelka).
import '../styles/bolimlar.css';
import '../styles/coin.css';
import { h, mount, son, sana } from '../core/dom.js';
import { S, kirganmi, chiqish } from '../core/sessiya.js';
import { api } from '../core/api.js';
import { fanlar } from '../core/malumot.js';
import { petOchiq } from '../ui/pet.js';
import { tugilganOl, tugilganQoy, petStat, petIsm, petIsmQoy, bosqichOl, BOSQICH, kitobXp } from '../ui/pet-xislat.js';
import { maskot } from '../ui/maskot.js';
import { KIYIMLAR } from '../ui/pet.js';
import { tarifBelgi, tarifKod } from '../ui/tarif-belgi.js';
import { yozuv, yozuvQoy } from '../core/yozuv.js';
import { KABINET, kabUrl } from '../ui/nav.js';
import { kunlikMaqsad, MAQSADLAR, maqsadQoy } from '../core/maqsad.js';
import { sarlavha, blok, qator, kirishKerak, progress, bosh, xato, tugma, chiplar, xabarnoma, qadamlar } from '../ui/komponent.js';
import { harflar, tangaBelgi } from '../ui/qobiq.js';
import { ikon } from '../ui/ikon.js';
import { QURUVCHI } from './shaxsiy.js';
import { komp, halqa, ikkiUstun } from '../ui/komp.js';


// 18.12 (Sultan karta 1): Natijalar alohida bo'lim emas — Profilning o'zida, tablarsiz. Eski havolalar shu yerga, kerakli blokka aylantiriladi.
const ESKI_NAT = { '': 'k-nat', reyting: 'k-reyt', statistika: 'k-stat', sertifikat: 'k-sert' };

export default async function kabinet({ p = {}, query }) {
  if (p.bolim === 'natijalar' || p.bolim === 'vazifalar') {
    const id = p.bolim === 'vazifalar' ? 'k-vaz' : ESKI_NAT[query?.get?.('t') || ''] || 'k-nat';
    setTimeout(() => (el => el && (el.closest('section') || el).scrollIntoView({ block: 'start', behavior: 'smooth' }))(document.getElementById(id)), 450);
  }
  const b = KABINET.find(k => k.id === (p.bolim || '')) || KABINET[0];
  const nom = b.id ? b.nom : 'Profil';
  const yol = [{ nom: 'Bosh', url: '/' }, ...(b.id ? [{ nom: 'Profil', url: '/kabinet' }] : [])];
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), kirishKerak('Profil'), qadamlar("Profilda nima bor", [{ rasm: '/rasm/mashq/diagnostika.webp', nom: "Natijalaringiz", izoh: "Qaysi mavzu kuchli, qaysi biri bo'sh" }, { rasm: '/rasm/mashq/aqlli.webp', nom: "Xatolar ustida ishlash", izoh: "Xato savollar alohida jamlanadi" }, { rasm: '/rasm/oyin/gold.webp', nom: "Coin va nishonlar", izoh: "Seriya, reyting va yutuqlar" }])) };
  let ichi;
  try {
    ichi = await (QISM[b.id] || QISM[''])(query);
  } catch (e) {
    console.error(e);
    ichi = xato('srv');
  }
  return {
    title: nom,
    // P87: kabinet menyusi har bo'limda (Umumiy ham) yuqori-chapda; profil kartasi o'ng ustunga
    // 18.12 (Sultan karta 16): kompyuterda ham chap menyu yo'q — telefondagi bilan bir xil bitta sahifa
    // 19.12 (karta 2A, 4A): kompyuterda profil kartasi rangli hero banner ichida
    node: !b.id && komp() ? h('div.sahifa.kabinet', sarlavha({ yol, nom, ichi: await karta() }), h('div.coin-ichi', ichi)) : h('div.sahifa.kabinet', sarlavha({ yol, nom }), h('div.coin-ichi', b.id ? null : await karta(), ichi)),
  };
}

async function karta() {
  const fanNom = new Map(((await fanlar()).fans || []).map(f => [f.id, f.n]));
  const fr = S.uy?.fr || '';
  return h(
    'section.karta.talaba-karta',
    h('span.avatar.avatar--katta', { 'data-fr': fr || null, 'data-tarif': tarifKod() || null }, harflar(S.ism)),
    h('div', h('strong.h2', S.ism, tarifBelgi()), h('p.kichik', S.vip ? 'VIP' : S.premium ? 'Premium' : 'Bepul tarif', S.joriyFan ? ' · ' + (fanNom.get(S.joriyFan) || '') : '')),
    h(
      'ul.talaba-karta__son',
      // 19.12 (karta 4A): har karta o'z rangida (ts--*), raqamlar sanab chiqadi, to'g'ri javob — halqa (kompyuterda)
      h('li.ts--olov', ikon('olov', { o: 18 }), h('strong', { 'data-sanoq': '' }, son(S.seriya || 0)), h('span.kichik', 'kun seriya')),
      // U33 (13.12): coin tepada bor — o'rniga to'g'ri javob foizi
      h('li.ts--aniq', komp() && S.aniq != null ? halqa(S.aniq, { o: 56, rang: '#0F172A', sinf: 'ts__halqa' }) : ikon('tasdiq', { o: 18 }), h('strong', S.aniq == null ? '—' : S.aniq + '%'), h('span.kichik', "to'g'ri javob")),
      h('li.ts--xp', ikon('yulduz', { o: 18 }), h('strong', { 'data-sanoq': '' }, son(S.xp || 0)), h('span.kichik', 'tajriba')),
      // P85: adashgan "0" o'rniga doim 4-karta — reyting o'rni
      h('li.ts--orin', h('a', { href: '#k-reyt', style: 'display:contents' }, ikon('kubok', { o: 18 }), h('strong', S.orin ? son(S.orin) + '-o\u2018rin' : 'Test ishlang'), h('span.kichik', "Reyting o'rni"))),
    ),
  );
}

// P94: liga belgisi ostida keyingi ligagacha progress
function ligaYol(r, st) {
  if (!r.next) return r.name ? h('span.kichik', 'Eng yuqori liga') : null;
  const xp = +(st.score ?? st.xp ?? 0),
    past = +(r.at || 0),
    yuqori = +r.next.at || 1;
  return h('div.liga-yol', progress(Math.max(0, Math.min(xp, yuqori) - past), Math.max(1, yuqori - past), { nom: 'Keyingi ligagacha' }), h('span.kichik', `${r.next.name} ligasigacha ${son(Math.max(0, yuqori - xp)).replace(/ /g, '\u00a0')}\u00a0ball`));
}

// 19.12 (karta 6A): kompyuterda liga — katta medal + Bronza → Kumush → Oltin → Olmos yo'li
const LIGALAR = [
  ['Bronza', '#D6283A'],
  ['Kumush', '#94a3b8'],
  ['Oltin', '#FFC800'],
  ['Olmos', '#0F172A'],
];
function ligaKarta(r, st) {
  const nom = r.name || 'Bronza';
  const L = LIGALAR.some(([n]) => n === nom) ? LIGALAR : [[nom, '#D6283A'], ...LIGALAR];
  const i = L.findIndex(([n]) => n === nom);
  const xp = +(st.score ?? st.xp ?? 0);
  const qoldi = r.next ? Math.max(0, +r.next.at - xp) : 0;
  return h(
    'div.kv-liga',
    { style: { '--lr': L[i][1] } },
    h('div.kv-liga__medal', h('span', ikon('kubok', { o: 40 })), h('strong', nom)),
    h(
      'div.kv-liga__ong',
      h('span.kichik', 'Liga'),
      h('strong.kv-liga__nom', nom + ' liga'),
      h('ol.kv-liga__yol', ...L.map(([n, c], j) => h('li', { class: j < i ? 'otdi' : j === i ? 'shu' : '', style: { '--c': c } }, h('i'), h('span', n)))),
      r.next ? ligaYol(r, st) : h('span.kichik', 'Eng yuqori liga'),
      r.next && h('p.kv-liga__qoldi', h('strong', { 'data-sanoq': '' }, son(qoldi)), ' ball qoldi — ', r.next.name),
    ),
  );
}

// P5 (16.12): haftalik guruh ligasi (Dars guruhi yoki do'stlar) — guruh bo'lmasa blok umuman chiqmaydi; a'zolikni server tekshiradi
async function guruhLigasi() {
  const ol = id => api('liga.hafta', { token: S.token, stok: S.stok, ...(id ? { id } : {}) });
  const r = await ol();
  if (!r.ok || !r.guruhlar?.length) return null;
  const joy = h('div');
  // 19.12 (karta 8A): kompyuterda tepada top-3 podium (oltin/kumush/bronza), pastda qolganlar
  const podium = L =>
    h(
      'div.kv-podium',
      ...[L[1], L[0], L[2]].map((x, j) =>
        x ? h('div.kv-podium__o', { class: ['kumush', 'oltin', 'bronza'][j] + (x.men ? ' men' : '') }, h('span.avatar.avatar--katta', harflar(x.nom)), h('strong', x.nom), h('span', son(x.xp) + ' XP'), h('div.kv-podium__ust', h('b', x.orin))) : h('div.kv-podium__o.bosh'),
      ),
    );
  const chiz = d =>
    komp() && d.list.length >= 2
      ? mount(joy, podium(d.list), d.list.length > 3 && h('ol.ruyxat.reyting', ...d.list.slice(3).map(x => h('li.qator', { class: x.men ? 'faol' : '', 'aria-current': x.men ? 'true' : null }, h('span.reyting__orin', x.orin), h('span.avatar', harflar(x.nom)), h('span.qator__matn', h('span.qator__nom', x.nom, !!x.men && h('span.belgi', 'Siz'))), h('strong', son(x.xp) + ' XP')))))
      : mount(
      joy,
      h('ol.ruyxat.reyting', ...d.list.map(x => h('li.qator', { class: x.men ? 'faol' : '', 'aria-current': x.men ? 'true' : null }, h('span.reyting__orin', x.orin), h('span.qator__matn', h('span.qator__nom', x.nom, !!x.men && h('span.belgi', 'Siz'))), h('strong', son(x.xp) + ' XP')))),
    );
  chiz(r);
  let oxirgi = r.id;
  const tanla = async id => {
    oxirgi = id;
    const d = await ol(id);
    if (oxirgi !== id) return; // tez-tez bosilganda eski javob yangisini bosmasin
    d.ok ? chiz(d) : xabarnoma('Yuklanmadi, qayta urinib ko‘ring', 'xato');
  };
  return blok(
    r.guruhlar.length > 1 ? 'Haftalik guruh ligasi' : 'Haftalik liga: ' + r.guruhlar[0].nom,
    { id: 'k-gl' },
    r.guruhlar.length > 1 && chiplar(r.guruhlar, r.id, tanla, { nom: 'Guruh' }),
    joy,
  );
}

// 18.12 (Sultan karta 1–2): Yutuqlar · Statistika · Reyting · Sertifikat — tab emas, ketma-ket bloklar
async function natijaBloklar() {
  const [st, sert, liga] = await Promise.all([
    S.stok ? api('me.stats', { stok: S.stok }) : { err: 'stok' },
    import('./sertifikat.js').then(m => m.sertNatijaBlok()).catch(() => null),
    guruhLigasi().catch(() => null),
  ]);
  const bor_ = !st.err;
  const r = (bor_ && st.rank) || {};
  const vid = (nom, qiymat, ...q) => h('div.vidjet', h('span.kichik', nom), h('strong.h2', qiymat), ...q);
  return [
    blok(
      'Natijalar',
      { id: 'k-nat' },
      bor_
        ? h(
            'div.vidjetlar',
            komp() ? ligaKarta(r, st) : vid('Liga', r.name || '—', ligaYol(r, st)),
            // fan bo'yicha o'rin yuqoridagi kartada bor — takrorlanmaydi
            st.gplace > 0 && vid("Guruhdagi o'rin", st.gplace + '-o‘rin'),
            vid('Haftalik XP', son(st.wk || 0)),
          )
        : bosh({ ikonka: 'grafik', nom: 'Hali fan bo‘yicha natija yo‘q', matn: 'Istalgan fandan mashq qiling — natijalar shu yerda chiqadi.', amal: tugma('Fanlar', { href: '/fanlar' }) }),
    ),
    bor_ &&
      blok(
        'Statistika',
        { id: 'k-stat' },
        komp()
          ? statKarta(st)
          : h('div.vidjetlar', vid('Javoblar', son(st.total || 0)), vid("To'g'ri", son(st.correct || 0)), vid('Eng uzun seriya', son(st.best || 0) + ' kun')),
      ),
    sert && blok('Sertifikat', { id: 'k-sert' }, sert),
    liga && h('div', { id: 'k-reyt' }, liga),
    !liga && h('span', { id: 'k-reyt' }),
    bor_ &&
      ((st.badges || []).length
        ? blok('Nishonlar', { id: 'k-nish' }, komp() ? nishonlar(st) : h('div.chiplar', ...st.badges.map(x => h('span.chip', x.name))))
        : bosh({ ikonka: 'kubok', nom: 'Hali nishon yo‘q', matn: 'Birinchi to‘g‘ri javob — birinchi nishon.', amal: tugma('Mashq qilish', { href: '/sertifikat' }) })),
  ].filter(Boolean);
}

// 19.12 (karta 7A): statistika — to'g'ri/xato halqasi + sanab chiquvchi raqamlar
function statKarta(st) {
  const jami = +st.total || 0,
    tog = +st.correct || 0;
  const f = jami ? Math.round((tog / jami) * 100) : 0;
  const s = (nom, q, rang, ik) => h('div.kv-stat__s', { style: { '--sr': rang } }, h('span.kv-stat__ik', ikon(ik, { o: 20 })), h('strong', { 'data-sanoq': '' }, q), h('span.kichik', nom));
  return h(
    'div.kv-stat',
    h('div.kv-stat__halqa', halqa(f, { o: 132, rang: '#FFC800' }), h('div', h('strong', "To'g'ri javoblar"), h('span.kichik', son(tog) + ' / ' + son(jami)), h('div.kv-stat__leg', h('span.ok', "to'g'ri"), h('span.xa', 'xato')))),
    h('div.kv-stat__sonlar', s('Javoblar', son(jami), '#0F172A', 'vazifa'), s("To'g'ri", son(tog), '#FFC800', 'tasdiq'), s('Xato', son(Math.max(0, jami - tog)), '#D6283A', 'xato'), s('Eng uzun seriya', son(st.best || 0) + ' kun', '#D6283A', 'olov')),
  );
}

// 19.12 (karta 9A): nishonlar — yaltiroq medallar; olinmaganlari kulrang qulf va «yana N» yo'li bilan
const NISHON_YOL = [
  ['Birinchi javob', 'total', 1, '🎯'],
  ['100 ta javob', 'total', 100, '💯'],
  ['500 ta javob', 'total', 500, '📚'],
  ['1000 ta javob', 'total', 1000, '🏛'],
  ['7 kunlik streak', 'best', 7, '🔥'],
  ['30 kunlik streak', 'best', 30, '⚡'],
  ['100 kunlik streak', 'best', 100, '👑'],
];
function nishonlar(st) {
  const bor = (st.badges || []).map(x => x.name);
  const toza = n => String(n).replace(/^[^\p{L}\p{N}]+/u, '').trim().toLowerCase();
  const olingan = new Set(bor.map(toza));
  const qulf = NISHON_YOL.filter(([n]) => !olingan.has(n.toLowerCase()));
  const RANG = ['#FFC800', '#D6283A', '#0F172A'];
  return h(
    'div.kv-nishon',
    ...bor.map((n, i) => {
      const em = (String(n).match(/^\p{Extended_Pictographic}\S*/u) || [])[0] || NISHON_YOL.find(([x]) => x.toLowerCase() === toza(n))?.[3] || '🏅';
      return h('div.kv-nishon__m', { style: { '--nr': RANG[i % RANG.length] } }, h('span.kv-nishon__d', em), h('strong', String(n).replace(/^\p{Extended_Pictographic}\S*\s*/u, '')));
    }),
    ...qulf.map(([n, k, son_, em]) => h('div.kv-nishon__m.qulf', h('span.kv-nishon__d', em, h('i', ikon('qulf', { o: 14 }))), h('strong', n), h('span.kichik', 'yana ' + son(Math.max(1, son_ - (+st[k] || 0))) + (k === 'best' ? ' kun' : ' javob')))),
  );
}

const QISM = {
  // Umumiy (G10): bugungi maqsad + yaqin vazifalar; telefonda kabinet bo'limlari ro'yxati (H19)
  async ''() {
    const maqsad = kunlikMaqsad(),
      bugun = S.uy?.streak?.today || 0;
    let vaz = null;
    try {
      vaz = await QURUVCHI.vazifalar();
    } catch {
      vaz = null;
    }
    if (vaz?.classList?.contains('ruyxat')) [...vaz.children].slice(3).forEach(x => x.remove());
    // 19.12 (karta 5A): kompyuterda bo'limlar — 4 ta rangli plitka, ichida qisqa holat
    const kp = komp();
    const IZOH = { tolovlar: S.vip ? 'VIP tarif' : S.premium ? 'Premium tarif' : 'Bepul tarif', sozlamalar: 'Doysecha, yozuv, maqsad' };
    const bolimlar = h('section.blok.k-bolimlar', h('h2.h3', 'Profil bo‘limlari'), h('div.ruyxat', ...KABINET.slice(1).map(k => qator({ url: kabUrl(k), nom: k.nom, ikonka: k.ikon, izoh: kp ? IZOH[k.id] : undefined })), qator({ url: '/dars?k=guruhlar', nom: 'Guruhlarim', ikonka: 'odamlar', izoh: kp ? 'Guruhlar va reyting' : undefined }), qator({ url: '/sertifikat/giper', nom: 'Tayyorlov dasturi', ikonka: 'kalendar', izoh: kp ? 'GIPER · 27 kun' : undefined })));
    const maqsadK = h(
        'section.karta.blok.k-maqsad',
        h('h2.h3', 'Bugungi maqsad'),
        kp ? h('div.k-maqsad__halqa', halqa((Math.min(bugun, maqsad) / maqsad) * 100, { o: 120, rang: '#ffc800', matn: `${bugun}/${maqsad}` })) : null,
        progress(Math.min(bugun, maqsad), maqsad, { nom: 'Kunlik maqsad' }),
        // P86: maqsaddan oshsa — "bajarildi" + maqsadni oshirish
        bugun >= maqsad ? h('p.kichik.maqsad-ok', `Maqsad bajarildi ✓ · ${bugun} / ${maqsad} savol`) : h('p.kichik', `${bugun} / ${maqsad} savol`),
        bugun < maqsad
          ? tugma('Davom etish', { href: '/sertifikat', kichik: true })
          : tugma(`Maqsadni ${maqsad + 10} ga oshirish`, {
              tur: 'oq',
              kichik: true,
              onclick: () => {
                maqsadQoy(maqsad + 10);
                location.reload();
              },
            }),
      );
    const birga = petOchiq() ? birgaKarta() : null;
    const vazB = blok('Yaqin vazifalar', { id: 'k-vaz', barchasi: '/dars' }, vaz || bosh({ ikonka: 'vazifa', nom: "Vazifa yo'q" }));
    const nat = await natijaBloklar();
    // 19.12 (karta 3A): kompyuterda o'ngda yopishqoq yon panel — maqsad, Doysecha, vazifalar
    if (kp) return h('div', ikkiUstun([bolimlar, ...nat], [maqsadK, birga, vazB].filter(Boolean)));
    return h(
      'div',
      bolimlar,
      maqsadK,
      birga,
      vazB,
      ...nat,
      // U32 (13.12): «Mening fanlarim/guruhlarim/Yaratganlarim» Fanlar, Dars, Studiyada bor — bu yerdan olib tashlandi
    );
  },
  // S42 (12.12): o'quvchi vazifalari Dars bo'limida yashaydi — Kabinetda faqat havola
  vazifalar: () => bosh({ ikonka: 'vazifa', nom: 'Vazifalar Dars bo‘limida', matn: 'Ustoz topshiriqlari, muddatlar va hafta tasmasi — bir joyda.', amal: tugma('Darsga o‘tish', { href: '/dars' }) }),
  tolovlar: () => QURUVCHI.tolovlar(),
  bildirishnomalar: () => QURUVCHI.bildirishnomalar(),
  // Sozlamalar (G14, J5, G13): bitta sahifa
  async sozlamalar() {
    const [nf, mq] = await Promise.all([S.stok ? api('y9.ntf', { stok: S.stok }) : { err: 1 }, import('./musiqam.js')]);
    const kalit = (nom, izoh, yoq, ozgar) => {
      const i = h('input', { type: 'checkbox', role: 'switch', checked: yoq || null, onchange: () => ozgar(i.checked, i) });
      return h('label.qator.kalit', h('span.qator__matn', h('span.qator__nom', nom), izoh && h('span.qator__meta', h('span', izoh))), i);
    };
    const ochir = async () => {
      if (!confirm('Hisobni o‘chirish so‘rovi yuborilsinmi? Admin 3 kun ichida bog‘lanadi.')) return;
      const r = await api('mur.send', { token: S.token, t: "Hisobimni o'chirish so'rovi (Sozlamalar)" });
      xabarnoma(r.ok ? 'So‘rov yuborildi' : 'Yuborilmadi, keyinroq urinib ko‘ring', r.ok ? '' : 'xato');
    };
    return h(
      'div',
      blok(
        'Ko‘rinish',
        { id: 's-tema' },
        // 17.12 (Sultan karta): Doysecha petini butunlay o'chirish
        h('div.ruyxat', kalit('Doysecha', 'Ekrandagi yordamchi pet', petOchiq(), v => petOchiq(v))),
      ),
      // 18.12 (karta 19): foydalanuvchi Doysechaga o'zi ism qo'yadi
      blok('Doysechaning ismi', { id: 's-ism', izoh: 'Pet gaplarida va menyuda shu ism chiqadi (16 harfgacha)' }, ismTanlov()),
      // 17.12 (Sultan karta 14): tug'ilgan kun ixtiyoriy — o'sha kuni Doysecha tabriklaydi va sovg'a coin beradi
      kirganmi() ? blok('Tug‘ilgan kun', { id: 's-tk', izoh: 'Ixtiyoriy. O‘sha kuni Doysecha tabriklaydi va sovg‘a coin beradi (sana kiritilgandan 30 kun keyin)' }, tugilganTanlov()) : null,
      blok('Kunlik maqsad', { id: 's-maqsad', izoh: 'Har kuni nechta savol ishlaysiz? Bosh sahifadagi halqa shunga qarab to‘ladi' }, h('div', chiplar(MAQSADLAR.map(n => ({ id: String(n), nom: n + ' savol' })), String(kunlikMaqsad()), v => maqsadQoy(+v), { nom: 'Kunlik maqsad' }))),
      blok('Yozuv', { id: 's-yoz', izoh: 'Butun sayt matni tanlangan yozuvda ko‘rinadi' }, h('div', { 'data-lotin': '' }, chiplar([{ id: 'lotin', nom: 'Lotin' }, { id: 'kiril', nom: 'Кирилл' }], yozuv(), v => yozuvQoy(v), { nom: 'Yozuv' }))),
      // 16.12 (Sultan kartasi 18): o'z musiqam — Sozlamalar ichida (mp3 yuklash + YouTube havola)
      kirganmi() ? blok('Musiqam', { id: 's-mus', izoh: 'Doskadagi o‘yinlarda chalinadi: mp3 yuklang yoki YouTube havolasini qo‘ying' }, mq.musiqam()) : null,
      blok(
        'Bildirishnomalar',
        { id: 's-bil' },
        h(
          'div.ruyxat',
          kalit('Saytda', 'Chat, vazifa va natija belgisi', true, () => 0),
          kalit('Chat xabarlari Telegram botga', 'Saytda bo‘lmaganingizda', !nf.err && nf.on, async (v, i) => {
            const r = await api('y9.ntf', { stok: S.stok, on: v ? 1 : 0 });
            if (r.err) {
              i.checked = !v;
              xabarnoma('Saqlanmadi', 'xato');
            } else xabarnoma(v ? 'Yoqildi' : 'O‘chirildi');
          }),
        ),
      ),
      blok(
        'Hisob',
        { id: 's-his' },
        h(
          'div.ruyxat',
          qator({ url: 'https://t.me/doyse_uz_bot', nom: 'Telegram va telefon', izoh: 'Botda /start bosib hisobni ulang', ikonka: 'telegram', yangiOyna: true }),
          qator({ url: '/maxfiylik', nom: 'Maxfiylik siyosati', ikonka: 'maqola' }),
          qator({ url: '/shartlar', nom: 'Foydalanish shartlari', ikonka: 'maqola' }),
          qator({ url: '/tariflar', nom: 'Tariflar', ikonka: 'yulduz' }),
          qator({ nom: 'Hisobni o‘chirish so‘rovi', izoh: 'Admin bilan bog‘lanadi', ikonka: 'xato', onclick: ochir }),
        ),
      ),
      tugma('Chiqish', { tur: 'oq', ikonka: 'chiqish', onclick: () => chiqish() }),
    );
  },
};

// 17.12: tug'ilgan kun tanlovi (oy + kun), yil so'ralmaydi
const OYLAR = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
function ismTanlov() {
  const k = h('input.kiritma', { type: 'text', maxlength: 16, placeholder: 'Doysecha', value: petIsm() === 'Doysecha' ? '' : petIsm(), 'aria-label': 'Doysechaning ismi' });
  k.onchange = () => {
    const ism = petIsmQoy(k.value);
    xabarnoma(`Endi ismi: ${ism} 📁`);
  };
  return h('div.s-ism', k);
}

// 18.12 (karta 25): Profil — «Doysecha bilan birga»: birga o'tgan vaqt, bosqich, ochilgan kiyimlar, yutuqlar
function birgaKarta() {
  const st = petStat();
  const b = bosqichOl();
  const kel = BOSQICH[b];
  const xp = (Number(S.xp) || 0) + kitobXp();
  const soat = Math.floor(st.daq / 60);
  const vaqt = soat ? `${soat} soat ${st.daq % 60} daq` : `${st.daq} daq`;
  const own = (S.uy?.own || []).filter(x => /^dk_/.test(x)).length;
  const kiyim = KIYIMLAR.filter(k => k.seriya && (S.seriya || 0) >= k.seriya).length + own;
  const yutuq = [st.kitob >= 7 && '📚 Kitobxon', st.taymer >= 5 && '⏱ Diqqat ustasi', st.savol >= 10 && '🔐 Sirli savollar', st.ovqat >= 10 && '🍎 G‘amxo‘r', st.silash >= 20 && '🤗 Mehribon', st.daq >= 600 && '🕰 10 soat birga'].filter(Boolean);
  const sat = (s, n) => h('div.k-birga__s', h('strong', String(s)), h('span', n));
  return h(
    'section.karta.blok.k-birga',
    h('div.k-birga__bosh', maskot({ kay: 'quvonch', o: 72, sodda: true, bosqich: b, libos: (() => { try { return JSON.parse(localStorage.getItem('dy_pet') || '{}').libos; } catch { return null; } })() }), h('div', h('h2.h3', `${petIsm()} bilan birga`), h('p.kichik', `${b}-bosqich · ${BOSQICH[b - 1].nom}`), kel ? progress(xp - BOSQICH[b - 1].xp, kel.xp - BOSQICH[b - 1].xp, { nom: 'Keyingi bosqich' }) : h('p.kichik', 'Eng yuqori bosqich ✨'))),
    h('div.k-birga__sonlar', sat(vaqt, 'birga'), sat(st.kitob, 'kitob'), sat(st.taymer, 'taymer'), sat(kiyim, 'kiyim')),
    yutuq.length ? h('div.k-birga__yutuq', ...yutuq.map(y => h('span.chip', y))) : h('p.kichik', 'Yutuqlar: kitob ber, taymer bilan o‘qi'),
  );
}

function tugilganTanlov() {
  const [o0, k0] = (tugilganOl() || '-').split('-');
  const oy = h('select.kiritma', { 'aria-label': 'Oy' }, h('option', { value: '' }, 'Oy'), ...OYLAR.map((n, i) => h('option', { value: String(i + 1).padStart(2, '0'), selected: o0 === String(i + 1).padStart(2, '0') || null }, n)));
  const kun = h('select.kiritma', { 'aria-label': 'Kun' }, h('option', { value: '' }, 'Kun'), ...Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')).map(d => h('option', { value: d, selected: k0 === d || null }, String(+d))));
  const saqla = async () => {
    if (!!oy.value !== !!kun.value) return;
    const r = await tugilganQoy(oy.value ? oy.value + '-' + kun.value : '');
    xabarnoma(r.ok ? (oy.value ? 'Saqlandi 🎂' : 'O‘chirildi') : 'Saqlanmadi', r.ok ? '' : 'xato');
  };
  oy.onchange = saqla;
  kun.onchange = saqla;
  return h('div.s-tk', oy, kun);
}
