// Kurs darsi va yakuniy test (/kurslar/:kod/dars/:did, /kurslar/:kod/test — 11.12.2026): eski #/akademiya/<kod>/<dars> o'rniga, v21-A maqola uslubida.
// Matn: GET /api?action=ak (ochiq darslar), yopiq dars — web.ak.dars; progress — web.ak.prog/save/final; sotib olish — web.ak.me + web.ak.buy (Payme).
import '../styles/bolimlar.css';
import './fan.css';
import './imtihon.css';
import { h, mount, son } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, bosh, tugma, xato, kirishKerak } from '../ui/komponent.js';
import { tolovgaOt } from '../core/tolov.js';
import { ikon } from '../ui/ikon.js';

const xesh = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
const paragraflar = s => String(s || '').split(/\n\n+/).filter(Boolean).map(p => h('p', ...p.split('\n').flatMap((x, i) => (i ? [h('br'), x] : [x]))));

export default async function kursDars({ p, path }) {
  const kod = String(p.kod || '');
  const test = path.endsWith('/test');
  const kx = await apiGet('ak', { kod }, { ttl: 600_000 }).catch(() => ({}));
  const kurs = kx?.kurs;
  const yol = [{ nom: 'Kurslar', url: '/kurslar' }, ...(kurs ? [{ nom: kurs.nom, url: '/kurslar/' + kod }] : [])];
  if (!kurs) return { title: 'Kurs', node: h('div.sahifa', sarlavha({ yol, nom: 'Kurs topilmadi' }), bosh({ ikonka: 'kurslar', nom: 'Kurs topilmadi', amal: tugma('Kurslar', { href: '/kurslar' }) })) };
  const darslar = (kurs.modullar || []).flatMap(m => m.darslar || []);
  const pr = kirganmi() ? await api('web.ak.prog', { token: S.token }).catch(() => ({})) : {};
  if (test) return yakuniy(kod, kurs, darslar, pr, yol);
  const did = String(p.did || '');
  let d = await apiGet('ak', { kod, dars: did }, { ttl: 600_000 }).catch(() => ({}));
  if (!d?.dars && kirganmi()) d = await api('web.ak.dars', { token: S.token, kod, dars: did });
  const i = darslar.findIndex(x => x.id === did);
  if (!d?.dars) return { title: kurs.nom, node: h('div.sahifa', sarlavha({ yol, nom: darslar[i]?.nom || 'Dars' }), d?.err === 'lock' || !kirganmi() ? yopiq(kod, kurs) : xato(d?.err || 'nf')) };
  const D = d.dars;
  const oldingi = darslar[i - 1];
  const keyingi = darslar[i + 1];
  const tugadi = pr?.p?.[kod]?.[did];
  const rasmSrc = D.rasm?.svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(D.rasm.svg) : D.rasm?.fayl ? '/akademiya/' + kod + '/' + D.rasm.fayl : '';
  const node = h(
    'div.sahifa.kd',
    sarlavha({ yol, nom: D.nom || darslar[i]?.nom || 'Dars', izoh: [i >= 0 && i + 1 + ' / ' + darslar.length + ' dars', D.daqiqa && D.daqiqa + ' daqiqa', tugadi && 'tugatilgan'].filter(Boolean).join(' · ') }),
    modulQadam(kurs, did, pr?.p?.[kod] || {}, kod),
    rasmSrc ? h('figure.kd-rasm', h('img', { src: rasmSrc, alt: D.rasm.alt || '', loading: 'lazy' })) : null,
    D.kirish ? h('section.karta.kd-vaziyat', h('span.kd-teg', 'Vaziyat'), ...paragraflar(D.kirish)) : null,
    h('article.kd-maqola', ...(D.bolimlar || []).flatMap(b => [h('h2', b.sarlavha), ...paragraflar(b.matn)])),
    D.namuna
      ? h('section.kd-namuna', h('h2.h3', 'Namuna: ' + (D.namuna.sarlavha || '')), h('div.kd-ikki', h('div.karta', h('small', 'Zaif'), h('pre', D.namuna.oldin)), h('div.karta', h('small', 'Kuchli'), h('pre', D.namuna.keyin), tugma('Nusxa olish', { tur: 'oq', kichik: true, onclick: () => navigator.clipboard?.writeText(D.namuna.keyin) }))), D.namuna.izoh ? h('p.kichik', D.namuna.izoh) : null)
      : null,
    D.tuzoq ? h('section.karta.kd-tuzoq', h('strong', 'Tuzoq'), ...paragraflar(D.tuzoq)) : null,
    D.doysecha ? h('section.karta', h('strong', 'Maslahat: '), D.doysecha) : null,
    D.eslab_qol ? h('section', h('h2.h3', 'Eslab qoling'), h('ul.nt-qoida', D.eslab_qol.map(t => h('li', h('p', t))))) : null,
    D.test?.length ? h('section.kd-test', h('h2.h3', 'Test · ' + D.test.length + ' savol'), testBlok(D.test, ans => saqla(kod, did, ans))) : null,
    h('nav.kd-nav', oldingi ? tugma('‹ ' + oldingi.nom, { tur: 'oq', href: '/kurslar/' + kod + '/dars/' + oldingi.id }) : h('span'), keyingi ? tugma(keyingi.nom, { href: '/kurslar/' + kod + '/dars/' + keyingi.id, ikonka: 'strelka' }) : tugma('Yakuniy test', { href: '/kurslar/' + kod + '/test', ikonka: 'vazifa' })),
  );
  return { title: (D.nom || 'Dars') + ' — ' + kurs.nom, node };
}

