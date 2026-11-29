import { DHN_CHAT_ID, logDhnMsg } from './tgmsg.mjs';
import { webTg } from './util.mjs';
// v10: Telegram xabarlari navbati — bitta Durable Object (TgOutbox, nomi "main").
// Nega: bepul tarifda bitta so'rov ichida ~50 tashqi so'rov chegarasi bor; guruhga 100 ta xabar yuborish
// navbatga qo'yiladi va alarm orqali har ~1,1 s da 25 tadan yuboriladi (Telegram limiti ~30/s).
// 429 — retry_after kutiladi; 403 (bot bloklangan) — foydalanuvchi D1 da `blocked` deb belgilanadi.
import { DurableObject } from 'cloudflare:workers';
// 25.10: `blocked` qiymati — 1: botni bloklagan yoki akkaunt o'chgan; 2: botda /start bosmagan («can't initiate conversation», Mini App orqali kirganlar). 25.10 gacha hammasi 1.
export const blockVal = res => (/initiate conversation/i.test(res?.description || '') ? 2 : 1);
import { AsyncLocalStorage } from 'node:async_hooks';

// 18.10: MUTE="1" (wrangler.toml [vars]) — bot o'zi yubormaydi (cron, ommaviy xabar, quiz/test, guruh postlari).
// Ruxsat: webhook ichidagi javoblar (REPLY.run) va ichki xabarlar (params._i: ustoz/admin ogohlantirishi, zaxira). Qaytarish: MUTE ni olib tashlab deploy.
export const REPLY = new AsyncLocalStorage();
const SEND_RE = /^(send|forward|copy)/; // 18.10 (poll): MUTE da ham DHN guruhiga (@DHN_CSU) xabarlar o'tadi — jadval va quiz

const BATCH = 25,
  GAP = 1100,
  MAX_TRIES = 5,
  OB_MAX = 2000; // OB_MAX — bitta /add so'rovida qabul qilinadigan xabarlar

export async function tgApi(env, method, params, file) {
  // 29.11 (DOY-0038): _ab — A+ boti nomidan (APLUS_BOT_TOKEN), _d — vaqti belgilangan xabar (navbatda boshqa xabarlarni ushlamaydi)
  const tok = params?._ab ? env.APLUS_BOT_TOKEN : env.BOT_TOKEN;
  if (params && (params._ab || params._d)) {
    params = { ...params };
    delete params._ab;
    delete params._d;
    // 29.11: navbatdagi e'lonlarda kanal nomi xato yozilgan edi (@huquq_jurayev) — yuborishda to'g'rilanadi
    for (const k of ['caption', 'text'])
      if (typeof params[k] === 'string') params[k] = params[k].replaceAll('@huquq_jurayev', '@huquq_juraev');
  }
  if (!tok) return { ok: false, description: 'no token' };
  if (webTg(params?.chat_id)) return { ok: true, result: { message_id: 0 }, muted: true }; // 14.11: veb-hisobda Telegram yo'q — yuborilmaydi, navbat qatori yopiladi
  const internal = params && params._i;
  if (internal) {
    params = { ...params };
    delete params._i;
  }
  if (
    env.MUTE === '1' &&
    SEND_RE.test(method) &&
    !internal &&
    !REPLY.getStore() &&
    Number(params?.chat_id) !== DHN_CHAT_ID
  )
    return { ok: true, result: { message_id: 0 }, muted: true }; // navbat qatori ham «yuborildi» deb o'chadi
  const url = (env.TG_API || 'https://api.telegram.org') + '/bot' + tok + '/' + method;
  let init;
  if (file) {
    // sendDocument: {name, text} yoki {name, data: Uint8Array, type} (v14: gzip)
    const fd = new FormData();
    for (const [k, v] of Object.entries(params)) fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
    fd.append(
      file.field || 'document',
      new Blob([file.data || file.text], { type: file.type || 'application/json' }),
      file.name,
    ); // v21: field 'photo' — chek rasmi
    init = { method: 'POST', body: fd };
  } else init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params) };
  try {
    const r = await fetch(url, init);
    return await r.json();
  } catch (e) {
    return { ok: false, error_code: 0, description: String(e?.message || e) };
  }
}

