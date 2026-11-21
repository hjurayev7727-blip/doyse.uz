// node'da `cloudflare:workers` yo'q — sof funksiya testlari uchun bo'sh o'rinbosar. Ishlatish: node --import ./test/_cfstub.mjs test/<nom>.test.mjs
import { registerHooks } from 'node:module';
registerHooks({
  resolve: (s, c, next) =>
    s.startsWith('cloudflare:')
      ? { url: 'data:text/javascript,export class DurableObject{}', shortCircuit: true }
      : next(s, c),
});
