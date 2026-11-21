// Google ID token tekshiruvi (serversiz): node --import ./test/_cfstub.mjs test/google.unit.mjs
import { verifyGoogle } from '../src/google.mjs';
let pass = 0;
const fails = [];
const ok = (c, m) => (c ? pass++ : fails.push(m));
const b64u = u8 =>
  btoa(String.fromCharCode(...u8))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
const kp = await crypto.subtle.generateKey(
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
  true,
  ['sign', 'verify'],
);
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1' };
const sign = async (pl, kid = 'k1', key = kp.privateKey) => {
  const h = enc({ alg: 'RS256', kid }),
    p = enc(pl);
  return `${h}.${p}.${b64u(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${h}.${p}`))))}`;
};
const T = 1_800_000_000,
  base = {
    iss: 'https://accounts.google.com',
    aud: 'CID',
    sub: '123',
    exp: T + 60,
    email: 'a@b.uz',
    email_verified: true,
  };
ok((await verifyGoogle(await sign(base), 'CID', [jwk], T))?.sub === '123', "to'g'ri token qabul");
ok(!(await verifyGoogle(await sign(base), 'BOSHQA', [jwk], T)), 'boshqa aud rad');
ok(!(await verifyGoogle(await sign({ ...base, exp: T - 1 }), 'CID', [jwk], T)), 'eskirgan rad');
ok(!(await verifyGoogle(await sign({ ...base, iss: 'evil.com' }), 'CID', [jwk], T)), 'begona iss rad');
ok(!(await verifyGoogle(await sign({ ...base, email_verified: false }), 'CID', [jwk], T)), 'tasdiqlanmagan email rad');
const other = await crypto.subtle.generateKey(
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
  true,
  ['sign', 'verify'],
);
ok(!(await verifyGoogle(await sign(base, 'k1', other.privateKey), 'CID', [jwk], T)), 'soxta imzo rad');
const t = await sign(base),
  [h, , s] = t.split('.');
ok(!(await verifyGoogle(`${h}.${enc({ ...base, sub: '999' })}.${s}`, 'CID', [jwk], T)), "o'zgartirilgan payload rad");
ok(
  !(await verifyGoogle('a.b', 'CID', [jwk], T)) && !(await verifyGoogle(t, '', [jwk], T)),
  "noto'g'ri format / kalitsiz rad",
);
// 14.11: veb-hisob ID si — bot xabari ketmaydigan oraliq; superguruh va oddiy foydalanuvchi ID lari unga tushmaydi
{
  const { webTg } = await import('../src/util.mjs');
  ok(webTg(-3000000123456789) && webTg(-1500000000000) && webTg('-1999999999999'), 'veb ID: yangi va eski oraliq');
  ok(
    !webTg(-1003651189754) &&
      !webTg(-1009999999999) &&
      !webTg(-5597674331) &&
      !webTg(1912830573) &&
      !webTg(0) &&
      !webTg(undefined),
    'veb ID emas: superguruh, guruh, foydalanuvchi',
  );
}
console.log(`google.unit: ${pass} o'tdi, ${fails.length} yiqildi`);
if (fails.length) {
  console.log(fails.join('\n'));
  process.exit(1);
}