// v13: guruh chati xatosi — supergroupga o'tgan bo'lsa tg_chat yangi id ga, bot chiqarilgan/chat yo'q bo'lsa — tg_chat dan o'chiriladi
const GONE_RE = /chat not found|bot was kicked|bot is not a member|group chat was deactivated|PEER_ID_INVALID/i;
export function chatFixStmt(db, chat, res) {
  const mig = res?.parameters?.migrate_to_chat_id;
  if (mig) return db.prepare('UPDATE OR IGNORE tg_chat SET chat = ? WHERE chat = ?').bind(mig, chat);
  if (res?.error_code === 403 || (res?.error_code === 400 && GONE_RE.test(res.description || '')))
    return db.prepare('DELETE FROM tg_chat WHERE chat = ?').bind(chat);
  return null;
}
export async function chatFix(db, chat, res) {
  const st = db && chatFixStmt(db, chat, res);
  if (st)
    try {
      await st.run();
    } catch (e) {
      console.error('chatFix', e?.stack || e);
    }
}

export class TgOutbox extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(
        'CREATE TABLE IF NOT EXISTS q (id INTEGER PRIMARY KEY AUTOINCREMENT, m TEXT NOT NULL, p TEXT NOT NULL, f TEXT, tries INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0)',
      );
    });
  }

  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === '/add') {
      const { items } = await req.json(),
        all = items || [],
        drop = all.length - OB_MAX;
      for (const it of all.slice(0, OB_MAX)) {
        this.ctx.storage.sql.exec(
          'INSERT INTO q (m, p, f, at) VALUES (?, ?, ?, ?)',
          String(it.m),
          JSON.stringify(it.p),
          it.f ? JSON.stringify(it.f) : null,
          Number(it.at) || Date.now(),
        );
      }
      if (drop > 0) {
        // 16.11: jim tashlanmaydi — log va egasiga (SAYT_ADMINS) ichki ogohlantirish
        console.error('outbox: ' + drop + " ta xabar sig'madi (bitta so'rovda " + all.length + ')');
        const text =
          "⚠️ Bot navbati: bitta so'rovda " +
          all.length +
          ' ta xabar keldi, ' +
          drop +
          ' tasi yuborilmadi (chegara ' +
          OB_MAX +
          '). Birinchisi: ' +
          String(all[OB_MAX]?.p?.text || '').slice(0, 120);
        for (const id of String(this.env.SAYT_ADMINS || '')
          .split(/[\s,]+/)
          .map(Number)
          .filter(x => x > 0))
          this.ctx.storage.sql.exec(
            'INSERT INTO q (m, p, f, at) VALUES (?, ?, NULL, ?)',
            'sendMessage',
            JSON.stringify({ chat_id: id, text, _i: 1 }),
            Date.now(),
          );
      }
      // 29.11: vaqti belgilangan xabar (at) budilnikni kelajakka surgan bo'lsa ham, yangi xabar kutib qolmasin — eng yaqin vaqtga
      const cur = await this.ctx.storage.getAlarm(),
        next = Math.max(Date.now() + 50, Math.min(...all.slice(0, OB_MAX).map(it => Number(it.at) || 0)));
      if (!cur || cur > next) await this.ctx.storage.setAlarm(next);
      return Response.json({ ok: 1 });
    }
    if (u.pathname === '/info') {
      const n = this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM q').one().n;
      return Response.json({ ok: 1, n });
    }
    return new Response('nf', { status: 404 });
  }

  async alarm() {
    const sql = this.ctx.storage.sql,
      now = Date.now();
    const rows = sql.exec('SELECT id, m, p, f, tries FROM q WHERE at <= ? ORDER BY id LIMIT ?', now, BATCH).toArray();
    const blocked = [],
      chatSt = [],
      db = this.env.DB;
    // v14: bitta chat ichida tartib — qayta urinishga qolgan (at kelajakda) xabardan keyingilari ham kutadi
    const held = new Map(); // chat_id -> {id, at} (eng birinchi kutayotgan xabar)
    for (const h of sql.exec('SELECT id, at, p FROM q WHERE at > ? ORDER BY id', now).toArray()) {
      let c;
      let d;
      try {
        ({ chat_id: c, _d: d } = JSON.parse(h.p));
      } catch {
        continue;
      }
      if (!d && !held.has(c)) held.set(c, { id: h.id, at: h.at });
    }
    let wait = 0;
    for (const r of rows) {
      const p = JSON.parse(r.p),
        hd = held.get(p.chat_id);
      if (hd && hd.id < r.id) {
        sql.exec('UPDATE q SET at = ? WHERE id = ?', hd.at, r.id);
        continue;
      }
      const res = await tgApi(this.env, r.m, p, r.f ? JSON.parse(r.f) : null);
      if (res.ok) {
        sql.exec('DELETE FROM q WHERE id = ?', r.id);
        if (db && res.result?.message_id) await logDhnMsg(db, p.chat_id, res.result.message_id, now).catch(() => {});
        continue;
      } // v34: bot xabarlari DHN da tozalanadi
      const code = res.error_code || 0;
      this._lastErr = code + ' ' + String(res.description || '').slice(0, 120) + ' @' + now;
      if (code === 429) {
        wait = Math.max(wait, (res.parameters?.retry_after || 3) * 1000);
        break;
      }
      const mig = res.parameters?.migrate_to_chat_id;
      if (mig && p.chat_id < 0 && r.tries < 2) {
        // guruh supergroupga o'tgan — yangi id bilan qayta yuboriladi
        if (db) chatSt.push(chatFixStmt(db, p.chat_id, res));
        p.chat_id = mig;
        sql.exec('UPDATE q SET p = ?, tries = tries + 1, at = ? WHERE id = ?', JSON.stringify(p), now, r.id);
        continue;
      }
      if (
        code === 403 ||
        (code === 400 && /chat not found|user is deactivated|PEER_ID_INVALID/i.test(res.description || ''))
      ) {
        sql.exec('DELETE FROM q WHERE id = ?', r.id);
        if (p.chat_id > 0) {
          if (!p._ab) blocked.push([p.chat_id, blockVal(res)]);
        } else if (db) {
          const st = chatFixStmt(db, p.chat_id, res);
          if (st) chatSt.push(st);
        } // guruhdan chiqarilgan — keyin qayta urinilmaydi
        continue;
      }
      if (r.tries + 1 >= MAX_TRIES || code === 400) sql.exec('DELETE FROM q WHERE id = ?', r.id);
      else {
        const at = now + 5000 * (r.tries + 1);
        sql.exec('UPDATE q SET tries = tries + 1, at = ? WHERE id = ?', at, r.id);
        if (!held.has(p.chat_id)) held.set(p.chat_id, { id: r.id, at });
      }
    }
    try {
      const left0 = sql.exec('SELECT COUNT(*) n FROM q').one().n;
      if (db)
        await db
          .prepare("INSERT INTO kv (k, v) VALUES ('ob_stat', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
          .bind(JSON.stringify({ t: now, rows: rows.length, left: left0, wait, err: this._lastErr || '' }))
          .run();
    } catch (e) {
      console.error('ob_stat', e?.stack || e);
    }
    if (blocked.length && this.env.DB) {
      try {
        await this.env.DB.batch(
          blocked.map(([id, v]) => this.env.DB.prepare('UPDATE tg_user SET blocked = ? WHERE tg = ?').bind(v, id)),
        );
      } catch {}
    }
    if (chatSt.length)
      try {
        await db.batch(chatSt.filter(Boolean));
      } catch (e) {
        console.error('chatFix', e?.stack || e);
      }
    const left = sql.exec('SELECT MIN(at) t FROM q').one().t;
    if (left != null) await this.ctx.storage.setAlarm(Math.max(Date.now() + (wait || GAP), left));
  }
}

