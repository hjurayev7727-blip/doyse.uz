// 28.11 (egasi 18-poll, 8 va 10): talabalar bozori (konspekt coin evaziga) va «Sahna» (ustoz efiri e'loni + talabalar chiqishi).
// Hammasi moderatsiyadan o'tadi (admin.doyse.uz → Kontent). Bozor aylanmasi iPhone poygasiga sanalmaydi (hamyon $.mk).
// kv: mk_list [meta] · mkt_<id> matn · mkown_<uid> [id] · sh_ev [efir] · sh_list [chiqish]
// shortcut: har ro'yxat bitta kv yozuvida (oxirgi 300); ko'paysa — alohida jadval.
import { whoAuth } from './premium.mjs';
import { isKo } from './panel.mjs';
import { shortName } from './mini6.mjs';
import { rl } from './sayt4.mjs';
import { coinSpend, giveCoins, coinBal, coinBanned, mkFlow } from './v33.mjs';
import { chatBad, uidOf, audioKind } from './y9.mjs';
import { b64 } from './avatar.mjs';
import { now, rnd, str, kvUpdate } from './util.mjs';

export const MK = { min: 10, max: 500, fee: 0.1, text: 4000 };
const fail = e => ({ err: e, e });
const me = async (S, b) => {
  const w = await whoAuth(S, b);
  return w && !isKo(w.pk) ? { ...w, uid: await uidOf(S, w) } : null;
};
const list = async (S, k) => (await S.get(k)) || [];
const add = (S, k, x) => kvUpdate(S, k, [], L => [...L, x].slice(-300));
const patch = (S, k, id, f) =>
  kvUpdate(S, k, [], L => {
    const x = L.find(v => v.id === id);
    if (!x || f(x) === false) return undefined;
    return L;
  });
const newId = () => rnd(10, 'abcdefghijkmnpqrstuvwxyz23456789');
const meta = (x, uid, owned) => ({
  id: x.id,
  title: x.title,
  n: x.off ? 'Doyse' : x.n,
  price: x.price,
  sold: x.sold || 0,
  ...(x.off ? { off: 1 } : {}),
  ...(x.uid === uid ? { mine: 1, st: x.st } : {}),
  ...(owned.includes(x.id) ? { own: 1 } : {}),
});

async function market(S, w) {
  const L = await list(S, 'mk_list'),
    owned = await list(S, 'mkown_' + w.uid);
  return {
    ok: 1,
    coin: await coinBal(S, w.pk),
    min: MK.min,
    max: MK.max,
    items: L.filter(x => x.st === 'ok' || x.uid === w.uid || owned.includes(x.id))
      .reverse()
      .slice(0, 60)
      .map(x => meta(x, w.uid, owned)),
  };
}
async function stage(S, w) {
  const ev = (await list(S, 'sh_ev')).filter(e => e.ts > now() - 36e5).sort((a, b) => a.ts - b.ts),
    L = await list(S, 'sh_list');
  return {
    ok: 1,
    events: ev
      .slice(0, 10)
      .map(e => ({ id: e.id, title: e.title, ts: e.ts, n: e.go.length, me: e.go.includes(w.uid) ? 1 : 0 })),
    items: L.filter(x => x.st === 'ok' || x.uid === w.uid)
      .reverse()
      .slice(0, 30)
      .map(x => {
        const v = Object.values(x.r || {});
        return {
          id: x.id,
          title: x.title,
          n: x.n,
          aud: x.aud,
          avg: v.length ? Math.round((v.reduce((a, c) => a + c, 0) / v.length) * 10) / 10 : 0,
          votes: v.length,
          my: x.r?.[w.uid] || 0,
          ...(x.uid === w.uid ? { mine: 1, st: x.st } : {}),
        };
      }),
  };
}

