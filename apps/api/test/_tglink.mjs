// Lokal namuna uchun test Telegram havolasi (faqat lokal test tokeni): node test/_tglink.mjs [id] [Ism]
import { createHmac } from 'node:crypto';
const TOKEN = '123456:TEST-token-only-for-local',
  [id = '777001', name = 'Premiumov Aziz'] = process.argv.slice(2);
const user = {
  id: +id,
  first_name: name.split(' ')[1] || name,
  last_name: name.split(' ')[0],
  username: 'test' + id,
  language_code: 'uz',
};
const p = new URLSearchParams({
  auth_date: String(Math.floor(Date.now() / 1000)),
  query_id: 'AAA',
  user: JSON.stringify(user),
});
const dcs = [...p.entries()]
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .map(([k, v]) => k + '=' + v)
  .join('\n');
p.set(
  'hash',
  createHmac('sha256', createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(dcs).digest('hex'),
);
console.log(
  'http://localhost:8791/talaba.html#tgWebAppData=' +
    encodeURIComponent(p.toString()) +
    '&tgWebAppVersion=8.0&tgWebAppPlatform=ios',
);
