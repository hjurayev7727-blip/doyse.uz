// Har rol uchun sayt sessiyasi — haqiqiy oqim (test/sayt.e2e.mjs login() bilan bir xil): web.login.start → bot webhook → poll.
// Foydalanuvchilar gate.sh → sayt_e2e.sh da urug'langan.
import { writeFileSync, mkdirSync } from 'node:fs';

export const ROLLAR = { mehmon: null, talaba: 9101, premium: 9109, vip: 9110, ustoz: 9108, admin: 9103 };
export const SESSIYA_FAYL = decodeURIComponent(new URL('./natija/sessiyalar.json', import.meta.url).pathname);

const W = process.env.W || 'http://127.0.0.1:8847';
const api = b =>
  fetch(W + '/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(
    r => r.json(),
  );

async function login(tg) {
  let s; // ipSlow: kirish amallari 10 s oynada 10 ta — e2e uni to'ldirib qo'ygan bo'lishi mumkin, oyna o'tishini kutamiz
  for (let i = 0; i < 6; i++) {
    s = await api({ a: 'web.login.start' });
    if (s.err !== 'slow') break;
    await new Promise(r => setTimeout(r, 11_000));
  }
  if (!s.code || !s.k) throw new Error('web.login.start: ' + JSON.stringify(s));
  const w = await fetch(W + '/api/tg', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'loctest' },
    body: JSON.stringify({
      update_id: Date.now() + tg,
      callback_query: {
        id: 'v' + tg,
        from: { id: tg, first_name: 'Viz', is_bot: false },
        data: 'wl:' + s.code + ':' + s.num,
        message: { message_id: 1, chat: { id: tg, type: 'private' } },
      },
    }),
  });
  if (w.status !== 200) throw new Error('webhook ' + tg + ': ' + w.status);
  for (let i = 0; i < 40; i++) {
    const p = await api({ a: 'web.login.poll', code: s.code, k: s.k });
    if (p.token) return p.token;
    await new Promise(r => setTimeout(r, p.err === 'slow' ? 2000 : 300));
  }
  throw new Error('login.poll ' + tg + ' — sessiya berilmadi');
}

export default async function globalSetup() {
  const out = {};
  for (const [rol, tg] of Object.entries(ROLLAR)) out[rol] = tg ? await login(tg) : null;
  mkdirSync(new URL('./natija/', import.meta.url), { recursive: true });
  writeFileSync(SESSIYA_FAYL, JSON.stringify(out));
}