export const PUBLIC_BOZOR = {
  async 'mk.home'(S, b) {
    const w = await me(S, b);
    return w ? market(S, w) : { err: 'auth' };
  },
  async 'mk.add'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const title = str(b.title, 60).trim(),
      text = str(b.text, MK.text).trim(),
      price = Math.floor(Number(b.price) || 0);
    if (title.length < 5 || chatBad(title)) return fail('title');
    if (text.length < 100) return fail('text');
    if (price < MK.min || price > MK.max) return fail('price');
    if (await coinBanned(S, w.pk)) return fail('ban');
    if (!(await rl(S, 'mkadd:' + w.uid, 3, 86400))) return fail('slow');
    const id = newId();
    await S.set('mkt_' + id, text);
    await add(S, 'mk_list', {
      id,
      uid: w.uid,
      pk: w.pk,
      n: shortName(w.name).name,
      title,
      price,
      st: 'wait',
      ts: now(),
    });
    return market(S, w);
  },
  async 'mk.buy'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const x = (await list(S, 'mk_list')).find(v => v.id === String(b.id) && v.st === 'ok');
    if (!x || x.uid === w.uid) return fail('item');
    if (await coinBanned(S, w.pk)) return fail('ban');
    // avval egalik belgisi (ikki parallel bosish ikki marta yechmaydi), keyin to'lov
    let first = false;
    await kvUpdate(S, 'mkown_' + w.uid, [], L => {
      first = !L.includes(x.id);
      return first ? [...L, x.id] : undefined;
    });
    if (!first) return fail('done');
    if (!(await coinSpend(S, w.pk, x.price, 'Bozordan xarid')).ok) {
      await kvUpdate(S, 'mkown_' + w.uid, [], L => L.filter(v => v !== x.id));
      return fail('coin');
    }
    if (!x.off) {
      const net = x.price - Math.ceil(x.price * MK.fee);
      await mkFlow(S, w.pk, x.price); // xaridorning sarfi poygaga sanalmaydi
      await giveCoins(S, x.pk, net, 'Bozorda sotuv');
      await mkFlow(S, x.pk, net); // sotuvchining daromadi ham
    }
    await patch(S, 'mk_list', x.id, v => {
      v.sold = (v.sold || 0) + 1;
    });
    return market(S, w);
  },
  async 'mk.read'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const x = (await list(S, 'mk_list')).find(v => v.id === String(b.id));
    if (!x || (x.uid !== w.uid && !(await list(S, 'mkown_' + w.uid)).includes(x.id))) return fail('item');
    return { ok: 1, title: x.title, n: x.off ? 'Doyse' : x.n, text: (await S.get('mkt_' + x.id)) || '' };
  },
  async 'sh.home'(S, b) {
    const w = await me(S, b);
    return w ? stage(S, w) : { err: 'auth' };
  },
  async 'sh.rsvp'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    await patch(S, 'sh_ev', String(b.id), e => {
      e.go = e.go.includes(w.uid) ? e.go.filter(u => u !== w.uid) : [...e.go, w.uid].slice(-2000);
    });
    return stage(S, w);
  },
  async 'sh.add'(S, b) {
    const w = await me(S, b);
    if (!w?.tg) return { err: 'auth' };
    const title = str(b.title, 60).trim(),
      data = String(b.aud || '');
    if (title.length < 5 || chatBad(title)) return fail('title');
    const R2 = S.env?.VID,
      u8 = data && data.length < 700000 ? b64(data) : null,
      k = u8 ? audioKind(u8) : '';
    if (!R2 || !k) return fail('bad');
    if (!(await rl(S, 'shadd:' + w.uid, 2, 86400))) return fail('slow');
    const id = rnd(20, 'abcdefghijkmnpqrstuvwxyz23456789');
    await R2.put('sahna/' + id + '.' + k, u8, { httpMetadata: { contentType: 'audio/' + k } });
    await add(S, 'sh_list', {
      id,
      uid: w.uid,
      n: shortName(w.name).name,
      title,
      aud: '/api/sahna/' + id + '.' + k,
      st: 'wait',
      r: {},
      ts: now(),
    });
    return stage(S, w);
  },
  async 'sh.rate'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const v = Math.floor(Number(b.v) || 0);
    if (v < 1 || v > 5) return fail('bad');
    await patch(S, 'sh_list', String(b.id), x => {
      if (x.st !== 'ok' || x.uid === w.uid) return false;
      x.r = { ...x.r, [w.uid]: v };
    });
    return stage(S, w);
  },
};

const decide = async (S, key, id, st) => {
  await patch(S, key, String(id), x => {
    x.st = st;
  });
  return { ok: 1 };
};
export const ADMIN_BOZOR = {
  async 'mk.queue'(S) {
    const L = (await list(S, 'mk_list')).filter(x => x.st === 'wait');
    return {
      ok: 1,
      list: await Promise.all(
        L.map(async x => ({
          id: x.id,
          n: x.n,
          title: x.title,
          price: x.price,
          ts: x.ts,
          text: await S.get('mkt_' + x.id),
        })),
      ),
    };
  },
  'mk.ok': (S, b) => decide(S, 'mk_list', b.id, 'ok'),
  'mk.no': (S, b) => decide(S, 'mk_list', b.id, 'no'),
  async 'mk.official'(S, b) {
    const title = str(b.title, 60).trim(),
      text = str(b.text, MK.text).trim(),
      price = Math.floor(Number(b.price) || 0);
    if (title.length < 5 || text.length < 20 || price < 1) return fail('bad');
    const id = newId();
    await S.set('mkt_' + id, text);
    await add(S, 'mk_list', { id, uid: '', pk: '', n: 'Doyse', title, price, off: 1, st: 'ok', ts: now() });
    return { ok: 1 };
  },
  async 'sh.queue'(S) {
    return {
      ok: 1,
      list: (await list(S, 'sh_list'))
        .filter(x => x.st === 'wait')
        .map(x => ({ id: x.id, n: x.n, title: x.title, aud: x.aud, ts: x.ts })),
    };
  },
  'sh.ok': (S, b) => decide(S, 'sh_list', b.id, 'ok'),
  'sh.no': (S, b) => decide(S, 'sh_list', b.id, 'no'),
  // vaqt: «2026-12-01 19:00» (Toshkent)
  async 'sh.event'(S, b) {
    const title = str(b.title, 80).trim(),
      ts = Date.parse(
        String(b.at || '')
          .trim()
          .replace(' ', 'T') + ':00+05:00',
      );
    if (title.length < 5 || !(ts > now())) return fail('bad');
    await add(S, 'sh_ev', { id: newId(), title, ts, go: [] });
    return { ok: 1 };
  },
};
