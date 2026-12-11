// Diplom va sertifikat (11.12.2026): eski /diploma.html?d= o'rniga — v21-A uslubida, chop etish (PDF) uchun tayyor.
// Uch til saqlandi (o'zbek, rus, ingliz), chunki diplom tashqi joylarga ko'rsatiladi. API o'zgarmaydi: dip.get.
import './diplom.css';
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { tugma } from '../ui/komponent.js';

const T = {
  uz: { title: 'DIPLOM', team: 'Oyning eng yaxshi jamoasi', stud: 'Oyning eng yaxshi talabasi', lead: 'Ushbu diplom bilan taqdirlanadi', wTeam: '«{g}» guruhida {m} oyi yakunlari bo‘yicha jamoa ligasida birinchi o‘rinni egallagani ({s} ball) uchun.', wStud: '«{g}» guruhida {m} oyi yakunlari bo‘yicha shaxsiy ligada birinchi o‘rinni egallagani ({s} ball) uchun.', mem: 'Jamoa a’zolari: ', teamOf: 'Jamoa: ', sig: 'O‘qituvchi', course: 'Jinoyat huquqi', none: 'Diplom topilmadi.', err: 'Tarmoq xatosi. Qayta urinib ko‘ring.', print: 'Chop etish yoki PDF', cTitle: 'SERTIFIKAT', cKind: 'Doyse sertifikati', cLead: 'Ushbu sertifikat beriladi', wCert: '«{f}» fanidan Doyse platformasida muntazam mashg‘ulotlar orqali «{r}» unvoniga erishgani ({s} XP) uchun.', cSig: 'Doyse platformasi', rk: {} },
  ru: { title: 'ДИПЛОМ', team: 'Лучшая команда месяца', stud: 'Лучший студент месяца', lead: 'Настоящим дипломом награждается', wTeam: 'за первое место в командной лиге группы «{g}» по итогам месяца: {m} ({s} баллов).', wStud: 'за первое место в личной лиге группы «{g}» по итогам месяца: {m} ({s} баллов).', mem: 'Состав команды: ', teamOf: 'Команда: ', sig: 'Преподаватель', course: 'Уголовное право', none: 'Диплом не найден.', err: 'Ошибка сети. Попробуйте ещё раз.', print: 'Печать или PDF', cTitle: 'СЕРТИФИКАТ', cKind: 'Сертификат Doyse', cLead: 'Настоящий сертификат выдан', wCert: 'за достижение звания «{r}» по дисциплине «{f}» на платформе Doyse благодаря регулярным занятиям ({s} XP).', cSig: 'Платформа Doyse', rk: { Bronza: 'Бронза', Kumush: 'Серебро', Oltin: 'Золото', Olmos: 'Алмаз' } },
  en: { title: 'DIPLOMA', team: 'Best team of the month', stud: 'Best student of the month', lead: 'This diploma is awarded to', wTeam: 'for first place in the team league of group «{g}» for {m} ({s} points).', wStud: 'for first place in the personal league of group «{g}» for {m} ({s} points).', mem: 'Team members: ', teamOf: 'Team: ', sig: 'Teacher', course: 'Criminal Law', none: 'Diploma not found.', err: 'Network error. Please try again.', print: 'Print or PDF', cTitle: 'CERTIFICATE', cKind: 'Doyse certificate', cLead: 'This certificate is presented to', wCert: 'for reaching the «{r}» rank in «{f}» on the Doyse platform through regular practice ({s} XP).', cSig: 'Doyse platform', rk: { Bronza: 'Bronze', Kumush: 'Silver', Oltin: 'Gold', Olmos: 'Diamond' } },
};
const f = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

export default async function diplom({ query }) {
  const id = String(query?.get('d') || '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 16);
  let L = T[query?.get('l')] ? query.get('l') : 'uz';
  const r = id ? await api('dip.get', { d: id }) : { err: 'id' };
  const D = r.ok ? r.dip : null;
  const varaq = h('div.dip');
  const tugmaJoy = h('span');
  const chiz = () => {
    const t = T[L];
    document.documentElement.lang = L;
    mount(tugmaJoy, tugma(t.print, { onclick: () => window.print(), ikonka: 'maqola' }));
    if (!D) return mount(varaq, h('p.dip-yoq', r.err === 'net' ? t.err : t.none));
    const m = D.monName?.[L] || D.mon;
    const team = D.kind === 'team',
      cert = D.kind === 'cert';
    const dt = new Date(D.ts || Date.now()).toLocaleDateString('ru-RU');
    document.title = 'Doyse — ' + (cert ? t.cTitle : t.title) + ' — ' + D.name;
    mount(
      varaq,
      h(
        'div.dip-ichi',
        h('div.dip-brend', h('span.dip-papka'), h('strong', 'doyse'), ' · ', cert ? D.fan : t.course),
        h('div', h('h1.dip-sarlavha', cert ? t.cTitle : t.title), h('p.dip-tur', cert ? t.cKind : team ? t.team : t.stud)),
        h(
          'div.dip-markaz',
          h('p.dip-lead', cert ? t.cLead : t.lead),
          h('p.dip-ism', team ? '«' + D.name + '»' : D.name),
          h('hr'),
          h('p.dip-nima', cert ? f(t.wCert, { f: D.fan, r: t.rk[D.rank] || D.rank, s: D.score }) : f(team ? t.wTeam : t.wStud, { g: D.gr, m, s: D.score })),
          team && D.members?.length ? h('p.dip-azo', t.mem + D.members.join(', ')) : null,
          !team && D.team ? h('p.dip-azo', t.teamOf + D.team) : null,
        ),
        h('div.dip-oyoq', h('span', cert ? t.cSig : t.sig), h('span.dip-muhr', String(D.mon || '').replace('-', '·')), h('span', cert ? dt : D.gr + ' · ' + m)),
      ),
    );
  };
  const til = h(
    'select.kiritma.kiritma--kichik',
    {
      'aria-label': 'Til',
      onchange: e => {
        L = e.target.value;
        history.replaceState(null, '', '/diplom?d=' + id + '&l=' + L);
        chiz();
      },
    },
    [['uz', 'O‘zbekcha'], ['ru', 'Русский'], ['en', 'English']].map(([v, n]) => h('option', { value: v, selected: v === L }, n)),
  );
  chiz();
  return { title: 'Diplom', node: h('div.dip-sahifa', h('div.dip-panel', h('a.btn.btn--oq', { href: '/' }, 'Doyse'), h('span.dip-bosh'), til, tugmaJoy), varaq) };
}
