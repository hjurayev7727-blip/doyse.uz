// Ustoz kabineti (11.12.2026, Sultan qarori «Ustozga kerakli qismi saytga»): eski /panel va #/sinf o'rniga — v21-A uslubida.
// /ustoz — ko'rib chiqish navbati, ko'rsatkichlar, guruhlar, asboblar, ustoz profili;
// /ustoz/guruh/:id/:bolim? — A'zolar · Topshiriqlar · Jurnal · Sozlamalar; /sinf/:kod — talaba havola orqali guruhga qo'shiladi.
// To'lovlar, yangiliklar va ustozni tasdiqlash admin.doyse.uz da qoladi. API o'zgarmaydi: web.ust.me|set, web.cls.*.
import '../styles/bolimlar.css';
import './imtihon.css';
import { h, mount, sana } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { fanlar } from '../core/malumot.js';
import { sarlavha, blok, bosh, tugma, qator, xato, kirishKerak } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { ushlab } from '../core/harakat.js';

const YOL = [{ nom: 'Ustoz kabineti', url: '/ustoz' }];
const XATO = { nom: 'Nom kamida 3 harf bo‘lsin', fan: 'Fanni tanlang', lim: 'Bepul chegaraga yetdingiz: VIP bilan ko‘proq guruh va talaba', slow: 'Juda tez. Birozdan keyin urinib ko‘ring', gid: 'O‘yin topilmadi', until: 'Muddat 10 daqiqadan 31 kungacha bo‘lsin', max: 'Bitta guruhda 40 tadan ko‘p topshiriq bo‘lmaydi', kod: 'Havola eskirgan yoki guruh yopilgan', own: 'Bu sizning guruhingiz', full: 'Guruh to‘lgan', fio: 'Ism-familiyangizni to‘liq yozing', name: 'Ism-familiyani to‘liq yozing (masalan, Aliyev Vali)' };
const xm = e => XATO[e] || xatoMatni(e);
const havola = kod => location.origin + '/sinf/' + kod;
const sahifa = (nom, izoh, ...ichi) => ({ title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom, izoh }), ...ichi) });
const ozgarish = (matn, tur = 'ok') => h('p.kiritma-izoh', { 'data-holat': tur, role: 'status' }, matn);

export default async function ustoz({ p, path }) {
  if (path.startsWith('/sinf/')) return qoshilish(p.kod);
  if (!kirganmi()) return sahifa('Ustoz kabineti', null, kirishKerak('Ustoz kabineti'));
  // P11 (12.12): A+ guruhlari (MAGIC, GIPER...) ham shu bitta Ustoz kabinetida
  if (p.ag) return aplusGuruh(p.ag);
  const [me, ap] = await Promise.all([api('web.ust.me', { token: S.token }), api('web.aplus', { token: S.token, x: 'dars.home' }).catch(() => ({}))]);
  const apG = ap?.ok ? ap.teacher || [] : [];
  if (me.err) return sahifa('Ustoz kabineti', null, xato(me.err, () => bor(path, { qayta: true })));
  if (!me.ust && apG.length) return aplusKabinet(apG);
  if (!me.ust) return sahifa('Ustoz kabineti', null, bosh({ ikonka: 'ustoz', nom: 'Ustoz kabineti yopiq', matn: 'Guruh ochish uchun ustoz maqomi kerak. Administrator tasdiqlagach kabinet shu yerda ochiladi.', amal: tugma('Yordam', { href: '/yordam', tur: 'oq' }) }));
  if (me.ust.holat === 'blok') return sahifa('Ustoz kabineti', null, bosh({ ikonka: 'qulf', nom: 'Kabinet to‘xtatilgan', matn: 'Batafsil ma’lumot uchun administratorga yozing.', amal: tugma('Yordam', { href: '/yordam', tur: 'oq' }) }));
  if (p.id) {
    const c = me.cls.find(x => x.id === p.id);
    if (!c) return sahifa('Guruh topilmadi', null, bosh({ ikonka: 'odamlar', nom: 'Guruh topilmadi', matn: 'Guruh o‘chirilgan yoki sizga tegishli emas.', amal: tugma('Kabinetga qaytish', { href: '/ustoz', tur: 'oq' }) }));
    return guruh(c, p.bolim || 'azolar', me);
  }
  return kabinet(me, apG);
}

