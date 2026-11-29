// v21 (08.10 poll #20): shtab — ommaviy xabar (avval o'zimga sinov → «N kishiga», takrorsiz), amallar jurnali, savol shikoyatlari.
// Hammasi kv da (migratsiyasiz): bc_<id> — xabar va kimga yuborilgani; bct_<hash> — sinovdan o'tgan matn;
// al_<ts36>_<r> — amal (kim, nima, qachon); qr_<ts36>_<r> — talaba shikoyati.
import { dayTK, miniUrl } from './util.mjs';
import { now, rnd, str, strML, sha, rateOk } from './util.mjs';
import { enqueue } from './outbox.mjs';
import { isGroup } from './game.mjs';
import { escHtml } from './i18n.mjs';
import { withFooter } from './footer.mjs'; // 21.10: havolalar qatori
import { whoAuth } from './premium.mjs';
import { optOn } from './engage.mjs';

const ts36 = (t = now()) => t.toString(36).padStart(9, '0');
const appUrl = env => miniUrl(env);
const msg = (chat, text, kb) => ({
  m: 'sendMessage',
  p: { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(kb ? { reply_markup: kb } : {}) },
});
async function kvList(S, pre, limit = 100, before = '') {
  const hi = before && before.startsWith(pre) ? before : pre + '￿';
  const { results } = await S.db
    .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ? ORDER BY k DESC LIMIT ?')
    .bind(pre, hi, limit)
    .all();
  return results
    .map(r => {
      try {
        return { k: r.k, ...JSON.parse(r.v) };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}
const admins = async S => (await S.db.prepare("SELECT tg FROM tg_user WHERE r = 't' AND blocked = 0").all()).results;
// v22: «o'zimga sinov» — admin: shtabga ulangan admin akkaunt(lar); ustoz: o'zining Telegram akkaunti (r = 'w', opt.tid)
async function selfTo(S, au) {
  if (!au || au.admin) return admins(S);
  const { results } = await S.db.prepare("SELECT tg, opt FROM tg_user WHERE r = 'w' AND blocked = 0").all();
  return results.filter(u => {
    try {
      return JSON.parse(u.opt || '{}').tid === au.t;
    } catch {
      return false;
    }
  });
}

// ---------- amallar jurnali ----------
// Faqat odam bajaradigan muhim amallar yoziladi (avtomatik sinxron — arch.add, jonli seminar oqimi — ses.push/ses.data yozilmaydi)
const LOG_A = new Set([
  'ko.start',
  'arch.clear',
  'arch.rescue',
  'bk.import',
  'bk.restore',
  'bc.send',
  'bc.test',
  'groups.set',
  'ham.post',
  'hw.make',
  'lead.regroup',
  'liga.add',
  'liga.rebuild',
  'liga.set',
  'nz.set',
  'open.set',
  'pay.approve',
  'plan.free',
  'plan.ponly',
  'grp.masof',
  'grp.mnew',
  'plan.set',
  'qr.set',
  'qz.del',
  'qz.reset',
  'qz.save',
  'roster.addOne',
  'roster.apply',
  'roster.del',
  'roster.set',
  'ses.approve',
  'ses.end',
  'ses.kick',
  'ses.open',
  'ses.reject',
  'ses.unkick',
  'srv.errclear',
  'stud.merge',
  'sub.grant',
  'tch.del',
  'tch.set',
  'teams.set',
  'tg.post',
  'tg.req',
  'tg.setup',
  'tg.unlink',
  'tg.unteach',
  'pay.ok',
  'pay.no',
  'tch.approve',
  'tch.reject',
  'tch.msg',
  'grow.run',
  'retain.run',
  'learn.run',
  'engage.run',
]);
export async function logAdmin(S, au, a, b, res, force) {
  if (!force && !LOG_A.has(a)) return;
  const d = {};
  for (const k of ['gr', 'g', 'room', 'id', 'pk', 'name', 'n', 'days', 'st'])
    if (b[k] != null && typeof b[k] !== 'object') d[k] = str(b[k], 60);
  const rec = { t: now(), who: au?.admin ? 'Admin' : au?.name || 'Bot', a, d, ok: res && !res.err ? 1 : 0 };
  await S.db
    .prepare('INSERT INTO kv (k, v) VALUES (?, ?)')
    .bind('al_' + ts36() + '_' + rnd(4), JSON.stringify(rec))
    .run()
    .catch(() => {});
}

// ---------- ommaviy xabar ----------
async function audience(S, aud, gr) {
  const base = "SELECT u.tg, u.pk, u.name, u.gr, u.opt FROM tg_user u WHERE u.r = 's' AND u.blocked = 0";
  if (aud === 'inc')
    return (
      await S.db
        .prepare(
          "SELECT tg, pk, name, gr, opt FROM tg_user WHERE r = 's' AND blocked = 0 AND (st IS NULL OR st <> 'ok')",
        )
        .all()
    ).results;
  const ok = base + " AND u.st = 'ok'";
  if (aud === 'gr')
    return isGroup(gr)
      ? (
          await S.db
            .prepare(
              "SELECT u.tg, u.pk, u.name, u.gr, u.opt FROM tgu u WHERE u.r = 's' AND u.blocked = 0 AND u.st = 'ok' AND u.gr = ? GROUP BY u.tg",
            )
            .bind(gr)
            .all()
        ).results
      : []; // v31: a'zolik (talabaning joriy fani boshqa bo'lsa ham)
  if (aud === 'prem' || aud === 'free') {
    const t = now(),
      q =
        ok +
        ' AND ' +
        (aud === 'prem' ? '' : 'NOT ') +
        'EXISTS (SELECT 1 FROM sub s WHERE s.pk = u.pk AND s.until > ?)';
    return (await S.db.prepare(q).bind(t).all()).results;
  }
  return (await S.db.prepare(ok).all()).results; // all, hamma
}
// 26.11 (DOY-0027 3e, egasi «Hammaga»): A+ boti orqali — Doyse botida (aud 'all') yo'q A+ foydalanuvchilari. Shu bazadagi A+ jadvallari;
// yuborishni A+ cron o'zi qiladi (broadcasts status 'scheduled', segment 'doysesiz' — A+ group.ts broadcastTargets bilan bir xil shart).
const AP_ONLY =
  "FROM profiles p WHERE p.telegram_id IS NOT NULL AND p.bot_enabled = 1 AND NOT EXISTS (SELECT 1 FROM tg_user u WHERE u.tg = p.telegram_id AND u.r = 's' AND u.blocked = 0 AND u.st = 'ok')";
async function apOnlyCount(S) {
  try {
    return Number((await S.db.prepare('SELECT count(*) n ' + AP_ONLY).first())?.n) || 0;
  } catch {
    return 0; // A+ jadvallari yo'q baza (sinov)
  }
}
const AUD = {
  hamma: 'Hammaga (Doyse + A+)',
  all: 'Barcha talabalar',
  gr: 'Guruh',
  prem: 'Premium',
  free: 'Premiumsiz',
  inc: 'Ro‘yxatni tugatmaganlar',
};
const bcText = b => strML(b.text, 3500).trim(); // v23: qator ko'chishlari saqlanadi
const bcKb = (env, b) =>
  b.btn
    ? { inline_keyboard: [[{ text: str(b.btn, 40) || '📲 Doyse ni ochish', web_app: { url: appUrl(env) } }]] }
    : undefined;

export const ADMIN_SHTAB21 = {
  async 'bc.count'(S, b) {
    const r = await audience(S, b.aud, String(b.gr || '')),
      ap = b.aud === 'hamma' ? await apOnlyCount(S) : 0;
    return {
      ok: 1,
      n: r.length + ap,
      off: r.filter(u => !optOn(u, 'promo')).length,
      ...(b.aud === 'hamma' ? { ap } : {}),
    };
  },
  // 1) o'zimga sinov — shtabga ulangan admin akkaunt(lar)iga; shu matn+tugma sinovdan o'tgan deb belgilanadi
  async 'bc.test'(S, b) {
    const text = bcText(b);
    if (!text) return { err: 'text' };
    const to = await selfTo(S, b._au);
    if (!to.length) return { err: 'noadmin' };
    enqueue(
      S,
      to.map(u => msg(u.tg, withFooter('🧪 <b>SINOV</b> (faqat sizga)\n\n' + escHtml(text)), bcKb(S.env || {}, b))),
    );
    const h = await sha(text + '|' + (b.btn || ''));
    await S.set('bct_' + h, now());
    return { ok: 1, h, n: to.length };
  },
  // 2) yuborish — faqat sinovdan o'tgan matn; shu matn avval yuborilgan bo'lsa — faqat hali olmaganlarga (takrorsiz)
  async 'bc.send'(S, b) {
    if (!rateOk('bc', 6)) return { err: 'slow' };
    const text = bcText(b);
    if (!text) return { err: 'text' };
    const h = await sha(text + '|' + (b.btn || ''));
    if (!(await S.get('bct_' + h))) return { err: 'notest' };
    const id = 'bc_' + h.slice(0, 16),
      prev = (await S.get(id)) || {
        text,
        btn: b.btn || '',
        aud: b.aud,
        gr: b.gr || '',
        ts: now(),
        sent: [],
        skipped: [],
        by: b._au?.admin ? 'Admin' : b._au?.name || '',
      };
    const got = new Set(prev.sent),
      list = await audience(S, b.aud, String(b.gr || '')),
      out = [],
      skip = [];
    for (const u of list) {
      if (got.has(u.tg)) continue;
      if (b.aud !== 'inc' && !optOn(u, 'promo')) {
        skip.push(u.tg);
        continue;
      } // «Takliflar» o'chirilgan
      out.push(msg(u.tg, withFooter(escHtml(text)), bcKb(S.env || {}, b)));
      prev.sent.push(u.tg);
    }
    prev.skipped = [...new Set([...(prev.skipped || []), ...skip])].filter(x => !got.has(x));
    prev.last = now();
    prev.rounds = (prev.rounds || 0) + 1;
    if (b.aud === 'hamma' && !prev.ap) {
      // A+ qismi — bir marta (keyingi «Yuborish» faqat Doyse botida hali olmaganlarga)
      try {
        const r = await S.db
          .prepare(
            "INSERT INTO broadcasts (segment, body, button_text, button_path, status, tested_at, scheduled_at) VALUES ('doysesiz', ?, ?, ?, 'scheduled', strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')) RETURNING id",
          )
          .bind(text.slice(0, 4000), b.btn ? str(b.btn, 40) : null, b.btn ? '/app' : null)
          .first();
        prev.ap = r?.id || 0;
      } catch (e) {
        console.error('bc aplus', e?.stack || e);
        prev.ap = 0;
      }
    }
    await S.set(id, prev);
    enqueue(S, out);
    // v32 (audit C): ommaviy xabar limitsiz ketadi, lekin shu kungi hisobga kiradi — keyin reklama/eslatma ustma-ust tushmaydi
    if (out.length) {
      const day = dayTK();
      try {
        await S.db.batch(
          out.map(x =>
            S.db
              .prepare('INSERT INTO cap (tg, day, n) VALUES (?, ?, 1) ON CONFLICT(tg, day) DO UPDATE SET n = n + 1')
              .bind(Number(x.p.chat_id), day),
          ),
        );
      } catch (e) {
        console.error('bc cap', e?.stack || e);
      }
    }
    return {
      ok: 1,
      id,
      n: out.length,
      total: prev.sent.length,
      skipped: skip.length,
      already: got.size,
      ...(b.aud === 'hamma' ? { ap: prev.ap || 0 } : {}),
    };
  },
  async 'bc.list'(S, b) {
    const au = b?._au,
      mineOnly = au && !au.admin; // v22: ustoz — faqat o'z guruhlariga yuborilganlar
    return {
      ok: 1,
      list: (await kvList(S, 'bc_', 30))
        .filter(x => !mineOnly || (x.aud === 'gr' && (au.groups || []).includes(x.gr)))
        .sort((a, c) => (c.last || c.ts) - (a.last || a.ts))
        .map(x => ({
          id: x.k,
          text: str(x.text, 300),
          aud: AUD[x.aud] || x.aud,
          gr: x.gr,
          ts: x.ts,
          last: x.last,
          sent: (x.sent || []).length,
          skipped: (x.skipped || []).length,
        })),
    };
  },
  async 'al.list'(S, b) {
    const list = await kvList(S, 'al_', 150, String(b.before || ''));
    return { ok: 1, list };
  },
  async 'qr.list'(S, b) {
    const all = await kvList(S, 'qr_', 200);
    return {
      ok: 1,
      list: b.all ? all : all.filter(x => x.st !== 'done'),
      open: all.filter(x => x.st !== 'done').length,
    };
  },
  async 'qr.set'(S, b) {
    const k = String(b.k || '');
    if (!k.startsWith('qr_')) return { err: 'k' };
    const v = await S.get(k);
    if (!v) return { err: 'none' };
    if (b.st === 'del') {
      await S.del(k);
      return { ok: 1 };
    }
    v.st = b.st === 'done' ? 'done' : 'new';
    v.note = str(b.note, 300) || v.note || '';
    v.done = now();
    await S.set(k, v);
    return { ok: 1 };
  },
};

// ---------- talaba: savoldagi xato haqida shikoyat ----------
export const PUBLIC_SHTAB21 = {
  async 'q.report'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('qr:' + w.pk, 3)) return { err: 'slow' };
    const day = new Date(now() + 5 * 3600e3).toISOString().slice(0, 10),
      dk = 'qrn_' + day + '_' + w.pk,
      n = Number(await S.get(dk, 0)) || 0;
    if (n >= 10) return { err: 'limit' };
    const rec = {
      t: now(),
      pk: w.pk,
      name: w.name,
      gr: w.gr,
      id: str(b.id, 40),
      q: str(b.q, 400),
      txt: str(b.txt, 600),
      mode: str(b.mode, 20),
      st: 'new',
    };
    if (!rec.txt && !rec.id) return { err: 'text' };
    await S.set('qr_' + ts36() + '_' + rnd(4), rec);
    await S.set(dk, n + 1);
    enqueue(
      S,
      (await admins(S)).map(u =>
        msg(
          u.tg,
          '⚠️ <b>Savol shikoyati</b> · ' +
            escHtml(w.name) +
            ' (' +
            escHtml(w.gr) +
            ')\n' +
            (rec.q ? '<i>' + escHtml(rec.q.slice(0, 200)) + '</i>\n' : '') +
            escHtml(rec.txt || '—') +
            '\n\nShtab → 🛠 Shikoyatlar',
        ),
      ),
    );
    return { ok: 1 };
  },
};