// Navbatga qo'shish (Worker yoki boshqa DO ichidan). items: [{m:'sendMessage', p:{chat_id, text, ...}, f?}]
// Bitta ishga tushirishda tashqi so'rovlar ≤ 50 (Cloudflare): xabarlar 250 ms oynada yig'ilib, bitta so'rov bilan navbatga qo'yiladi
//   debounce: har yangi xabar taymerni qayta boshlaydi — sikl (D1 so'rovlari bilan) tugagach bitta so'rov ketadi
export function enqueue(S, items) {
  if (!items.length || !S.env?.OUTBOX) return;
  if (!S._obq) {
    S._obq = [];
    let done;
    S._obp = S.later(
      new Promise(r => {
        done = r;
      }),
    );
    S._obFlush = () => {
      const all = S._obq;
      S._obq = null;
      clearTimeout(S._obT);
      const stub = S.env.OUTBOX.get(S.env.OUTBOX.idFromName('main'));
      done(stub.fetch('https://outbox/add', { method: 'POST', body: JSON.stringify({ items: all }) }).catch(() => {}));
    };
  }
  if (REPLY.getStore()) items = items.map(it => ({ ...it, p: { ...it.p, _i: 1 } })); // webhook javobi navbat orqali ketsa ham o'tadi
  S._obq.push(...items);
  clearTimeout(S._obT);
  S._obT = setTimeout(S._obFlush, S._obq.length >= 1500 ? 0 : 300);
  return S._obp;
}
