// 15.12: admin yuklagan qo'shiqlar — tur aniqlash, nom tozalash, kalit va ruxsat tekshiruvi.
// node --import ./test/_cfstub.mjs test/musiqa.unit.mjs
import assert from 'node:assert/strict';

const { audioTur, nomTozala, musGet, musUp, musiqaOqi, PUBLIC_MUSIQA } = await import('../src/musiqa.mjs');
let n = 0;
const t = (nom, f) => (f(), n++);

t('mp3 ID3', () => assert.equal(audioTur(new Uint8Array([0x49, 0x44, 0x33, 3, 0])), 'mp3'));
t('mp3 kadr', () => assert.equal(audioTur(new Uint8Array([0xff, 0xfb, 0x90, 0])), 'mp3'));
t('m4a', () => assert.equal(audioTur(new Uint8Array([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70])), 'm4a'));
t('ogg', () => assert.equal(audioTur(new Uint8Array([0x4f, 0x67, 0x67, 0x53])), 'ogg'));
t('html rad', () => assert.equal(audioTur(new TextEncoder().encode('<html>')), ''));
t('nom', () => assert.equal(nomTozala('  Shoxrux <b>Yor</b>\u0007 '), 'Shoxrux bYor/b'));
t('nom 80', () => assert.equal(nomTozala('a'.repeat(200)).length, 80));

const kv = new Map([['musiqa', [{ k: 'abcdefghijkm.mp3', n: 'Qo‘shiq', t: 1 }]]]);
const S = { get: async k => kv.get(k), set: async (k, v) => kv.set(k, v), env: {} };
const r = await musiqaOqi(S);
t('ro‘yxat', () => assert.deepEqual(r, { ok: 1, l: [{ k: 'abcdefghijkm.mp3', n: 'Qo‘shiq' }] }));
const ro = await PUBLIC_MUSIQA['web.musiqa'](S, {});
t('ochiq ro‘yxat', () => assert.equal(ro.l.length, 1));

const VID = { get: async () => ({ body: 'x', size: 1, httpEtag: 'e' }) };
const g1 = await musGet(new Request('https://x/api/mus/../a.mp3'), { VID }, '../a.mp3');
t('yomon kalit 404', () => assert.equal(g1.status, 404));
const g2 = await musGet(new Request('https://x/api/mus/abcdefghijkm.mp3'), { VID }, 'abcdefghijkm.mp3');
t('yaxshi kalit 200', () => (assert.equal(g2.status, 200), assert.equal(g2.headers.get('content-type'), 'audio/mpeg')));
const u = await musUp(
  new Request('https://x/api/mus/up', { method: 'POST', body: 'x' }),
  { VID: {} },
  { ...S, db: null },
);
const uj = await u.json();
t('tokensiz yuklash rad', () => assert.equal(uj.err, 'auth'));

console.log(`musiqa.unit: ${n}/${n} OK`);
