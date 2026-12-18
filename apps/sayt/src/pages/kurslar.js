// Kurslar (M16): Akademiya katalogi (yo'nalish chiplari, muqovali kartalar) + kurs sahifasi: modullar, darslar, progress, yakuniy test.
// Dars va test yangi pleyerda ochiladi: /kurslar/<kod>/dars/<dars>, /kurslar/<kod>/test (kursdars.js).
import '../styles/bolimlar.css';
import './fan.css';
import { h, son } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { songgiQosh } from '../core/malumot.js';
import { ikon } from '../ui/ikon.js';
import { apiGet } from '../core/api.js';
import { komp } from '../ui/komp.js';
import { sarlavha, blok, bosh, tugma, xabarnoma, progress, bolimBosh, sekSarlavha, kirishUrl } from '../ui/komponent.js';

// Manba: GET /api?action=ak → { kurslar: [{ kod, nom, turi, yonalish, tayyor, davomiylik, hidden }] } (eski Akademiya).
async function royxat() {
  const r = await apiGet('ak', {}, { ttl: 600_000 }).catch(() => null);
  const L = Array.isArray(r?.kurslar) ? r.kurslar : Object.values(r?.kurslar || {});
  return L.filter(k => k && !k.hidden).map(k => ({
    id: k.kod,
    nom: k.nom,
    ustoz: /akademiya/i.test(k.turi || '') ? '' : k.turi || '', // 19.12 (Sultan): «Doyse Akademiya» yozuvi ko'rsatilmaydi
    yonalish: k.yonalish || 'Boshqa',
    holat: k.tayyor === false || k.tayyor === 0 ? 'tez' : '',
    davom: k.davomiylik,
    rasm: `/rasm/muqova/k-${k.kod}.webp`,
  }));
}

function kursKarta(k) {
  return h(
    'a.kurs-karta',
    { href: '/kurslar/' + k.id },
    h('span.kurs-karta__muqova', k.rasm ? h('img', { src: k.rasm, alt: '', loading: 'lazy' }) : null, h('span.kurs-karta__nom', k.nom), k.ustoz ? h('span.kichik', k.ustoz) : null),
    k.holat === 'tez' && h('span.belgi', 'Tez kunda'),
  );
}