/* ---------- kabinet ---------- */
async function kabinet(me, apG = []) {
  const L = me.cls || [];
  const faol = L.filter(c => c.on);
  const azo = faol.reduce((a, c) => a + (c.n || 0), 0);
  const vaz = faol.reduce((a, c) => a + (c.t || 0), 0);
  const ort = faol.filter(c => c.avg != null);
  const avg = ort.length ? Math.round(ort.reduce((a, c) => a + c.avg, 0) / ort.length) : null;
  // Ko'rib chiqish navbati (Bosun reel darsi): diqqat talab qiladigan ishlar bitta joyda, har birida aniq amal
  const navbat = [
    ...(me.ust.holat === 'kut' ? [{ nom: 'Ustoz maqomi tasdiq kutmoqda', izoh: 'Premium tugagan: guruhlar saqlanadi, tasdiqdan keyin ochiladi', url: '/tariflar', ikonka: 'soat' }] : []),
    ...faol.filter(c => !c.n).map(c => ({ nom: c.nom + ': hali a’zo yo‘q', izoh: 'Havolani talabalarga yuboring', url: '/ustoz/guruh/' + c.id, ikonka: 'odamlar' })),
    ...faol.filter(c => c.n && !c.t).map(c => ({ nom: c.nom + ': faol topshiriq yo‘q', izoh: 'Yangi topshiriq bering', url: '/ustoz/guruh/' + c.id + '/topshiriqlar', ikonka: 'vazifa' })),
    ...faol.filter(c => c.avg != null && c.avg < 50).map(c => ({ nom: c.nom + ': o‘rtacha ' + c.avg + '%', izoh: 'Jurnalda kim orqada qolganini ko‘ring', url: '/ustoz/guruh/' + c.id + '/jurnal', ikonka: 'grafik' })),
  ];
  const forma = h('div');
  const yangiGuruh = tugma('Yangi guruh', { ikonka: 'qosh', onclick: () => guruhForma(forma, me) });
  return {
    title: 'Ustoz kabineti',
    node: h(
      'div.sahifa',
      sarlavha({ nom: 'Ustoz kabineti', izoh: me.ust.ism + (me.vip ? ' · VIP' : ''), amal: yangiGuruh }),
      h('div.jl-kp', h('div.karta', h('strong', faol.length + apG.length), h('span', 'faol guruh')), h('div.karta', h('strong', azo), h('span', 'talaba')), h('div.karta', h('strong', vaz), h('span', 'faol topshiriq')), h('div.karta', h('strong', avg == null ? '—' : avg + '%'), h('span', 'o‘rtacha ball'))),
      me.lim && h('p.kichik', `Bepul chegara: ${me.lim.cls} ta guruh, jami ${me.lim.stud} ta talaba.`),
      forma,
      navbat.length > 0 && blok('Ko‘rib chiqish', { id: 'u-nav', izoh: navbat.length + ' ta ish diqqat talab qiladi' }, h('div.ruyxat', navbat.map(x => qator(x)))),
      apG.length > 0 && aplusBlok(apG),
      blok(
        'Guruhlarim',
        { id: 'u-gur' },
        L.length
          ? h('div.ruyxat', L.map(c => qator({ url: '/ustoz/guruh/' + c.id, nom: c.nom, izoh: [c.n + ' a’zo', c.t ? c.t + ' faol topshiriq' : '', c.avg != null ? 'o‘rtacha ' + c.avg + '%' : '', c.on ? '' : 'yopilgan'].filter(Boolean).join(' · '), ikonka: 'odamlar', qulf: !c.on })))
          : bosh({ ikonka: 'odamlar', nom: 'Hali guruh yo‘q', matn: 'Guruh oching, havolani talabalarga yuboring va topshiriq bering.', amal: tugma('Yangi guruh', { onclick: () => guruhForma(forma, me) }) }),
      ),
      blok(
        'Darsda ishlatish',
        { id: 'u-asb' },
        h(
          'div.ruyxat',
          qator({ url: '/studiya/darslar', nom: 'Darslarim va doska', izoh: 'Darsni proyektorda olib boring, telefon pult bo‘ladi', ikonka: 'oyna' }),
          qator({ url: '/jonli/yangi', nom: 'Jonli o‘yin', izoh: 'PIN bilan butun sinf bir vaqtda o‘ynaydi', ikonka: 'oyinlar' }),
          qator({ url: '/studiya/natija', nom: 'Dars natijalari', izoh: 'O‘tkazilgan darslar bo‘yicha hisobot', ikonka: 'grafik' }),
          qator({ url: '/studiya', nom: 'Studiya', izoh: 'Test, kartochka, kazus va dars yaratish', ikonka: 'studiya' }),
        ),
      ),
      blok('Ustoz profili', { id: 'u-prof', izoh: 'Talabalar shu ism va ish joyini ko‘radi' }, profilForma(me.ust)),
    ),
  };
}

