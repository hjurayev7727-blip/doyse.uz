// P3 (16.12): bosh sahifadagi raqamlar — GET /api?action=raqamlar (edge keshi 1 soat, index.mjs). Faqat yig'ma sonlar: shaxsiy ma'lumot
// va yozuv yo'q. Alohida, chunki `stats` da sertifikat savollari, qonunlar va o'yinlar yo'q; «tayyorlanayotganlar» soni esa stats.n.talaba da.
import { fanList } from './fan.mjs';
import { arenaOfFan } from './arena.mjs';
import { Q } from './game.mjs';
import { oyinList } from './sayt.mjs';

// x:1 — mashqqa tushmaydigan (texnik) savollar: ko'rsatilmaydigan savol sanalmaydi
const savolSoni = fan => (fan === 'jh' ? Object.values(Q).filter(q => !q.x).length : arenaOfFan(fan)?.Q.length || 0);

export async function raqamlar(S) {
  const [fans, savol, qonun] = await Promise.all([
    fanList(S, true),
    S.db.prepare("SELECT COUNT(*) n FROM sert_savol WHERE holat = 'ok'").first(),
    S.db.prepare('SELECT COUNT(*) n FROM sert_qonun').first(),
  ]);
  const ochiq = new Set(fans.filter(f => f.st === 'open').map(f => f.id)); // «tez kunda» fani va uning savollari sanalmaydi
  return {
    ok: 1,
    savol: [...ochiq].reduce((a, id) => a + savolSoni(id), Number(savol?.n) || 0),
    fan: ochiq.size,
    qonun: Number(qonun?.n) || 0,
    oyin: oyinList().filter(o => ochiq.has(o.fan)).length,
  };
}