export default async function kurslar({ p = {} }) {
  const L = await royxat();
  if (p.id) return kursSahifa(L, p.id);
  // my.gov tartibi: yo'nalish chiplari o'rniga — har yo'nalish alohida guruh
  const Y = [...new Set(L.map(k => k.yonalish))];
  let soz = '';
  const joy = h('div');
  const chiz = () => {
    const q = soz.toLowerCase();
    // P76 (12.12): ochiq kurslar tepada; «Tez kunda» kurslari pastda yig'ilgan holda
    const mos = k => !q || k.nom.toLowerCase().includes(q);
    const ochiq = L.filter(k => k.holat !== 'tez' && mos(k));
    const tez = L.filter(k => k.holat === 'tez' && mos(k));
    const G = Y.map(y => [y, ochiq.filter(k => k.yonalish === y)]).filter(([, A]) => A.length);
    joy.replaceChildren(
      ...(G.length || tez.length
        ? [
            ...G.map(([y, A]) => h('section', sekSarlavha(y + ' · ' + A.length + ' ta kurs', { id: 'k-' + y }), h('div.kurs-tor', ...A.map(kursKarta)))),
            tez.length > 0 && h('details.kurs-tez', { open: !!q }, h('summary', 'Tez kunda · ' + tez.length + ' ta kurs', ikon('ong', { o: 18 })), h('div.kurs-tor', ...tez.map(kursKarta))),
          ]
        : [bosh({ ikonka: 'kurslar', nom: 'Kurs topilmadi', matn: "Boshqa so'z bilan qidirib ko'ring." })]),
    );
  };
  // 19.12 (karta 14A): kompyuterda birinchi ochiq kurs — butun enli hero, qolganlari 3 ustunli grid, «Tez kunda» — qulfli muqovali grid (yopiq emas)
  const kompChiz = () => {
    const q = soz.toLowerCase();
    const mos = k => !q || k.nom.toLowerCase().includes(q);
    const ochiq = L.filter(k => k.holat !== 'tez' && mos(k));
    const tez = L.filter(k => k.holat === 'tez' && mos(k));
    const [bir, ...qolgan] = ochiq;
    joy.replaceChildren(
      ...(ochiq.length || tez.length
        ? [
            bir &&
              h(
                'a.kv-kurs-hero',
                { href: '/kurslar/' + bir.id },
                h('img', { src: bir.rasm, alt: '', loading: 'eager', decoding: 'async' }),
                h('span.kv-kurs-hero__matn', h('span.kv-kurs-hero__teg', ikon('yulduz', { o: 14 }), bir.yonalish), h('strong', bir.nom), [bir.ustoz, bir.davom].filter(Boolean).length ? h('span', [bir.ustoz, bir.davom].filter(Boolean).join(' · ')) : null, h('span.btn.btn--sariq', ikon('strelka', { o: 18 }), h('span', 'Boshlash'))),
              ),
            qolgan.length > 0 && h('section', sekSarlavha('Boshqa kurslar · ' + qolgan.length + ' ta', { id: 'k-boshqa' }), h('div.kv-kurs-grid', ...qolgan.map(kursKarta))),
            tez.length > 0 && h('section.kv-kurs-tez', sekSarlavha('Tez kunda · ' + tez.length + ' ta kurs', { id: 'k-tez' }), h('div.kv-kurs-grid.kv-kurs-grid--4', ...tez.map(k => h('div.kv-kurs-qulf', kursKarta(k), h('span.kv-kurs-qulf__ik', ikon('qulf', { o: 22 })))))),
          ]
        : [bosh({ ikonka: 'kurslar', nom: 'Kurs topilmadi', matn: "Boshqa so'z bilan qidirib ko'ring." })]),
    );
  };
  const kp = komp();
  kp ? kompChiz() : chiz();
  return {
    title: 'Kurslar',
    desc: "Yuristlar uchun kasbiy rivojlanish kurslari: advokatlik, shartnoma, notariat, sud nutqi.",
    node: h(
      'div.sahifa',
      bolimBosh({
        nom: 'Kurslar',
        izoh: 'Kasbiy rivojlanish — amaliyotchi yuristlardan',
        rasm: '/rasm/kampus/auditoriya.webp',
        qidiruv: 'Kurs nomini yozing',
        izla: v => ((soz = v), kp ? kompChiz() : chiz()),
        vidjet: { nom: 'Kurslar', qiymat: L.length + ' ta' },
        kartalar: L.filter(k => k.holat !== 'tez').slice(0, 10).map(k => ({ nom: k.nom, url: '/kurslar/' + k.id, rasm: k.rasm })),
      }),
      joy,
      h(
        'div.oyin-amal',
        h('a.omq.karta', { href: '/dars' }, h('span.omq__ikon', ikon('dars', { o: 22 })), h('span.omq__matn', h('span.omq__nom', 'Seminar va jonli darslar'), h('span.omq__meta', h('span', "«Dars» bo'limida"))), ikon('ong', { o: 18, sinf: 'omq__strelka' })),
        h('a.omq.karta', { href: '/studiya?tur=dars' }, h('span.omq__ikon', ikon('studiya', { o: 22 })), h('span.omq__matn', h('span.omq__nom', 'O‘z kursingiz yoki darsingizni yarating'), h('span.omq__meta', h('span', 'Studiya — dars generatori'))), ikon('ong', { o: 18, sinf: 'omq__strelka' })),
      ),
    ),
  };
}

