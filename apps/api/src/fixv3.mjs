// 05.10.2026 kechqurun — rasmiy davomat jurnallari (103/104/105-25) bo'yicha tuzatish (o'qituvchi tasdiqladi):
//   1) Abdumannonov Dilshod — rasmiy 105 jurnalida bor, MEHMON'ga xato ko'chirilgan edi → 105 ga qaytariladi (Premium/natijalar bilan; jamoasiz — keyin ustoz tasdig'i)
//   2) ismlar jurnaldagidek «Familiya Ism» (stud.merge — natija, arxiv, Premium, Telegram bog'lanishi bilan)
//   3) ro'yxat matnlari yangi ismlar bilan (jamoalar o'zgarmaydi; eski kalitlar alias bo'lib qoladi)
import { ADMIN_NAMES, canonName, simKey } from './names.mjs';
import { parseRoster } from './roster.mjs';
import { groupCfg } from './group.mjs';
import { moveProfile } from './tg.mjs';
import { stokDropFor } from './stok.mjs';
import { enqueue } from './outbox.mjs';
import { now } from './util.mjs';

const REN = {
  105: {
    'Sanginov Yunusjon': ['sanginov yunusbek', 'yunusbek sanginov'],
    'Maʼrifjonov Jamshidbek': ['maʼrufjonov jamshid', "ma'rufjonov jamshid"],
    'Obloqulov Sherozi': ['oblaqulov sherozi'],
  },
  103: {
    'Normatova Odina': ['abdugʻaniyevna odina', 'odina abdugʻaniyevna', 'odina normatova'],
    'Abdullayev Rasulbek': ['abdullayev rasul', 'rasul abdullayev'],
    'Ismoilova Mubinabonu': ['ismoilova mubina'],
    'Raimjonova Durdonaxon': ['raimjonova durdona'],
    'Usmonov Jafarbek': ['usmonov jafar', 'jafar usmonov'],
  },
  104: {
    'Rahmonaliyev Abdulaziz': ['abdulaziz sherzodovich'],
    'Islomov Ruslan': ['islomov ruslanbek', 'ruslanbek islomov'],
  },
};
export async function fixV3(S, dry) {
  if (
    !dry &&
    !(await S.db.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('fix_v3', ?)").bind(String(now())).run()).meta.changes
  )
    return { err: 'done' };
  const rep = { back: null, ren: [], roster: {} };
  // 1) Abdumannonov → 105
  const from = 'a:MEHMON:abdumannonov dilshod',
    to = 'a:105:abdumannonov dilshod';
  const u = await S.db.prepare('SELECT tg, lang FROM tg_user WHERE pk = ?').bind(from).first();
  rep.back = u ? 'tg ' + u.tg : 'tg yo‘q';
  if (!dry) {
    await moveProfile(S, from, to);
    if (u) {
      await S.db.prepare("UPDATE tg_user SET gr = '105', pk = ? WHERE tg = ?").bind(to, u.tg).run();
      await stokDropFor(S, u.tg).catch(() => {});
      enqueue(S, [
        {
          m: 'sendMessage',
          p: {
            chat_id: u.tg,
            text:
              u.lang === 'ru'
                ? 'ℹ️ Вы возвращены в группу 105 (по официальному журналу). Premium и результаты сохранены.'
                : u.lang === 'en'
                  ? 'ℹ️ You have been returned to group 105 (per the official register). Premium and results are kept.'
                  : 'ℹ️ Siz rasmiy jurnal bo‘yicha 105-guruhga qaytarildingiz. Premium va natijalaringiz saqlandi.',
          },
        },
      ]);
    }
  }
  // 2) ismlar
  for (const [g, m] of Object.entries(REN))
    for (const [toName, froms] of Object.entries(m))
      for (const f of froms) {
        const has = await S.db
          .prepare('SELECT 1 FROM prog WHERE k = ? UNION SELECT 1 FROM tg_user WHERE pk = ? LIMIT 1')
          .bind('a:' + g + ':' + f, 'a:' + g + ':' + f)
          .first();
        const logHas = await S.db.prepare('SELECT 1 FROM log WHERE lower(name) = ? LIMIT 1').bind(f).first();
        if (!has && !logHas) continue;
        if (dry) {
          rep.ren.push(g + ': ' + f + ' → ' + toName);
          continue;
        }
        const r = await ADMIN_NAMES['stud.merge'](S, { gr: g, from: f, to: toName });
        await S.db.prepare('UPDATE log SET name = ? WHERE lower(name) = ?').bind(canonName(toName), f).run();
        rep.ren.push(g + ': ' + f + ' → ' + toName + (r.err ? ' ✗' + r.err : ''));
      }
  // 3) ro'yxat matni
  for (const [g, m] of Object.entries(REN)) {
    const c = await groupCfg(S, g);
    let text = c.rosterText || '';
    if (!text) continue;
    for (const [toName, froms] of Object.entries(m))
      for (const f of froms) {
        const re = new RegExp(
          '(^|[:,;]\\s*)' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s*([,;\\n]|$))',
          'gim',
        );
        text = text.replace(re, (_, p) => p + toName);
      }
    const p = parseRoster(c, text);
    rep.roster[g] = { n: p.list.length, bad: p.bad, changed: text !== c.rosterText };
    if (!dry && p.list.length) {
      c.roster = { ...(c.roster || {}), ...p.roster };
      c.rosterList = p.list;
      c.rosterText = text;
      await S.set('cfg_' + g, c);
    }
  }
  if (!dry) await S.set('fix_v3_rep', rep);
  return { ok: 1, dry: dry ? 1 : 0, ...rep };
}
export const ADMIN_FIXV3 = {
  async 'fix.v3'(S, b) {
    return fixV3(S, !!b.dry);
  },
};