async function saqla(kod, dars, ans) {
  if (!kirganmi()) return { mehmon: 1 };
  return api(dars === 'final' ? 'web.ak.final' : 'web.ak.save', { token: S.token, kod, dars, ans });
}

/** Test: o[0] — to'g'ri; barqaror aralashtirish. Hammasiga javob berilgach natija saqlanadi. */
function testBlok(Q, saqlash) {
  const joy = h('div.kd-savollar');
  let st = {};
  const natija = h('div');
  const chiz = () => {
    mount(
      joy,
      Q.map((q, i) => {
        const tartib = q.o.map((t, k) => [t, k]).sort((a, b) => xesh(q.q + a[0]) - xesh(q.q + b[0]));
        const a = st[i];
        return h(
          'div.karta.kd-savol',
          h('p', h('b', i + 1 + '. '), q.q),
          h('div.imt-v-guruh', tartib.map(([t, k]) => h('button.imt-v' + (a === undefined ? '' : k === 0 ? '.imt-v--togri' : k === a ? '.imt-v--xato' : ''), { type: 'button', disabled: a !== undefined, onclick: () => tanla(i, k) }, t))),
          a !== undefined ? h('p.kichik', a === 0 ? 'To‘g‘ri. ' : 'Noto‘g‘ri. ', q.e || '') : null,
        );
      }),
      natija,
    );
  };
  const tanla = async (i, k) => {
    st[i] = k;
    chiz();
    if (Object.keys(st).length < Q.length) return;
    const ok = Object.values(st).filter(x => x === 0).length;
    const r = await saqlash(Q.map((_, j) => st[j]));
    mount(
      natija,
      h(
        'section.karta.imt-ball',
        h('div.imt-ball__halqa', { style: { '--f': Math.round((ok / Q.length) * 100) } }, h('strong', ok + ' / ' + Q.length)),
        h(
          'div.imt-ball__matn',
          h('h2.h3', ok === Q.length ? 'A’lo! Hammasi to‘g‘ri.' : ok >= Q.length / 2 ? 'Yaxshi. Xatolar izohini qayta o‘qing.' : 'Darsni yana bir ko‘rib chiqing.'),
          r?.err ? h('p.imt-ogoh', r.err === 'darslar' ? 'Avval barcha darslarni o‘ting.' : 'Natija saqlanmadi: ' + xatoMatni(r.err)) : r?.mehmon ? h('p.kichik', 'Natija saqlanishi uchun tizimga kiring.') : h('p.kichik', 'Natija hisobingizda saqlandi.'),
          r?.best != null ? h('p', 'Eng yaxshi natija: ' + r.best + '%', r.best >= 70 ? ' — sertifikat beriladi.' : ' — sertifikat uchun 70% kerak.') : null,
          r?.cert ? tugma('Sertifikatni ochish', { href: '/kabinet/natijalar', kichik: true }) : null,
          tugma('Qayta yechish', { tur: 'oq', kichik: true, onclick: () => ((st = {}), mount(natija), chiz()) }),
        ),
      ),
    );
  };
  chiz();
  return joy;
}

