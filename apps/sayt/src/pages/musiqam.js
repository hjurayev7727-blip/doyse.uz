// 16.12 (Sultan kartalari 15, 17, 18): «Musiqam» — har ustoz o'z mp3 faylini yuklaydi yoki YouTube havolasini qo'shadi.
// Sozlamalar ichida turadi; ro'yxat doska va Studiya «Musiqa» tanlovida «♪ / ▶» belgisi bilan chiqadi.
import './musiqam.css';
import { h, mount } from '../core/dom.js';
import { S } from '../core/sessiya.js';
import { api, xatoMatni } from '../core/api.js';
import { ikon } from '../ui/ikon.js';
import { qoshiqlarYukla } from '../core/ovoz.js';

const XATO = { type: 'Faqat mp3, m4a yoki ogg fayl', size: '15 MB dan katta', link: 'YouTube havolasi noto‘g‘ri', slow: 'Juda ko‘p urinish, keyinroq', auth: 'Avval kiring', off: 'Yuklash hozir o‘chiq' };
const xm = e => XATO[e] || xatoMatni(e) || 'Saqlanmadi';

/** ozgar(l) — ro'yxat o'zgarganda (masalan, Studiya tanlovini yangilash uchun). */
export function musiqam({ ozgar } = {}) {
  const royxat = h('ul.mq-royxat', { 'aria-live': 'polite' });
  const holat = h('small.mq-holat', { role: 'status' });
  let L = [];
  const chiz = () =>
    mount(
      royxat,
      ...(L.length
        ? L.map(x =>
            h(
              'li.mq-qator',
              h('span.mq-belgi', x.y ? '▶' : '♪'),
              h('span.mq-nom', x.n, h('small', x.y ? 'YouTube' : 'mp3')),
              h('button.mq-ochir', { type: 'button', 'aria-label': x.n + ' — o‘chirish', title: 'O‘chirish', onclick: () => ochir(x.y || x.k) }, ikon('yop', { o: 16 })),
            ),
          )
        : [h('li.mq-bosh', 'Hali musiqa yo‘q. mp3 yuklang yoki YouTube havolasini qo‘ying.')]),
    );
  const yangila = async l => {
    L = l || [];
    chiz();
    await qoshiqlarYukla(true);
    ozgar?.(L);
  };
  const ochir = async k => {
    const r = await api('web.musiqa.oz', { token: S.token, del: k });
    if (r.err) return void (holat.textContent = xm(r.err));
    holat.textContent = 'O‘chirildi';
    yangila(r.l);
  };
  const yukla = async fayllar => {
    for (const f of fayllar) {
      if (f.size > 15 << 20) {
        holat.textContent = f.name + ': 15 MB dan katta';
        continue;
      }
      holat.textContent = 'Yuklanmoqda: ' + f.name;
      const nomi = f.name.replace(/\.[^.]+$/, '').slice(0, 80);
      const r = await fetch('/api/mus/up', { method: 'POST', headers: { 'x-token': S.token || '', 'x-nom': encodeURIComponent(nomi) }, body: f, credentials: 'same-origin' })
        .then(x => x.json())
        .catch(() => ({ err: 'net' }));
      if (r.err) {
        holat.textContent = f.name + ': ' + xm(r.err);
        continue;
      }
      holat.textContent = 'Qo‘shildi: ' + nomi;
      await yangila(r.l);
    }
  };
  const fayl = h('input', { type: 'file', accept: 'audio/mpeg,audio/mp4,audio/ogg,.mp3,.m4a,.ogg', multiple: true, hidden: true, onchange: e => yukla([...e.target.files]) });
  const havola = h('input.kiritma', { type: 'url', placeholder: 'https://youtu.be/…', 'aria-label': 'YouTube havolasi', inputmode: 'url' });
  const nom = h('input.kiritma', { type: 'text', placeholder: 'Nomi (ixtiyoriy)', 'aria-label': 'Qo‘shiq nomi', maxlength: 80 });
  const ytQosh = async e => {
    e.preventDefault();
    if (!havola.value.trim()) return void (holat.textContent = 'Havolani qo‘ying');
    const r = await api('web.musiqa.oz', { token: S.token, yt: havola.value.trim(), n: nom.value.trim() });
    if (r.err) return void (holat.textContent = xm(r.err));
    havola.value = nom.value = '';
    holat.textContent = 'YouTube qo‘shig‘i qo‘shildi';
    yangila(r.l);
  };
  api('web.musiqa.oz', { token: S.token }).then(r => yangila(r.l || []));
  return h(
    'div.mq',
    h('div.mq-amal', h('button.btn.btn--sariq.btn--kichik', { type: 'button', onclick: () => fayl.click() }, ikon('plus', { o: 16 }), h('span', 'mp3 yuklash')), fayl),
    h('form.mq-yt', { onsubmit: ytQosh }, havola, nom, h('button.btn.btn--oq.btn--kichik', { type: 'submit' }, 'YouTube qo‘shish')),
    holat,
    royxat,
    h('p.kichik', 'Darsga bitta musiqa tanlanadi, o‘yin paytida doskadagi Sozlamalardan almashtirsa bo‘ladi. Faqat o‘zingiz huquqiga ega bo‘lgan musiqani yuklang.'),
  );
}
