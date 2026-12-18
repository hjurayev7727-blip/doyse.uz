// 18.12 (Sultan): AI javobini ulashish — oddiy matn emas, Doyse kartasi (rasm) bilan ketadi.
// Kanvasda 1080×1350 karta: to'q ko'k fon, AI ustoz yuzi, savol, javob boshi, doyse.uz havolasi.
import { h } from '../core/dom.js';
import { saytHavola } from '../core/havola.js';
import { tashqiOch } from '../core/tg.js';
import { tgUlash } from './ulashish.js';
import { tugma, xabarnoma } from './komponent.js';
import { ikon } from './ikon.js';

const W = 1080;
const H = 1350;
const toza = t =>
  String(t || '')
    .replace(/\*\*|__|`|#+\s?/g, '')
    .replace(/^\s*[-•]\s+/gm, '• ')
    .replace(/\n{2,}/g, '\n')
    .trim();

function rasmYukla(src) {
  return new Promise(r => {
    const i = new Image();
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = src;
  });
}

/** Matnni qatorlarga bo'lish; max qatordan oshsa oxiriga «…». */
function qatorla(c, matn, kenglik, max) {
  const chiq = [];
  for (const abzas of matn.split('\n')) {
    let q = '';
    for (const soz of abzas.split(/\s+/)) {
      const sin = q ? q + ' ' + soz : soz;
      if (c.measureText(sin).width > kenglik && q) {
        chiq.push(q);
        q = soz;
      } else q = sin;
    }
    chiq.push(q);
    if (chiq.length >= max) break;
  }
  if (chiq.length > max) chiq.length = max;
  if (chiq.length === max) chiq[max - 1] = chiq[max - 1].replace(/\s*\S*$/, '') + ' …';
  return chiq;
}

function yumaloq(c, x, y, w, hh, r) {
  c.beginPath();
  c.roundRect ? c.roundRect(x, y, w, hh, r) : c.rect(x, y, w, hh);
}

export async function kartaChiz(q, a) {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  await document.fonts?.ready;
  const shrift = getComputedStyle(document.documentElement).getPropertyValue('--f-sarlavha').trim() || 'sans-serif';
  const matnF = getComputedStyle(document.documentElement).getPropertyValue('--f-matn').trim() || 'sans-serif';

  // fon
  c.fillStyle = '#0f172a';
  c.fillRect(0, 0, W, H);
  for (const [x, y, r, col] of [
    [W - 120, 120, 520, 'rgba(255,200,0,0.32)'],
    [80, H - 80, 460, 'rgba(214,40,58,0.30)'],
  ]) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(15,23,42,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
  c.fillStyle = 'rgba(255,255,255,0.07)';
  for (let x = 30; x < W; x += 44) for (let y = 30; y < H; y += 44) c.fillRect(x, y, 2.4, 2.4);

  // yuz
  const yuz = await rasmYukla('/rasm/ai/ustoz-neyro.webp');
  const cx = W - 210;
  const cy = 210;
  const R = 130;
  c.save();
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.fillStyle = '#16213d';
  c.fill();
  c.clip();
  if (yuz) c.drawImage(yuz, cx - R, cy - R * 1.02, R * 2, R * 2 * (yuz.height / yuz.width));
  c.restore();
  c.lineWidth = 4;
  c.strokeStyle = '#ffc800';
  c.shadowColor = '#ffc800';
  c.shadowBlur = 30;
  c.beginPath();
  c.arc(cx, cy, R + 4, 0, Math.PI * 2);
  c.stroke();
  c.shadowBlur = 0;

  // brend
  c.fillStyle = '#ffc800';
  yumaloq(c, 80, 96, 76, 76, 20);
  c.fill();
  c.fillStyle = '#0f172a';
  c.font = `900 50px ${shrift}`;
  c.textAlign = 'center';
  c.fillText('D', 118, 152);
  c.textAlign = 'left';
  c.font = `800 46px ${shrift}`;
  c.fillStyle = '#fff';
  c.fillText('doyse', 176, 150);
  const dw = c.measureText('doyse').width;
  c.fillStyle = '#d6283a';
  c.fillText('.uz', 176 + dw, 150);
  c.font = `800 64px ${shrift}`;
  const g2 = c.createLinearGradient(80, 0, 600, 0);
  g2.addColorStop(0, '#ffffff');
  g2.addColorStop(1, '#ffc800');
  c.fillStyle = g2;
  c.fillText('AI ustoz', 80, 290);

  // savol
  c.font = `700 40px ${shrift}`;
  const sq = qatorla(c, toza(q) || 'Huquqiy savol', W - 220, 3);
  const sh = 60 + sq.length * 52;
  c.fillStyle = 'rgba(255,200,0,0.12)';
  yumaloq(c, 80, 380, W - 160, sh, 28);
  c.fill();
  c.strokeStyle = 'rgba(255,200,0,0.5)';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#ffe27a';
  sq.forEach((t, i) => c.fillText(t, 110, 380 + 64 + i * 52));

  // javob
  let y = 380 + sh + 80;
  c.font = `400 34px ${matnF}`;
  c.fillStyle = 'rgba(255,255,255,0.9)';
  const qolgan = Math.max(4, Math.floor((H - 230 - y) / 50));
  qatorla(c, toza(a), W - 160, qolgan).forEach(t => {
    c.fillText(t, 80, y);
    y += 50;
  });

  // pastki chiziq
  const py = H - 150;
  c.fillStyle = '#ffc800';
  yumaloq(c, 80, py, W - 160, 84, 42);
  c.fill();
  c.fillStyle = '#0f172a';
  c.font = `800 36px ${shrift}`;
  c.textAlign = 'center';
  c.fillText('Davomini o‘qing → doyse.uz/chat/ai', W / 2, py + 54);
  c.textAlign = 'left';
  return new Promise(r => cv.toBlob(b => r({ blob: b, url: cv.toDataURL('image/png') }), 'image/png'));
}

/** Ulashish: telefonda tizim oynasi (rasm bilan), aks holda — ko'rib chiqish oynasi: yuklab olish + Telegram. */
export async function ulashKarta(q, a) {
  const havola = saytHavola('/chat/ai' + (q ? '?q=' + encodeURIComponent(q.slice(0, 200)) : ''));
  const matn = 'AI ustoz javobi — doyse.uz';
  let k;
  try {
    k = await kartaChiz(q, a);
  } catch {
    k = null;
  }
  const fayl = k?.blob && new File([k.blob], 'doyse-ai-ustoz.png', { type: 'image/png' });
  if (fayl && navigator.canShare?.({ files: [fayl] })) {
    try {
      await navigator.share({ files: [fayl], title: matn, text: matn + '\n' + havola });
      return;
    } catch (e) {
      if (e?.name === 'AbortError') return;
    }
  }
  const yukla = () => {
    if (!k) return;
    const l = h('a', { href: k.url, download: 'doyse-ai-ustoz.png' });
    document.body.append(l);
    l.click();
    l.remove();
    xabarnoma('Karta yuklab olindi');
  };
  const d = h(
    'dialog.ulash.aik',
    { 'aria-label': 'Ulashish' },
    h('div.ulash__bosh', h('strong', 'Doyse kartasi'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
    k && h('img.aik__rasm', { src: k.url, alt: 'AI ustoz javobi kartasi' }),
    h('div.ulash__amal', tugma('Rasmni yuklab olish', { keng: true, onclick: yukla }), tugma('Telegramda yuborish', { tur: 'oq', ikonka: 'telegram', keng: true, onclick: () => (tashqiOch(tgUlash(havola, matn)), d.close()) })),
  );
  d.addEventListener('click', e => e.target === d && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}
