// v20 (06.10): seminarchi ustoz huquqlari — faqat o'z guruhlari. Ro'yxatda yo'q amal — rad etiladi (standart: taqiq).
// Admin uchun hech narsa o'zgarmaydi. Taqiqlangan: to'lov/Premium, ommaviy xabar, server/zaxira/parollar, boshqa guruhlar.
import { loadRecord } from './results.mjs';
import { ARCH_SLIM } from './group.mjs';

// jonli xona amallari — xonaning guruhi tekshiriladi
const ROOM_A = new Set([
  'dk.cmd',
  'dk.state',
  'ses.push',
  'ses.data',
  'ses.end',
  'ses.unlock',
  'ses.buy',
  'ses.plan',
  'ses.approve',
  'ses.reject',
  'ses.kick',
  'ses.unkick',
  'ses.cmd',
  'ses.pult',
  'ses.watch',
  'ses.report',
  'dk.view',
]); // v33: pult, hisobot, doska holati
// guruh bo'yicha amallar — b.gr (yoki b.g) majburiy va ustozning guruhida bo'lishi kerak
const GR_A = new Set([
  'qvz.new',
  'qvz.list',
  'qvz.del',
  'ses.open',
  'teams.set',
  'open.set',
  'roster.get',
  'roster.set',
  'roster.addOne',
  'roster.del',
  'att.journal',
  'hw.list',
  'nz.get',
  'nz.set',
  'act.report',
  'act.inactive',
  'stud.list',
  'stud.find',
  'stud.card',
  'stud.merge',
  'teacher.daily',
  'liga.set',
  'liga.add',
  'liga.rebuild',
  'ko.start',
  'sub.list',
  'dhn.report',
  'grp.link',
  'grp.tmax',
  'grp.masof',
  'mem.list',
  'mem.team',
  'mem.kick',
  'mem.move',
  'mem.jreq',
  'stud.nudge',
  'stud.nudge.log',
  'mem.orph',
  'mem.add',
]); // 14.10: jurnalda bor/Guruhimda yo'q — ustoz o'z guruhiga guruhsiz talabani qo'shadi   // v33: talabaga maqtov/eslatma   // v31: seminar guruhi a'zoligi (mem.add, acct.move — faqat admin)   // v22: «Talaba ko'zi», o'z guruhi Premium ro'yxati (faqat ko'rish)
// arxiv yozuvi bo'yicha (b.id)
const ID_A = new Set(['arch.att', 'hw.make']); // v33: Vazifa tabi — o'z guruhi seminari uchun uyga vazifani (qayta) berish
// guruhsiz, xavfsiz (16.11: dhn.topics.set — faqat admin, ro'yxatda yo'q; dhn.cls.* — egasi dhn.mjs da tekshiriladi)
const FREE_A = new Set([
  'grp.mnew',
  'logout',
  'whoami',
  'bank.all',
  'pn.today',
  'dhn.cls.new',
  'dhn.cls.go',
  'dhn.cls.res',
  'dhn.cls.end',
  'dhn.cls.list',
  'dhn.topics.get',
  'dk.pair',
  'dk.list',
  'dk.del',
  'dk.live',
  'dk.name',
  'ses.tpl',
  'ses.plans',
  'ses.plan.save',
  'ses.plan.del',
  'sem.weak',
]); // v33: konstruktor, «Mening rejalarim» (egasi bo'yicha), zaif mavzular (o'z guruhlari — b._au)   // DHN Sinf Blitsi (QR) — har ustoz o'z sessiyasi   // v22: pn.today — o'z guruhlari bilan cheklangan (b._au)

export async function teacherCall(S, a, b, au, ADMIN) {
  const mine = g => au.groups.includes(String(g));
  const mineR = r => r && (r.lec ? r.lec.some(mine) : mine(r.gr)); // ma'ruza xonasi/yozuvi — guruhlaridan birining ustozi ham boshqaradi (20.10 poll)
  if (a === 'ses.open' && b.lec != null && !(Array.isArray(b.lec) && b.lec.every(mine))) return { err: 'role' };
  if (FREE_A.has(a)) return ADMIN[a](S, b);
  // v22: ustoz o'z guruhiga ommaviy xabar (avval o'ziga sinov); tarix — faqat o'z guruhlari
  if (a === 'bc.list') return ADMIN[a](S, b);
  if (a === 'bc.count' || a === 'bc.test' || a === 'bc.send')
    return b.aud === 'gr' && mine(b.gr) ? ADMIN[a](S, b) : { err: 'role' };
  if (a === 'cfg') {
    // faqat o'z guruhlari
    const r = await ADMIN.cfg(S, b);
    if (r?.groups) r.groups = Object.fromEntries(Object.entries(r.groups).filter(([g]) => mine(g)));
    return r;
  }
  if (a === 'arch.list') {
    const { results } = await S.db
      .prepare(b.slim ? ARCH_SLIM + ' LIMIT 400' : 'SELECT json FROM arch ORDER BY ts DESC, rowid DESC LIMIT 400')
      .all(); // 22.10: slim — panel uchun yengil
    const L = [];
    for (const x of results) {
      let r;
      try {
        r = JSON.parse(x.json);
      } catch {
        continue;
      }
      if (mineR(r)) L.push(x.json);
      if (L.length >= 150) break;
    }
    return '{"ok":1,"list":[' + L.join(',') + ']}';
  }
  if (ROOM_A.has(a)) {
    const r = await S.get(
      'rm_' +
        String(b.room || '')
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 6),
    );
    return mineR(r) ? ADMIN[a](S, b) : { err: 'role' };
  }
  if (a === 'ses.liga') {
    let g = '';
    if (b.id) g = (await loadRecord(S, String(b.id)))?.gr || '';
    else if (b.room)
      g =
        (
          await S.get(
            'rm_' +
              String(b.room)
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, '')
                .slice(0, 6),
          )
        )?.gr || '';
    return g && mine(g) ? ADMIN[a](S, b) : { err: 'role' };
  }
  if (ID_A.has(a)) {
    const r = await loadRecord(S, String(b.id || ''));
    return mineR(r) ? ADMIN[a](S, b) : { err: 'role' };
  }
  if ((a === 'stud.find' || a === 'stud.list') && !b.gr && !b.g) b = { ...b, gr: au.groups[0] }; // qidiruv — o'z guruhida
  if (GR_A.has(a)) {
    const g = b.gr ?? b.g;
    if (g == null || g === '' || !mine(g)) return { err: 'role' };
    if (b.g != null && b.gr != null && !mine(b.g)) return { err: 'role' };
    return ADMIN[a](S, b);
  }
  return { err: 'role' };
}
