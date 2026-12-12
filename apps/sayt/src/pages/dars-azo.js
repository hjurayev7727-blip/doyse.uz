// Guruh a'zosi ko'rinishi (L4, L8–L10, L15–L17).
// Manba: A+ ko'prigi web.aplus (x: dars.home / dars.extra) va Doyse sinflari (web.cls.view).
import { vazifaUrl } from './dosye.js';
import { sana, h } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { blok, qator, bosh, progress, tugma, xato } from '../ui/komponent.js';

const qolgan = v => Math.ceil((new Date(v) - Date.now()) / 864e5);

export default async function darsAzo({ bolim, aplus, sinflar }) {
  const st = aplus?.student;
  if (bolim === 'notes') {
    const L = (st?.past || []).filter(d => d.material_id || (d.files || []).length);
    return blok('Notes', { id: 'dn', izoh: "O'tilgan darslar materiallari" }, L.length ? h('div.ruyxat', ...L.map(d => qator({ url: d.material_id ? '/dars/material?id=' + d.material_id : d.files[0].url, nom: d.topic || d.label, izoh: d.label, ikonka: 'maqola' }))) : bosh({ ikonka: 'maqola', nom: "Hali material yo'q", matn: "Dars o'tilgach, konspekt va fayllar shu yerda yig'iladi." }));
  }
  if (bolim === 'reyting') {
    const bloklar = [];
    if (st?.rating?.length)
      bloklar.push(blok('Haftalik poyga', { id: 'dr', izoh: st.my_place ? `Siz ${st.my_place}-o‘rindasiz` : '' }, h('ol.ruyxat.reyting', ...st.rating.map(r => h('li.qator', { class: r.me ? 'faol' : '' }, h('span.reyting__orin', r.place), h('span.qator__nom', r.name), h('strong', r.total))))));
    if (st?.live?.top?.length) bloklar.push(blok('Jonli quiz', { id: 'dq' }, h('ol.ruyxat.reyting', ...st.live.top.map((r, i) => h('li.qator', h('span.reyting__orin', i + 1), h('span.qator__nom', r.name), h('strong', r.ok))))));
    for (const c of sinflar.slice(0, 3)) {
      const v = await api('web.cls.view', { token: S.token, id: c.id });
      if (v.ok && v.rating?.length) bloklar.push(blok(c.nom, {}, h('ol.ruyxat.reyting', ...v.rating.slice(0, 10).map(r => h('li.qator', h('span.reyting__orin', r.o), h('span.qator__nom', r.name), h('strong', r.ball))))));
    }
    return bloklar.length ? bloklar : bosh({ ikonka: 'kubok', nom: "Reyting hali yo'q", matn: 'Birinchi topshiriqdan keyin paydo bo‘ladi.' });
  }
  if (bolim === 'guruh') {
    if (!st) return bosh({ ikonka: 'odamlar', nom: 'Guruh ma’lumoti', matn: 'Davomat va to‘lov muddati A+ guruh a’zolari uchun.' });
    const ex = await api('web.aplus', { token: S.token, x: 'dars.extra' });
    if (ex.err) return xato(ex.err);
    const tolov = ex.paid_until || st.group?.paid_until;
    return [
      tolov && h('section.karta', { class: qolgan(tolov) < 10 ? 'ogoh' : '' }, h('h2.h3', "To'lov muddati"), h('p', sana(tolov), ' · ', qolgan(tolov) > 0 ? qolgan(tolov) + ' kun qoldi' : 'muddat o‘tgan'), qolgan(tolov) < 10 && tugma('Uzaytirish', { href: '/kabinet/tolovlar', kichik: true })),
      blok('Davomat', { id: 'dd' }, (ex.attendance || []).length ? h('div.davomat', ...ex.attendance.map(d => h('span.belgi', { class: d.ok ? 'belgi--ok' : 'belgi--xato', title: d.day }, d.day))) : bosh({ ikonka: 'kalendar', nom: "Davomat yo'q" })),
      blok('Ustozga savollar', { id: 'ds', izoh: 'Anonim, ovoz berish bilan' }, (ex.questions || []).length ? h('div.ruyxat', ...ex.questions.map(q => qator({ nom: q.body, izoh: `${q.votes || 0} ovoz${q.answered ? ' · javob berilgan' : ''}`, ikonka: 'yordam' }))) : bosh({ ikonka: 'yordam', nom: "Savol yo'q", matn: 'Savolingizni ustozga anonim yuboring.' })),
      ex.telegram && qator({ url: ex.telegram, nom: 'Telegram guruh', ikonka: 'telegram' }),
    ];
  }
  // Bugun
  const qism = [];
  if (st) {
    const steps = st.steps || [];
    const tayyor = steps.filter(x => x.state === 'done').length;
    const yoq = !st.is_today && !steps.some(x => x.state !== 'done');
    qism.push(
      h(
        'section.bugun-karta#d-bugun',
        h('span.belgi', st.is_today ? 'Bugungi dars' : yoq ? 'Bugun dars yo‘q' : st.current_label || 'Dars'),
        h('h2.h2', yoq && st.next_label ? 'Keyingi dars: ' + st.next_label : st.topic || st.current_label || 'Dars'),
        yoq && h('p.kichik', st.debts?.length ? `Bajarilmagan vazifalar: ${st.debts.length} ta — pastda.` : 'Hamma vazifa bajarilgan. Bo‘sh vaqtda mashq qiling.'),
        yoq && h('div.qator-amal', tugma('Mashq qilish', { href: '/sertifikat/kunlik', kichik: true }), tugma('Notes', { href: '/dars/notes', tur: 'oq', kichik: true })),
        steps.length > 0 && progress(tayyor, steps.length, { nom: 'Dars qadamlari' }),
        steps.length > 0 && h('p.kichik', `${tayyor} / ${steps.length} qadam`),
        steps.length > 0 && h('div.ruyxat', ...steps.map(x => qator({ url: qadamUrl(x), nom: x.title, izoh: x.sub, ikonka: x.state === 'done' ? 'tasdiq' : 'vazifa', belgi: x.state === 'late' ? 'Kechikkan' : x.chip }))),
      ),
    );
    if (st.debts?.length) qism.push(blok(`Qarzlar (${st.debts.length})`, { id: 'dq' }, h('div.ruyxat', ...st.debts.map(d => qator({ url: d.id ? '/dars/topshiriq/' + d.id : '/dars', nom: d.title, izoh: d.sub, ikonka: 'vazifa', belgi: 'Qarz' })))));
    if (!st.is_today && st.next_label && !yoq) qism.push(h('p.kichik', 'Keyingi dars: ' + st.next_label));
  }
  const gt = await api('web.gt.my', { token: S.token });
  const L = (gt.list || []).filter(t => t.open !== 0).sort((a, b) => (a.until || 9e15) - (b.until || 9e15));
  if (L.length) qism.push(blok('Ustoz topshiriqlari', { id: 'dt', barchasi: '/kabinet/vazifalar' }, h('div.ruyxat', ...L.slice(0, 6).map(t => qator({ url: vazifaUrl(t.gid), nom: t.title, izoh: [t.n && t.n + ' savol', t.until && 'muddat: ' + sana(t.until)].filter(Boolean).join(' · '), ikonka: 'vazifa', belgi: t.best != null ? t.best + '%' : null })))));
  return qism.length ? qism : bosh({ ikonka: 'dars', nom: 'Bugun dars yo‘q', matn: "Ustoz topshiriq bersa, shu yerda ko'rinadi.", amal: tugma('Mashq qilish', { href: '/sertifikat/kunlik' }) });
}

// A+ dars qadami → aniq amal (N1): o'qish — material, topshiriq — o'sha test, jonli — guruh/natija
function qadamUrl(x) {
  if (x.key === 'read') return '/dars/material';
  if (x.assignmentId) return '/dars/topshiriq/' + x.assignmentId;
  if (x.key === 'live') return x.href ? '/dars/jonli' : 'https://t.me/aplushuquq_bot?startapp=dars';
  return '/dars';
}
