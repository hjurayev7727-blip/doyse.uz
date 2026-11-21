// v9: RoomHub — bitta jonli seminar xonasi uchun Durable Object (WebSocket markazi, Hibernation API).
// Talaba telefonlari va shtab doimiy WebSocket bilan ulanadi:
//   * holat o'zgarganda (ses.push, qo'shilish, chetlatish, muddat tugashi) server hammaga yangi holatni YUBORADI —
//     telefonlar har 1,5 s so'rab turmaydi (bepul tarif limiti ~40 barobar kam sarflanadi);
//   * javob/qo'shilish ham shu ulanish orqali (RPC: {id, a, ...} -> {id, r}); 20 ta xabar = 1 so'rov hisoblanadi.
// Ma'lumotlar manbai o'zgarmagan — D1 (room.mjs dagi bir xil funksiyalar ishlatiladi).
// v33 (src/sem33.mjs): server boshqaradigan seminar — pult buyrug'i (ses.cmd, /cmd) shu yerda navbat bilan (lock) bajariladi,
//   muddat / «hamma javob berdi» / keyingi savol — alarm (telefon uxlasa ham); doska (faqat ko'rish kaliti) — 'v' roli, holat {t:'bd'};
//   javoblar soni {t:'ba'} (doska va pult), «👀 Ustoz kuzatyapti» {t:'watch'} — bitta talabaga.
import { DurableObject } from 'cloudflare:workers';
import { foReady } from './fo.mjs';
import { Store } from './store.mjs';
import { loadGroups } from './game.mjs';
import { cleanSid } from './util.mjs';
import { canRoom, authOf } from './auth.mjs';
import { PUBLIC_ROOM, ADMIN_ROOM } from './room.mjs';
import { ADMIN_S33, runCmd, tick, dueOf, people, boardState, EARLY } from './sem33.mjs';
import { isViewKey } from './doska.mjs';
import { count, flush, logErr } from './ops.mjs';

const S_ACT = new Set(['st', 'join', 'ans', 'roomev', 'exit', 'soya']);
const T_ACT = new Set([
  'ses.push',
  'ses.data',
  'ses.kick',
  'ses.unkick',
  'ses.end',
  'ses.unlock',
  'ses.buy',
  'ses.plan',
  'ses.approve',
  'ses.reject',
  'ses.cmd',
  'ses.pult',
  'ses.watch',
]);
const NO_DK = new Set(['ses.cmd', 'ses.watch']); // v33: eski doska kaliti (dk) — pult buyruqlari faqat ustoz telefonidan
const RATE = 40; // 10 soniyada bitta ulanishdan maksimal xabar
const REAUTH = 30 * 60e3; // shtab tokeni har 30 daqiqada qayta tekshiriladi

const send = (ws, o) => {
  try {
    ws.send(typeof o === 'string' ? o : JSON.stringify(o));
  } catch {}
};
const code6 = v =>
  String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);

