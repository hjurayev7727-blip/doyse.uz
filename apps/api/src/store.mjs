// D1 ustidagi kalit-qiymat ombori (`kv` jadvali) — bitta so'rov davomida kesh bilan.
// Kalitlar:
//   pw, rc, setupUsed, SETUP              — shtab paroli, tiklash kodi, birinchi o'rnatish
//   tk_<xesh>  exp                        — v9: har token alohida qator (eski `tok` xaritasi ham o'qiladi)
//   lf / lfi_<ip> / pf_<kalit>            — umumiy / IP bo'yicha / PIN xato urinishlari bloki
//   errs                                  — oxirgi server xatolari (monitoring)
//   cfg_<guruh>   {teams, open, ren}      — jamoalar, ochiq missiyalar/dalillar, jamoa nomi o'zgarishlari
//   lg_<guruh>    {cum, hist, seq}        — liga
//   or_<guruh>    "XONA"                  — guruhning ochiq jonli xonasi
//   rm_<XONA>     {...}                   — jonli xona holati
//   rn_<XONA>     "N"                     — xonaga qo'shilganlar soni

import { meterDb } from './ops.mjs';

export class Store {
  // env/ctx — Worker muhiti (Durable Object'ga xabar yuborish uchun); hub — so'rov DO ichida bajarilayotgan bo'lsa
  constructor(db, env = null, ctx = null, hub = null) {
    this.db = meterDb(db, this); // 06.10: o'qilgan qatorlar hisobi; 13.12: this.tag — joriy amal (ops.mjs d1Top)
    this.env = env;
    this.ctx = ctx;
    this.hub = hub;
    this.cache = new Map();
  }
  later(p) {
    try {
      if (this.ctx?.waitUntil) this.ctx.waitUntil(p);
    } catch {}
    return p;
  }

  put(key, raw) {
    // D1 dan kelgan xom matnni keshga qo'yish
    let v;
    try {
      v = raw == null ? undefined : JSON.parse(raw);
    } catch {
      v = undefined;
    }
    this.cache.set(key, v);
  }

  async load(keys) {
    // bir nechta kalitni bitta so'rovda o'qish
    const need = keys.filter(k => !this.cache.has(k));
    if (!need.length) return;
    // 15.11: D1 bitta so'rovda 100 tadan ortiq parametr qabul qilmaydi («too many SQL variables») — 90 talik bo'laklar
    const results = [];
    for (let i = 0; i < need.length; i += 90) {
      const part = need.slice(i, i + 90);
      results.push(
        ...(
          await this.db
            .prepare(`SELECT k, v FROM kv WHERE k IN (${part.map(() => '?').join(',')})`)
            .bind(...part)
            .all()
        ).results,
      );
    }
    need.forEach(k => {
      this.cache.set(k, undefined);
    });
    for (const r of results) this.put(r.k, r.v);
  }

  async get(key, def = null) {
    await this.load([key]);
    const v = this.cache.get(key);
    return v === undefined ? def : v;
  }

  async set(key, value) {
    this.cache.set(key, value);
    await this.db
      .prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
      .bind(key, JSON.stringify(value))
      .run();
  }

  async del(key) {
    this.cache.set(key, undefined);
    await this.db.prepare('DELETE FROM kv WHERE k = ?').bind(key).run();
  }
}