async function guruhForma(joy, me) {
  const f = await fanlar();
  const nom = h('input.kiritma', { id: 'g-nom', maxlength: 60, placeholder: 'Masalan, 3-kurs JH guruhi', autocomplete: 'off' });
  const fan = h('select.kiritma', { id: 'g-fan' }, h('option', { value: '' }, 'Fanni tanlang'), (f.fans || []).map(x => h('option', { value: x.id }, x.n || x.nom || x.name)));
  const izoh = h('div');
  const yubor = tugma('Guruh ochish', {
    type: 'submit',
  });
  const forma = h(
    'form.karta.u-forma',
    {
      onsubmit: async e => {
        e.preventDefault();
        yubor.disabled = true;
        const r = await api('web.cls.new', { token: S.token, nom: nom.value.trim(), fan: fan.value });
        yubor.disabled = false;
        if (r.err) return mount(izoh, ozgarish(xm(r.err), 'xato'));
        bor('/ustoz/guruh/' + r.cls.id);
      },
    },
    h('h2.h3', 'Yangi guruh'),
    h('div.maydon', h('label', { for: 'g-nom' }, 'Guruh nomi'), nom),
    h('div.maydon', h('label', { for: 'g-fan' }, 'Fan'), fan),
    izoh,
    h('div.qator-amal', yubor, tugma('Bekor qilish', { tur: 'oq', onclick: () => mount(joy) })),
  );
  mount(joy, forma);
  nom.focus();
  void me;
}

function profilForma(u) {
  const ism = h('input.kiritma', { id: 'u-ism', maxlength: 60, value: u.ism || '', autocomplete: 'name' });
  const ish = h('input.kiritma', { id: 'u-ish', maxlength: 120, value: u.ish || '', placeholder: 'Masalan, TDYU, jinoyat huquqi kafedrasi' });
  const izoh = h('div');
  return h(
    'form.karta.u-forma',
    {
      onsubmit: async e => {
        e.preventDefault();
        const r = await api('web.ust.set', { token: S.token, ism: ism.value.trim(), ish: ish.value.trim() });
        mount(izoh, r.err ? ozgarish(xm(r.err), 'xato') : ozgarish('Saqlandi'));
      },
    },
    h('div.maydon', h('label', { for: 'u-ism' }, 'Ism-familiya'), ism),
    h('div.maydon', h('label', { for: 'u-ish' }, 'Ish joyi'), ish),
    izoh,
    tugma('Saqlash', { type: 'submit', tur: 'oq' }),
  );
}

/* ---------- bitta guruh ---------- */
const TAB = [
  ['azolar', 'A’zolar'],
  ['topshiriqlar', 'Topshiriqlar'],
  ['jurnal', 'Jurnal'],
  ['sozlamalar', 'Sozlamalar'],
];