export class RoomHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(() => foReady(env) || Promise.resolve()); // 19.11: XOH/KH/FH o'yin kontenti R2 dan (fo.mjs) — har hodisadan oldin
    this.code = '';
    this.tState = null;
    this.tChg = null;
    try {
      ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    } catch {}
  }
  store() {
    return new Store(this.env.DB, this.env, this.ctx, this);
  }
  // 06.10: DO izolyatida GROUPS standart (103–105) bo'lib qolardi — 101/102 (va boshqa qo'shilgan guruhlar) jonli seminarda ishlamasdi
  async groups(S) {
    if (!this._gT || Date.now() - this._gT > 60e3) {
      try {
        await loadGroups(S);
        this._gT = Date.now();
      } catch (e) {
        console.error('groups', e?.stack || e);
      }
    }
  }
  async ensureCode(room) {
    if (room && room !== this.code) {
      this.code = room;
      await this.ctx.storage.put('code', room);
    }
    if (!this.code) this.code = (await this.ctx.storage.get('code')) || '';
    return this.code;
  }
  sockets(role) {
    return this.ctx.getWebSockets().filter(ws => !role || (ws.deserializeAttachment() || {}).role === role);
  }
  // v33: pult buyruqlari va alarm (taymer) bir vaqtda xona holatini yozmasin — navbat
  lock(fn) {
    const p = (this.qq || Promise.resolve()).then(() => fn());
    this.qq = p.catch(() => {});
    return p;
  }
  // v33: «👀 Ustoz kuzatyapti» — ko'rsatilgan qurilmalarga (talaba ilovasi), bitta qurilmaga 15 s da ko'pi bilan 1 marta
  signal(sids) {
    const set = new Set(sids),
      t = Date.now(),
      m = JSON.stringify({ t: 'watch', m: '👀 Ustoz kuzatyapti', ts: t }),
      hit = new Set();
    this.sig = this.sig || {};
    for (const ws of this.sockets('s')) {
      const a = ws.deserializeAttachment() || {};
      if (!set.has(a.sid) || t - (this.sig[a.sid] || 0) < 15000) continue;
      send(ws, m);
      hit.add(a.sid);
    }
    for (const x of hit) this.sig[x] = t;
    return hit.size;
  }

  async fetch(req) {
    const u = new URL(req.url);
    await this.ensureCode(code6(u.searchParams.get('room')));
    if (u.pathname === '/ws') {
      const [client, server] = Object.values(new WebSocketPair());
      const role = u.searchParams.get('role') === 't' ? 'p' : 's'; // p — shtab, avtorizatsiyani kutmoqda
      this.ctx.acceptWebSocket(server);
      const lang = ['ru', 'en'].includes(u.searchParams.get('lang')) ? u.searchParams.get('lang') : 'uz';
      server.serializeAttachment({ role, sid: cleanSid(u.searchParams.get('sid')), lang, w: 0, n: 0, exp: 0, tok: '' });
      count('wsc');
      return new Response(null, { status: 101, webSocket: client });
    }
    if (u.pathname === '/notify') {
      this.event(u.searchParams.get('kind') || 'state');
      return new Response('ok');
    }
    if (u.pathname === '/info')
      return Response.json({ s: this.sockets('s').length, t: this.sockets('t').length, v: this.sockets('v').length });
    // v33: pult buyrug'i (Worker'dan — avtorizatsiya u yerda tekshirilgan) — navbat bilan
    if (u.pathname === '/cmd' && req.method === 'POST') {
      const b = await req.json().catch(() => ({})),
        S = this.store();
      await this.groups(S);
      let r;
      try {
        r = await this.lock(() => runCmd(S, { ...b, room: this.code }));
      } catch (e) {
        console.error(e?.stack || e);
        await logErr(S, 'hub cmd', e);
        r = { err: 'srv' };
      }
      this.ctx.waitUntil(flush(S));
      return Response.json(r);
    }
    if (u.pathname === '/sig' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      return Response.json({ ok: 1, n: this.signal(Array.isArray(b.sids) ? b.sids : []) });
    }
    // 09.10 Doska: telefon pulti buyrug'i — faqat doska kaliti bilan ulangan shtab(lar)ga; holat — doska yuborgan oxirgi qisqa ma'lumot
    const dks = () => this.sockets('t').filter(ws => (ws.deserializeAttachment() || {}).dk);
    if (u.pathname === '/rc') {
      const L = dks(),
        m = JSON.stringify({
          t: 'rc',
          c: u.searchParams.get('c') || '',
          x: u.searchParams.get('x') || '',
          ts: Date.now(),
        });
      L.forEach(ws => {
        send(ws, m);
      });
      return Response.json({ n: L.length });
    }
    if (u.pathname === '/rcst') return Response.json({ dk: dks().length, s: this.dkst || null, ts: this.dkts || 0 });
    return new Response('nf', { status: 404 });
  }

  async webSocketMessage(ws, msg) {
    await this.ensureCode();
    count('wsm');
    const at = ws.deserializeAttachment() || {};
    const w = Math.floor(Date.now() / 10000);
    if (at.w !== w) {
      at.w = w;
      at.n = 0;
    }
    if (++at.n > RATE) {
      ws.serializeAttachment(at);
      try {
        ws.close(4008, 'slow');
      } catch {}
      return;
    }
    let m;
    try {
      m = JSON.parse(typeof msg === 'string' ? msg : new TextDecoder().decode(msg));
    } catch {
      ws.serializeAttachment(at);
      return;
    }
    if (!m || typeof m !== 'object') {
      ws.serializeAttachment(at);
      return;
    }
    const S = this.store(),
      id = m.id ?? null;
    await this.groups(S);

    if (m.a === 'auth') {
      // shtab: birinchi xabar — token
      const ok = at.role !== 's' && (await canRoom(S, m.tok, this.code)); // v20: ustoz — faqat o'z guruhining xonasi
      const au = ok ? await authOf(S, m.tok) : null,
        view = !!(au?.dk && (await isViewKey(S, au))); // v33: QR bilan ulangan doska — faqat ko'rish
      if (ok)
        Object.assign(at, { role: view ? 'v' : 't', exp: Date.now() + REAUTH, tok: String(m.tok), dk: au?.dk ? 1 : 0 });
      ws.serializeAttachment(at);
      send(ws, { id, r: ok ? { ok: 1, ...(view ? { v: 1 } : {}) } : { err: 'auth' } });
      if (view) await this.boardTo([ws], S).catch(() => {});
      return;
    }
    if ((at.role === 't' || at.role === 'v') && Date.now() > at.exp) {
      if (await canRoom(S, at.tok, this.code)) at.exp = Date.now() + REAUTH;
      else {
        at.role = 'p';
        ws.serializeAttachment(at);
        return send(ws, { id, r: { err: 'auth' } });
      }
    }
    if (at.role === 'v') {
      // v33: doska — faqat holatni so'raydi, hech narsani o'zgartirmaydi
      ws.serializeAttachment(at);
      return send(ws, { id, r: m.a === 'bd' ? await boardState(S, this.code) : { err: 'role' } });
    }
    if (m.a === 'dkst') {
      ws.serializeAttachment(at);
      if (at.role === 't' && at.dk && m.s && typeof m.s === 'object') {
        this.dkst = m.s;
        this.dkts = Date.now();
        // tezlik-v6: telefon pultlari (doska bo'lmagan shtab ulanishlari) holatni darhol oladi — dk.state so'rab turmaydi
        const T = this.sockets('t'),
          A = T.map(x => x.deserializeAttachment() || {}),
          o = JSON.stringify({ t: 'dkst', s: m.s, dk: A.filter(a => a.dk).length });
        T.forEach((x, i) => {
          if (!A[i].dk) send(x, o);
        });
      }
      return;
    } // doska holati (pult uchun)
    const allowed =
      at.role === 't'
        ? (T_ACT.has(m.a) && !(at.dk && NO_DK.has(m.a))) || S_ACT.has(m.a)
        : at.role === 's' && S_ACT.has(m.a);
    ws.serializeAttachment(at);
    if (!allowed) return send(ws, { id, r: { err: at.role === 'p' ? 'auth' : 'role' } });

    const b = { ...m, room: this.code };
    if (at.lang && !b.lang) b.lang = at.lang;
    if (at.role === 's' && at.sid) b.sid = at.sid; // talaba faqat o'z qurilmasi nomidan
    let r;
    try {
      r = await (PUBLIC_ROOM[m.a] || ADMIN_ROOM[m.a] || ADMIN_S33[m.a])(S, b);
    } catch (e) {
      console.error(e?.stack || e);
      await logErr(S, 'hub ' + m.a, e);
      r = { err: 'srv' };
    }
    send(ws, { id, r });
    this.ctx.waitUntil(flush(S));
  }

  async webSocketClose(ws, code) {
    try {
      ws.close(code === 1005 ? 1000 : code, 'bye');
    } catch {}
  }
  async webSocketError() {}

  // Xonadagi voqea: state — talabalarga yangi holat; join — soni o'zgardi; ans — faqat shtabga
  event(kind) {
    if (kind === 'state' || kind === 'join') {
      clearTimeout(this.tState);
      this.tState = setTimeout(() => this.onState().catch(() => {}), kind === 'join' ? 600 : 40);
    }
    if (kind === 'ans') {
      clearTimeout(this.tAns);
      this.tAns = setTimeout(() => this.onAns().catch(() => {}), 400);
    } // v33: javoblar soni, «hamma javob berdi»
    clearTimeout(this.tChg);
    this.tChg = setTimeout(
      () => {
        const s = JSON.stringify({ t: 'chg', k: kind });
        this.sockets('t').forEach(ws => {
          send(ws, s);
        });
      },
      kind === 'state' ? 40 : 250,
    );
  }
  async onState(S = this.store()) {
    await this.broadcast(S);
    await this.arm(S);
  }

  async broadcast(S = this.store()) {
    await this.ensureCode();
    const studs = this.sockets('s'),
      views = this.sockets('v');
    if (!this.code || (!studs.length && !views.length)) return;
    await this.groups(S);
    // v10: savol matni talabaning tilida — tillar bo'yicha alohida holat
    const byLang = new Map();
    for (const ws of studs) {
      const l = (ws.deserializeAttachment() || {}).lang || 'uz';
      if (!byLang.has(l)) byLang.set(l, []);
      byLang.get(l).push(ws);
    }
    let uz = null;
    for (const [lang, list] of byLang) {
      const st = await PUBLIC_ROOM.st(S, { room: this.code, lang });
      if (lang === 'uz') uz = st;
      const msg = JSON.stringify({ t: 'st', d: st });
      list.forEach(ws => {
        send(ws, msg);
      });
    }
    if (views.length) await this.boardTo(views, S, uz && { ...uz }); // v33: doska — umumiy holat + javoblar soni, poyga, TOP-5
    count('wsb');
    this.ctx.waitUntil(flush(S));
  }
  async boardTo(list, S = this.store(), st = null) {
    await this.ensureCode();
    await this.groups(S);
    const m = JSON.stringify({ t: 'bd', d: await boardState(S, this.code, st) });
    list.forEach(ws => {
      send(ws, m);
    });
  }
  // Keyingi taymer: savol muddati (javob ochiladi) yoki server boshqaradigan xonada — keyingi savol (src/sem33.mjs dueOf)
  async arm(S = this.store()) {
    await this.ensureCode();
    if (!this.code) return;
    const r = await S.get('rm_' + this.code);
    let d = dueOf(r);
    if (d && d <= Date.now()) d = r.drv ? Date.now() + 1500 : 0; // o'tib ketgan muddat: drv — qayta urinish, aks holda holat allaqachon yuborilgan
    if (!d) return;
    const cur = await this.ctx.storage.getAlarm();
    if (!cur || d < cur || cur <= Date.now()) await this.ctx.storage.setAlarm(d);
  }
  // v33: javob keldi — doska/pultga javoblar soni; server boshqaradigan xonada hamma javob bergan bo'lsa — javob ochiladi (≥ 4 s)
  async onAns() {
    await this.ensureCode();
    if (!this.code) return;
    const S = this.store();
    await this.groups(S);
    const r = await S.get('rm_' + this.code);
    if (!r || r.ended || r.ph !== 'q' || r.idx < 0) return;
    const T = this.sockets('t').concat(this.sockets('v')),
      drv = r.drv && !r.reveal && !r.pz;
    if (!T.length && !drv) return;
    const P = await people(S, r);
    if (T.length) {
      const m = JSON.stringify({ t: 'ba', q: P.oid, n: P.ans, of: P.act });
      T.forEach(ws => {
        send(ws, m);
      });
    }
    if (drv && P.all) {
      const wait = (r.oa || 0) + EARLY - Date.now();
      if (wait <= 0) await this.lock(() => tick(this.store(), this.code));
      else {
        const cur = await this.ctx.storage.getAlarm();
        if (!cur || cur > Date.now() + wait) await this.ctx.storage.setAlarm(Date.now() + wait + 50);
      }
    }
    this.ctx.waitUntil(flush(S));
  }

  // Muddat tugadi: server boshqaradigan xonada — javob ochiladi / keyingi savol (tick); keyin hammaga yangi holat va keyingi taymer
  async alarm() {
    await this.ensureCode();
    if (!this.code) return;
    const S = this.store();
    await this.groups(S);
    try {
      await this.lock(() => tick(S, this.code));
    } catch (e) {
      console.error('tick', e?.stack || e);
      await logErr(S, 'hub tick', e);
    }
    clearTimeout(this.tState);
    await this.onState(this.store());
    this.ctx.waitUntil(flush(S));
  }
}
