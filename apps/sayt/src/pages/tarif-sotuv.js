// 18.12 (Sultan): /tariflar — to'lov oynasi bilan bir xil uslub (oq + sariq, kam matn, 1 oy / 3 oy / 1 yil).
// Avvalgi qorong'i aurora + maskot + emoji varianti «brenddan uzoq» deb olib tashlandi. Narxlar faqat serverdan (stats.p).
import '../styles/tolov-oyna.css';
import { h } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { api } from '../core/api.js';
import { statistika } from '../core/malumot.js';
import { xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { tolovBlok, YO_NOM } from '../ui/tolov-oyna.js';
import { hodisa } from '../core/hodisa.js';

export default async function tarifSotuv() {
  const qs = new URLSearchParams(location.search);
  const kirgan = kirganmi();
  const [blok, s, st] = await Promise.all([
    tolovBlok({ yo: qs.get('yo') === 's' ? 's' : S.yo || 'f', tarif: qs.get('tarif') === 'vip' ? 'vip' : 'premium', sahifa: true }),
    statistika().catch(() => ({})),
    kirgan && S.stok ? api('sub.status', { stok: S.stok }).catch(() => null) : null,
  ]);
  const qoldi = st?.until ? Math.max(0, Math.ceil((st.until - Date.now()) / 864e5)) : null;
  const faol = S.vip || S.premium || st?.on;
  const sinovBor = kirgan && st && !st.on && !st.trialUsed && !st.trial && (s.p?.trial || 0) > 0;
  const sinovOl = async e => {
    const btn = e.currentTarget;
    btn.disabled = true;
    hodisa('trial.click');
    const r = await api('sub.trial', { stok: S.stok });
    if (r.ok) {
      xabarnoma('VIP ' + (s.p?.trial || 3) + ' kunga ochildi', 'ok');
      return setTimeout(() => location.reload(), 1200);
    }
    btn.disabled = false;
    xabarnoma(r.err === 'used' ? 'Bepul sinov avval ishlatilgan' : r.err === 'tgonly' ? 'Sinov uchun Telegram bilan kiring' : 'Bo‘lmadi, qayta urinib ko‘ring', 'xato');
  };
  const node = h(
    'div.to-sahifa-joy',
    faol &&
      h(
        'p.to-faol',
        ikon('tasdiq', { o: 16 }),
        S.vip ? 'VIP faol' : 'Premium faol' + (S.yo ? ' · ' + YO_NOM[S.yo] : ''),
        qoldi != null ? ' · ' + qoldi + ' kun' : '',
      ),
    blok,
    sinovBor && h('button.to-sinov', { type: 'button', onclick: sinovOl }, (s.p?.trial || 3) + ' kun VIP bepul'),
  );
  return { title: 'Premium va VIP', node };
}