async function guruh(c, bolim, me) {
  const ichi = await (BOLIM[bolim] || BOLIM.azolar)(c, me);
  return {
    title: c.nom,
    node: h(
      'div.sahifa',
      sarlavha({ yol: YOL, nom: c.nom, izoh: [c.n + ' a’zo', c.on ? 'ochiq' : 'yopilgan'].join(' · ') }),
      h('nav.ichki-tab', { 'aria-label': 'Guruh bo‘limlari' }, TAB.map(([id, nom]) => h('a', { href: '/ustoz/guruh/' + c.id + '/' + id, class: id === bolim ? 'faol' : '', 'aria-current': id === bolim ? 'page' : null }, nom))),
      ichi,
    ),
  };
}

const BOLIM = {
  async azolar(c) {
    const r = await api('web.cls.members', { token: S.token, id: c.id });
    if (r.err) return xato(r.err);
    const nusxa = h('span');
    const ulash = h(
      'div.karta.u-havola',
      h('div', h('strong', 'Qo‘shilish havolasi'), h('p.kichik', 'Talaba havolani ochib, bir bosishda guruhga qo‘shiladi.')),
      h('code.u-kod', havola(c.kod)),
      h(
        'div.qator-amal',
        tugma('Nusxa olish', {
          ikonka: 'ulash',
          onclick: async () => {
            try {
              await navigator.clipboard.writeText(havola(c.kod));
              mount(nusxa, ozgarish('Nusxa olindi'));
            } catch {
              mount(nusxa, ozgarish('Nusxa olinmadi: havolani qo‘lda belgilang', 'xato'));
            }
          },
        }),
        tugma('Telegramda yuborish', { tur: 'oq', href: 'https://t.me/share/url?url=' + encodeURIComponent(havola(c.kod)) + '&text=' + encodeURIComponent(c.nom + ' guruhiga qo‘shiling') }),
        nusxa,
      ),
    );
    const L = r.list || [];
    const royxat = h('div.ruyxat');
    const chiz = () =>
      mount(
        royxat,
        L.length
          ? L.map((m, i) =>
              h(
                'div.qator.u-qator',
                h('span.qator__ikon', h('strong', i + 1)),
                h('span.qator__matn', h('span.qator__nom', m.name || 'Talaba'), h('span.qator__meta', h('span', 'Qo‘shilgan: ' + sana(m.ts)))),
                ushlab(
                  tugma('Chiqarish', { tur: 'oq', kichik: true }),
                  async () => {
                    const x = await api('web.cls.kick', { token: S.token, id: c.id, n: m.n, ts: m.ts });
                    if (x.err) return bor(location.pathname, { qayta: true }); // ro'yxat o'zgargan — yangidan yuklanadi
                    L.splice(i, 1);
                    L.forEach((y, j) => (y.n = j + 1));
                    chiz();
                  },
                  { matn: 'Bosib turing' },
                ),
              ),
            )
          : bosh({ ikonka: 'odamlar', nom: 'Hali a’zo yo‘q', matn: 'Yuqoridagi havolani talabalarga yuboring.' }),
      );
    chiz();
    return h('div.u-bolim', ulash, blok('A’zolar', { id: 'g-azo', izoh: L.length + ' nafar' }, royxat));
  },

  async topshiriqlar(c) {
    const [j, mine, kat] = await Promise.all([api('web.cls.journal', { token: S.token, id: c.id }), api('web.ug.mine', { token: S.token }), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
    if (j.err) return xato(j.err);
    const oz = (mine.list || []).map(g => ({ id: 'u-' + g.id, nom: g.title + ' (mening o‘yinim)' }));
    const fan = (kat.list || []).filter(g => g.fan === c.fan).map(g => ({ id: g.id, nom: g.title + ' · ' + ({ quiz: 'test', tasnif: 'tasnif', xotira: 'xotira' }[g.type] || g.type) }));
    const tanla = h('select.kiritma', { id: 't-gid' }, h('option', { value: '' }, 'O‘yinni tanlang'), oz.length ? h('optgroup', { label: 'Mening o‘yinlarim' }, oz.map(o => h('option', { value: o.id }, o.nom))) : null, fan.length ? h('optgroup', { label: 'Fan mavzulari' }, fan.map(o => h('option', { value: o.id }, o.nom))) : null);
    const kun = h('select.kiritma', { id: 't-kun' }, [1, 2, 3, 5, 7, 14, 30].map(d => h('option', { value: d, selected: d === 3 }, d + ' kun')));
    const izoh = h('div');
    const T = (j.tasks || []).slice().sort((a, b) => a.until - b.until);
    const hozir = Date.now();
    const forma = h(
      'form.karta.u-forma',
      {
        onsubmit: async e => {
          e.preventDefault();
          if (!tanla.value) return mount(izoh, ozgarish('O‘yinni tanlang', 'xato'));
          const r = await api('web.cls.task.new', { token: S.token, id: c.id, gid: tanla.value, until: Date.now() + Number(kun.value) * 864e5 });
          if (r.err) return mount(izoh, ozgarish(xm(r.err), 'xato'));
          bor(location.pathname, { qayta: true });
        },
      },
      h('h2.h3', 'Yangi topshiriq'),
      h('div.u-ikki', h('div.maydon', h('label', { for: 't-gid' }, 'O‘yin'), tanla), h('div.maydon', h('label', { for: 't-kun' }, 'Muddat'), kun)),
      izoh,
      tugma('Topshiriq berish', { type: 'submit', ikonka: 'vazifa' }),
    );
    return h(
      'div.u-bolim',
      forma,
      blok(
        'Berilgan topshiriqlar',
        { id: 'g-top', izoh: T.length + ' ta' },
        T.length
          ? h(
              'div.ruyxat',
              T.map(t =>
                h(
                  'div.qator.u-qator',
                  h('span.qator__ikon', ikon('vazifa', { o: 22 })),
                  h('span.qator__matn', h('span.qator__nom', t.title), h('span.qator__meta', h('span', (t.until < hozir ? 'Muddati o‘tgan · ' : 'Muddat: ') + sana(t.until)))),
                  ushlab(
                    tugma('O‘chirish', { tur: 'oq', kichik: true }),
                    async () => {
                      const r = await api('web.cls.task.del', { token: S.token, id: c.id, tid: t.id });
                      if (!r.err) bor(location.pathname, { qayta: true });
                    },
                    { matn: 'Bosib turing' },
                  ),
                ),
              ),
            )
          : bosh({ ikonka: 'vazifa', nom: 'Topshiriq yo‘q', matn: 'Yuqorida o‘yin va muddatni tanlab, guruhga topshiriq bering.' }),
      ),
    );
  },

  async jurnal(c) {
    const j = await api('web.cls.journal', { token: S.token, id: c.id });
    if (j.err) return xato(j.err);
    const T = j.tasks || [],
      Lv = j.lives || [],
      R = (j.rows || []).slice().sort((a, b) => b.avg - a.avg);
    if (!R.length) return bosh({ ikonka: 'grafik', nom: 'Jurnal bo‘sh', matn: 'Talabalar qo‘shilib, topshiriq bajarsa, natijalar shu yerda chiqadi.' });
    const kat = v => (v == null ? h('td.u-bosh', '—') : h('td', { class: v >= 80 ? 'u-yax' : v < 50 ? 'u-past' : '' }, v));
    return h(
      'div.u-bolim',
      h('p.kichik', 'Har bir katakda to‘g‘ri javob ulushi (0–100). Jonli darsda qatnashish ham ball beradi.'),
      h(
        'div.u-jadval',
        h(
          'table.jd',
          h('thead', h('tr', h('th', '#'), h('th', 'Ism'), T.map(t => h('th', { title: t.title }, t.title.slice(0, 14))), Lv.map(l => h('th', { title: l.title }, 'Jonli ' + sana(l.ts))), h('th', 'O‘rtacha'))),
          h('tbody', R.map((r, i) => h('tr', h('td', i + 1), h('td', r.name), r.t.map(kat), r.l.map(kat), h('td', h('strong', r.avg + '%'))))),
        ),
      ),
    );
  },

  async sozlamalar(c) {
    const nom = h('input.kiritma', { id: 's-nom', maxlength: 60, value: c.nom });
    const izoh = h('div');
    const saqla = async o => {
      const r = await api('web.cls.set', { token: S.token, id: c.id, ...o });
      if (r.err) return mount(izoh, ozgarish(xm(r.err), 'xato'));
      Object.assign(c, r.cls);
      mount(izoh, ozgarish('Saqlandi'));
      return r;
    };
    return h(
      'div.u-bolim',
      h(
        'form.karta.u-forma',
        { onsubmit: e => (e.preventDefault(), saqla({ nom: nom.value.trim() })) },
        h('div.maydon', h('label', { for: 's-nom' }, 'Guruh nomi'), nom),
        h('label.u-belgi', h('input', { type: 'checkbox', checked: !!c.ochiq, onchange: e => saqla({ ochiq: e.target.checked }) }), h('span', 'Ochiq guruh: katalogda ko‘rinadi, havolasiz ham topiladi')),
        izoh,
        tugma('Saqlash', { type: 'submit', tur: 'oq' }),
      ),
      blok(
        c.on ? 'Guruhni yopish' : 'Guruhni qayta ochish',
        { id: 's-yop', izoh: c.on ? 'Yopilgan guruhga qo‘shilib bo‘lmaydi. A’zolar va jurnal saqlanadi.' : 'Guruh yana faol bo‘ladi.' },
        c.on
          ? ushlab(tugma('Bosib turib yopish', { tur: 'oq' }), async () => (await saqla({ on: 0 })) && bor('/ustoz'))
          : tugma('Qayta ochish', { onclick: async () => (await saqla({ on: 1 })) && bor(location.pathname, { qayta: true }) }),
      ),
    );
  },
};

/* ---------- talaba: havola orqali qo'shilish ---------- */
async function qoshilish(kod) {
  const nom = 'Guruhga qo‘shilish';
  const ol = { title: nom };
  const i = await api('web.cls.info', { kod });
  if (i.err) return { ...ol, node: h('div.sahifa', sarlavha({ nom }), bosh({ ikonka: 'odamlar', nom: 'Guruh topilmadi', matn: xm(i.err), amal: tugma('Darsga o‘tish', { href: '/dars', tur: 'oq' }) })) };
  if (!kirganmi()) return { ...ol, node: h('div.sahifa', sarlavha({ nom: i.nom, izoh: 'Ustoz: ' + i.ustoz }), kirishKerak('Guruhga qo‘shilish')) };
  const izoh = h('div');
  const ism = h('input.kiritma', { id: 'q-ism', maxlength: 120, autocomplete: 'name', placeholder: 'Familiya Ism' });
  const ismJoy = h('div');
  const yubor = tugma('Qo‘shilish', { type: 'submit', ikonka: 'qosh' });
  return {
    ...ol,
    node: h(
      'div.sahifa',
      sarlavha({ nom: i.nom, izoh: 'Ustoz: ' + i.ustoz + ' · ' + i.n + ' a’zo' }),
      h(
        'form.karta.u-forma',
        {
          onsubmit: async e => {
            e.preventDefault();
            yubor.disabled = true;
            const r = await api('web.cls.join', { token: S.token, kod, name: ism.value.trim() || undefined });
            yubor.disabled = false;
            if (r.err === 'fio' || r.err === 'name') {
              if (!ismJoy.firstChild) {
                if (r.name) ism.value = r.name;
                mount(ismJoy, h('div.maydon', h('label', { for: 'q-ism' }, 'Ism-familiya (ustoz jurnalida ko‘rinadi)'), ism));
              }
              return mount(izoh, ozgarish(xm(r.err), 'xato'));
            }
            if (r.err) return mount(izoh, ozgarish(xm(r.err), 'xato'));
            bor('/dars');
          },
        },
        h('p', 'Guruhga qo‘shilsangiz, ustoz bergan topshiriqlar «Dars» bo‘limida chiqadi va natijalaringiz ustoz jurnaliga tushadi.'),
        ismJoy,
        izoh,
        yubor,
      ),
    ),
  };
}

/* ---------- A+ guruhlari (P11/P84, 12.12): bitta Ustoz kabineti ---------- */
const aplusBlok = G => blok('A+ guruhlarim', { id: 'u-ap', izoh: G.length + ' ta guruh' }, h('div.ruyxat', G.map(g => qator({ url: '/ustoz/aplus/' + g.id, nom: g.name, izoh: 'A+ Huquq guruhi', ikonka: 'odamlar', rang: '#0E7C66' }))));

function aplusKabinet(G) {
  return sahifa(
    'Ustoz kabineti',
    null,
    aplusBlok(G),
    blok(
      'Darsda ishlatish',
      { id: 'u-asb' },
      h('div.ruyxat', qator({ url: '/studiya/darslar', nom: 'Darslarim va doska', ikonka: 'oyna' }), qator({ url: '/jonli/yangi', nom: 'Jonli o‘yin', ikonka: 'oyinlar' }), qator({ url: '/studiya', nom: 'Studiya', ikonka: 'studiya' })),
    ),
  );
}

/** S51 (12.12): ustoz ro'yxatlarida ismdan emoji va bezak belgilari olinadi (chatda o'zgarmaydi). */
const toza = n =>
  String(n || '')
    .replace(/[\p{Extended_Pictographic}\p{So}\u200d\ufe0f★☆✓✔✨|•·_~*=+#@^<>[\]{}()]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim() || String(n || '');

async function aplusGuruh(id) {
  const r = await api('web.aplus', { token: S.token, x: 'dars.teacher', group: Number(id) });
  const YD = [{ nom: 'Dars', url: '/dars' }]; // S45: guruh sahifasi Dars ichida
  if (r.err) return sahifa('A+ guruh', null, r.err === 'not_teacher' ? bosh({ ikonka: 'odamlar', nom: 'Guruh topilmadi', matn: 'Bu guruh sizga biriktirilmagan.', amal: tugma('Darsga qaytish', { href: '/dars', tur: 'oq' }) }) : xato(r.err));
  const g = r.group || {};
  const R = r.report || {};
  const a = (r.members || []).length;
  // S46: qarzdorlar — bitta o'quvchi bitta qator «N ta qarz» + Eslatish
  const qarz = new Map();
  for (const d of r.debts || []) qarz.set(d.name, [...(qarz.get(d.name) || []), d.title]);
  const eslat = async (e, full_name) => {
    const b = e.currentTarget;
    b.disabled = true;
    const x = await api('web.aplus', { token: S.token, x: 'dars.remind', group: Number(id), full_name });
    b.textContent = x?.ok ? (x.sent ? 'Yuborildi ✓' : 'Bugun yuborilgan') : 'Yuborilmadi';
  };
  // S48: 4 ta aniq ko'rsatkich, bitta manba (A+ hisoboti)
  const vazFoiz = R.assignments7 && a ? Math.min(100, Math.round((R.done7 / (R.assignments7 * a)) * 100)) : null;
  const kp = (q, n, izoh) => h('div.karta', h('strong', q), h('span', n), izoh ? h('small.kichik', izoh) : null);
  // S50: materiallar — hafta kalendari, bugungi tepada
  const bugun = r.today || '';
  const mat = [...(r.materials || [])].sort((x, y) => (x.day === bugun ? -1 : y.day === bugun ? 1 : x.day >= bugun && y.day < bugun ? -1 : y.day >= bugun && x.day < bugun ? 1 : x.day.localeCompare(y.day)));
  const kutil = (r.requests || []).filter(x => x.status === 'pending');
  const arizaQator = x => {
    const holat = h('span.ug-ariza__amal');
    const qaror = async (ok, reason) => {
      holat.replaceChildren(h('small.kichik', 'Yuborilmoqda…'));
      const j = await api('web.aplus', { token: S.token, x: 'dars.request', id: x.id, ok: ok ? 1 : 0, reason });
      holat.replaceChildren(h('span.belgi', { class: j?.ok ? (ok ? 'belgi--ok' : 'belgi--xato') : 'belgi--xato' }, j?.ok ? (ok ? 'Qabul qilindi' : 'Rad etildi') : j?.err === 'done' ? 'Ko‘rib chiqilgan' : 'Bo‘lmadi'));
    };
    const radSorov = () => {
      const inp = h('input.ug-ariza__sabab', { placeholder: 'Sabab (o‘quvchiga boradi)', maxLength: 200 });
      holat.replaceChildren(inp, h('button.oy-xato__bor', { type: 'button', onclick: () => qaror(false, inp.value.trim()) }, 'Yuborish'));
      inp.focus();
    };
    holat.append(tugma('Qabul', { kichik: true, onclick: () => qaror(true) }), tugma('Rad', { kichik: true, tur: 'oq', onclick: radSorov }));
    return h('div.qator.ug-ariza', h('span.qator__matn', h('strong', toza(x.full_name)), h('small', 'Ariza · ' + sana(x.created_at) + (x.phone ? ' · ' + x.phone : ''))), holat);
  };
  return {
    title: g.name || 'A+ guruh',
    node: h(
      'div.sahifa',
      sarlavha({ yol: YD, nom: g.name || 'A+ guruh', izoh: 'A+ Huquq guruhi · ' + (r.today_label || '') }),
      h('div.jl-kp', kp(R.active7 != null ? R.active7 + ' / ' + a : '—', 'faol a’zo', '7 kunda'), kp(vazFoiz != null ? vazFoiz + '%' : '—', 'vazifa bajarilishi', 'shu hafta'), kp(R.avg != null ? R.avg + '%' : '—', 'o‘rtacha ball'), kp(R.expiring ?? 0, 'to‘lovi tugayapti', '7 kun ichida')),
      // S47: guruh amallari
      h(
        'div.ug-amal',
        tugma('Vazifa berish', { ikonka: 'vazifa', href: '/studiya?guruh=ap' + id }),
        tugma('Eslatish', { ikonka: 'soat', tur: 'oq', onclick: e => eslat(e) }),
        tugma('Yozish', { ikonka: 'chat', tur: 'oq', href: '/chat' }),
      ),
      qarz.size > 0 &&
        blok(
          'Qarzdorlar',
          { id: 'ap-q', izoh: qarz.size + ' o‘quvchi' },
          h(
            'div.ruyxat',
            [...qarz].map(([n, L]) => h('div.qator.ug-qarz', h('span.qator__matn', h('strong', toza(n)), h('small', L.slice(0, 2).join(' · ') + (L.length > 2 ? ' …' : ''))), h('span.belgi.belgi--xato', L.length + ' ta qarz'), h('button.oy-xato__bor', { type: 'button', onclick: e => eslat(e, n) }, 'Eslatish'))),
          ),
        ),
      // S49 (13.12): faqat kutayotgan arizalar, shu yerda Qabul / Rad
      kutil.length > 0 && blok('Arizalar', { id: 'ap-a', izoh: kutil.length + ' ta kutmoqda' }, h('div.ruyxat', kutil.map(arizaQator))),
      blok('Talabalar', { id: 'ap-t' }, a ? h('div.ruyxat', r.members.map(m => qator({ nom: toza(m.name), izoh: [m.done != null ? m.done + ' bajardi' : '', m.avg != null ? 'o‘rtacha ' + m.avg + '%' : '', m.paid_until ? 'to‘lov ' + m.paid_until.slice(0, 10) + ' gacha' : ''].filter(Boolean).join(' · '), ikonka: 'profil' }))) : bosh({ ikonka: 'odamlar', nom: 'Hali a’zo yo‘q' })),
      (r.rating || []).length > 0 && blok('Haftalik reyting', { id: 'ap-r' }, h('div.ruyxat', r.rating.slice(0, 10).map(x => qator({ nom: x.place + '. ' + toza(x.name), izoh: x.total + ' ball', ikonka: 'kubok' })))),
      mat.length > 0 && blok('Materiallar', { id: 'ap-m', izoh: 'Hafta kalendari' }, h('div.ug-kalendar', mat.map(m => h('div.karta.ug-kun', { class: m.day === bugun ? 'bugun' : '' }, h('span.belgi', m.day === bugun ? 'Bugun' : m.label), h('strong', m.topic || 'Mavzu'), (m.files || []).length ? h('small.kichik', m.files.length + ' ta fayl') : null)))),
    ),
  };
}