async function yakuniy(kod, kurs, darslar, pr, yol) {
  const nom = 'Yakuniy test';
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), kirishKerak('Yakuniy test va sertifikat')) };
  let Q = Array.isArray(kurs.yakuniy_test) ? kurs.yakuniy_test : null;
  if (!Q) {
    const r = await api('web.ak.dars', { token: S.token, kod, dars: '' });
    if (r.err) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), r.err === 'lock' ? yopiq(kod, kurs) : xato(r.err)) };
    Q = Array.isArray(r.kurs?.yakuniy_test) ? r.kurs.yakuniy_test : r.kurs?.yakuniy_test?.savollar || [];
  }
  const P = pr?.p?.[kod] || {};
  const qoldi = darslar.filter(d => P[d.id] == null);
  const f = pr?.f?.[kod];
  return {
    title: nom + ' — ' + kurs.nom,
    node: h(
      'div.sahifa',
      sarlavha({ yol, nom, izoh: 'Butun kurs bo‘yicha. 70% va undan yuqori natijada tekshirish havolasi bilan sertifikat beriladi.' }),
      f ? h('p.kichik', 'Eng yaxshi natijangiz: ' + f.pct + '%') : null,
      qoldi.length
        ? bosh({ ikonka: 'vazifa', nom: 'Avval darslarni yakunlang', matn: 'O‘tildi: ' + (darslar.length - qoldi.length) + ' / ' + darslar.length + ' dars. Har darsning testini yeching.', amal: tugma(qoldi[0].nom, { href: '/kurslar/' + kod + '/dars/' + qoldi[0].id, ikonka: 'strelka' }) })
        : testBlok(Q, ans => saqla(kod, 'final', ans)),
    ),
  };
}

/** Yopiq dars: sotib olish darajalari (Payme). */
function yopiq(kod, kurs) {
  if (!kirganmi()) return kirishKerak('Kursni davom ettirish');
  const joy = h('section.karta.kd-yopiq', h('h2.h3', ikon('qulf', { o: 20 }), ' Bu dars yopiq'), h('p', 'Birinchi modul bepul. Keyingi darslar, yakuniy test va sertifikat — kursni olganlar uchun.'));
  const xabar = h('div');
  api('web.ak.me', { token: S.token }).then(me => {
    const D = me.daraja || {};
    joy.append(
      h(
        'div.kd-darajalar',
        Object.entries(D).map(([k, d]) =>
          h(
            'div.karta',
            h('strong', d.n),
            h('p.kichik', d.t),
            h('p', h('b', son(d.narx) + ' so‘m')),
            tugma('Payme orqali olish', {
              kichik: true,
              onclick: async e => {
                e.currentTarget.disabled = true;
                const r = await api('web.ak.buy', { token: S.token, kod, daraja: k, method: 'payme' });
                e.currentTarget.disabled = false;
                if (r.url) return tolovgaOt(r);
                mount(xabar, h('p.imt-ogoh', r.err === 'owned' ? 'Bu daraja sizda bor.' : r.err === 'method' ? 'Payme hozir ishlamayapti.' + (me.manual ? ' ' + me.manual : '') : xatoMatni(r.err)));
              },
            }),
          ),
        ),
      ),
      ...[me.manual ? h('p.kichik', 'Boshqa usul: ' + me.manual) : null, xabar].filter(Boolean),
    );
  });
  return joy;
}

/** Bog'langan progress: joriy modul darslari — o'tilganlar orasidagi chiziq sariq bilan to'ladi. */
function modulQadam(kurs, did, bitgan, kod) {
  const m = (kurs.modullar || []).find(x => (x.darslar || []).some(d => d.id === did));
  if (!m || m.darslar.length < 2) return null;
  return h(
    'nav.qadamlar.kd-qadam',
    { 'aria-label': m.nom || 'Modul' },
    m.darslar.map(d =>
      h('a', { href: '/kurslar/' + kod + '/dars/' + d.id, class: d.id === did ? 'joriy' : bitgan[d.id] != null ? 'bitdi' : '', 'aria-current': d.id === did ? 'step' : null, title: d.nom }, h('span.yashir', d.nom)),
    ),
  );
}