/** M16: kurs sahifasi. Tarkib: GET ak&kod (modullar → darslar), progress: web.ak.prog (kirgan bo'lsa). */
async function kursSahifa(L, kod) {
  const k = L.find(x => x.id === kod);
  if (!k) return import('./topilmadi.js').then(m => m.default());
  const tez = k.holat === 'tez';
  const [t, pr, me] = await Promise.all([
    tez ? null : apiGet('ak', { kod }, { ttl: 600_000 }).catch(() => null),
    kirganmi() && !tez ? api('web.ak.prog', { token: S.token }).catch(() => null) : null,
    kirganmi() && !tez ? api('web.ak.me', { token: S.token }).catch(() => null) : null,
  ]);
  const kurs = t?.kurs || {};
  const modullar = (kurs.modullar || []).map((m, i) => ({ nom: m.nom || i + 1 + '-modul', darslar: m.darslar || [] }));
  const jami = modullar.reduce((a, m) => a + m.darslar.length, 0);
  const bitgan = pr?.p?.[kod] || {};
  const tayyor = modullar.reduce((a, m) => a + m.darslar.filter(d => bitgan[d.id] != null).length, 0);
  const keyingi = modullar.flatMap(m => m.darslar).find(d => bitgan[d.id] == null);
  const yakuniy = pr?.f?.[kod];
  const testSoni = kurs.test_yopiq || (Array.isArray(kurs.yakuniy_test) ? kurs.yakuniy_test.length : kurs.yakuniy_test?.savollar?.length) || 0;
  const url = d => '/kurslar/' + kod + (d ? '/dars/' + d : '/test');
  const egasi = !!(me?.kurslar?.[kod] || me?.vip);
  const bepulKeyingi = !!keyingi && (modullar[0]?.darslar || []).some(d => d.id === keyingi.id);
  songgiQosh({ nom: k.nom, url: '/kurslar/' + kod, ikonka: 'kurslar' });

  const bosh_ = h(
    'section.kurs-bosh',
    h('img.kurs-bosh__rasm', { src: k.rasm, alt: '', width: 480, height: 270, decoding: 'async', loading: 'eager', onerror: e => e.target.remove() }),
    h(
      'div.kurs-bosh__matn',
      h('span.kichik', [k.yonalish, k.ustoz].filter(Boolean).join(' · ')),
      h(
        'ul.fan-bosh__meta',
        modullar.length > 0 && h('li', ikon('kurslar', { o: 16 }), modullar.length + ' modul'),
        jami > 0 && h('li', ikon('dars', { o: 16 }), jami + ' dars'),
        k.davom && h('li', ikon('soat', { o: 16 }), k.davom),
        testSoni > 0 && h('li', ikon('vazifa', { o: 16 }), 'yakuniy test'),
      ),
      !tez && kirganmi() && jami > 0 && h('div.kurs-bosh__prog', h('span.kichik', `${tayyor}/${jami} dars tugatilgan`), progress(tayyor, jami, { nom: 'Kurs progressi' })),
      h(
        'div.qator-amal',
        tez
          ? tugma('Ochilganda xabar bering', { ikonka: 'qongiroq', onclick: () => xabarnoma('Kurs ochilganda Telegram orqali xabar beramiz') })
          : !kirganmi()
            ? tugma('Boshlash', { href: kirishUrl('/kurslar/' + kod), ikonka: 'strelka' })
            : // P9 (12.12): tugma yozuvi holatga mos — olingan kursda «Boshlash/Davom ettirish», olinmaganda bepul modul tugagach «Sotib olish»
              tugma(egasi || bepulKeyingi ? (tayyor ? 'Davom etish' : 'Boshlash') : 'Sotib olish', { href: url(keyingi?.id), ikonka: egasi || bepulKeyingi ? 'strelka' : 'hamyon' }),
      ),
    ),
  );

  const tarkib = modullar.length
    ? modullar.map((m, i) =>
        blok(
          m.nom,
          { id: 'km' + i, izoh: m.darslar.length + ' dars' },
          h(
            'ol.ruyxat.kurs-darslar',
            ...m.darslar.map(d =>
              h(
                'li',
                h(
                  'a.qator',
                  { href: url(d.id) },
                  h('span.qator__ikon', ikon(bitgan[d.id] != null ? 'tasdiq' : 'dars', { o: 20 })),
                  h('span.qator__matn', h('span.qator__nom', d.nom), h('span.qator__meta', d.daqiqa && h('span', ikon('soat', { o: 14 }), d.daqiqa + ' daqiqa'), bitgan[d.id] != null && h('span', 'tugatilgan'))),
                  ikon('ong', { o: 18, sinf: 'qator__strelka' }),
                ),
              ),
            ),
          ),
        ),
      )
    : [bosh({ ikonka: 'kurslar', nom: tez ? 'Kurs tayyorlanmoqda' : 'Kurs tarkibi yuklanmadi', matn: tez ? 'Ochilganda Telegram orqali xabar beramiz.' : "Birozdan keyin qayta urinib ko'ring." })];

  return {
    title: k.nom,
    desc: `${k.nom} — ${k.yonalish} yo'nalishidagi kurs: modullar, darslar va yakuniy test.`,
    node: h(
      'div.sahifa',
      sarlavha({ yol: [{ nom: 'Kurslar', url: '/kurslar' }], nom: k.nom }),
      bosh_,
      ...tarkib,
      !tez &&
        testSoni > 0 &&
        blok(
          'Yakuniy test',
          { id: 'kt' },
          h(
            'div.karta.qator-amal',
            h('p', `${son(testSoni)} ta savol. ${yakuniy?.pct != null ? 'Natijangiz: ' + yakuniy.pct + '%.' : "Barcha darslardan keyin topshiring — o'tsangiz sertifikat beriladi."}`),
            tugma(yakuniy ? 'Qayta topshirish' : 'Testni boshlash', { tur: 'oq', href: url('test') }),
          ),
        ),
    ),
  };
}
