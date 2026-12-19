// 19.12 (Sultan «tuzat hammasini», sotuv tahlili): saytdagi to'lov voronkasi — server orqali PostHog'ga (web.ev).
// Klientda SDK, cookie yo'q. Mehmon — tasodifiy aid (localStorage «dy_aid»), kirgan — token (serverda tg_hash).
// Hech qachon xato tashlamaydi va sahifani kutdirmaydi.
import { api } from './api.js';
import { S } from './sessiya.js';

function aid() {
  try {
    let v = localStorage.getItem('dy_aid');
    if (!v || !/^[a-z0-9]{8,24}$/.test(v)) {
      v = (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 16).padEnd(8, '0');
      localStorage.setItem('dy_aid', v);
    }
    return v;
  } catch {
    return '';
  }
}

const OXIRGI = new Map(); // bir xil hodisa 2 soniya ichida takrorlanmasin

export function hodisa(e, p = {}) {
  try {
    const k = e + JSON.stringify(p);
    if (Date.now() - (OXIRGI.get(k) || 0) < 2000) return;
    OXIRGI.set(k, Date.now());
    const body = { e, p };
    if (S.token) body.token = S.token;
    else body.aid = aid();
    api('web.ev', body).catch(() => {});
  } catch {}
}
