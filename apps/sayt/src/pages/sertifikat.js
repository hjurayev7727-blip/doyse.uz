// Sertifikat (J10): tepada holat paneli (imtihongacha kun, eng yaxshi natija), ostida my.gov.uz uslubidagi xizmatlar ro'yxati,
// keyin imtihondagi 40 ta qonun bo'yicha testlar (sert.home). Ma'lumotlar — mavjud A+ / sert API.
import { h, son } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { statistika, sertUy, imtihongacha, songgiQosh } from '../core/malumot.js';
import { sarlavha, blok, qator, xato, kirishKerak, progress, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import './sertifikat.css';

const BOLIM = { 1: 'Davlat va huquq nazariyasi', 2: 'Konstitutsiyaviy huquq asoslari', 3: 'Huquq sohalari' };

export const SERT_XIZMAT = [
  { id: 'kunlik', nom: 'Kunlik test', izoh: "Har kuni 10 ta savol — seriyangiz o'sadi", ikonka: 'kalendar', vaqt: '10 daqiqa' },
  { id: 'sinov', nom: 'Sinov imtihoni', izoh: 'Rasmiy formatda, vaqt bilan', ikonka: 'sertifikat', vaqt: '3 soat' },
  { id: 'aqlli', nom: 'Xatolar ustida ishlash', izoh: 'Zaif qonunlaringiz bo‘yicha savollar', ikonka: 'ai', vaqt: '15 daqiqa' },
  { id: 'chempionat', nom: 'Yakshanba chempionati', izoh: 'Haftalik musobaqa, g‘oliblarga tanga', ikonka: 'kubok', vaqt: '30 daqiqa' },
  { id: 'darslar', nom: 'Darslar', izoh: 'A+ guruh darslari va materiallar', ikonka: 'dars', url: '/dars' },
  { id: 'natijalar', nom: 'Natijalarim', izoh: 'Urinishlar tarixi va o‘sish', ikonka: 'grafik' },
];

export default async function sertifikat({ p }) {
  songgiQosh({ nom: 'Sertifikat', url: '/sertifikat', ikonka: 'sertifikat' });
  if (p.bolim && p.bolim !== 'qonunlar') return (await import('./sert-xizmat.js')).default({ id: p.bolim });

  const [st, r] = await Promise.all([statistika(), sertUy()]);
  if (r.err) return xato(r.err, () => location.reload());
  const kun = imtihongacha(st.exam);
  const Q = r.qonunlar || [];
  const urinilgan = Q.filter(q => q.best != null);
  const ortacha = urinilgan.length ? Math.round(urinilgan.reduce((a, q) => a + q.best, 0) / urinilgan.length) : null;

  const holat = h(
    'section.sert-holat',
    { 'aria-label': 'Tayyorgarlik holati' },
    h(
      'div.sert-holat__band',
      h('span.sert-holat__nom', ikon('kalendar', { o: 16 }), 'Imtihongacha'),
      h('span.sert-holat__son', kun != null ? son(kun) : '—'),
      h('span.sert-holat__izoh', kun != null ? 'kun qoldi' : 'sana e‘lon qilinmagan'),
    ),
    h(
      'div.sert-holat__band',
      h('span.sert-holat__nom', ikon('grafik', { o: 16 }), 'Sinov imtihoni'),
      h('span.sert-holat__son', r.bestRasmiy != null ? r.bestRasmiy + '%' : '—'),
      h('span.sert-holat__izoh', r.bestRasmiy != null ? 'eng yaxshi natijangiz' : 'hali topshirilmagan'),
    ),
    h(
      'div.sert-holat__band',
      h('span.sert-holat__nom', ikon('vazifa', { o: 16 }), 'Qonunlar'),
      h('span.sert-holat__son', son(urinilgan.length) + '/' + son(Q.length)),
      h('span.sert-holat__izoh', ortacha != null ? `o'rtacha ${ortacha}%` : 'testlar ishlanmagan'),
    ),
    tugma('Bugungi testni boshlash', { href: '/sertifikat/kunlik', ikonka: 'strelka' }),
  );

  const bolimlar = new Map();
  for (const q of Q) {
    const k = BOLIM[q.bolim] || q.bolim || 'Boshqa';
    if (!bolimlar.has(k)) bolimlar.set(k, []);
    bolimlar.get(k).push(q);
  }

  return {
    title: 'Huquq milliy sertifikati',
    desc: "Huquq milliy sertifikati imtihoniga tayyorlov: kunlik testlar, sinov imtihoni, 40 ta qonun bo'yicha savollar.",
    node: h(
      'div.sahifa',
      sarlavha({
        yol: [{ nom: 'Sertifikat' }],
        nom: 'Huquq milliy sertifikati',
        izoh: "Imtihonga kunlik reja: testlar, sinov imtihoni va 40 ta qonun bo'yicha mashqlar.",
      }),
      holat,
      !kirganmi() && kirishKerak('Natijalarni saqlash va testlarni ishlash'),
      blok(
        'Xizmatlar',
        { id: 's-x' },
        h('div.ruyxat', ...SERT_XIZMAT.map(x => qator({ url: x.url || '/sertifikat/' + x.id, nom: x.nom, izoh: x.izoh, ikonka: x.ikonka, rang: '#C99400', vaqt: x.vaqt }))),
      ),
      ...[...bolimlar].map(([nom, L], i) =>
        blok(
          nom,
          { id: 's-b' + i, izoh: L.length + ' ta qonun' },
          h(
            'div.ruyxat',
            ...L.map(q =>
              h(
                'a.qator.qonun',
                { href: '/sertifikat/qonun?id=' + encodeURIComponent(q.id) },
                h('span.qonun__n', String(q.n)),
                h(
                  'span.qator__matn',
                  h('span.qator__nom', q.nom),
                  h('span.qator__meta', h('span', son((q.soni?.y1 || 0) + (q.soni?.y2 || 0)) + ' ta savol'), q.best != null && h('span', 'eng yaxshi: ' + q.best + '%')),
                  q.best != null && progress(q.best, 100, { nom: q.nom + ' natijasi' }),
                ),
                ikon('ong', { o: 18, sinf: 'qator__strelka' }),
              ),
            ),
          ),
        ),
      ),
    ),
  };
}
