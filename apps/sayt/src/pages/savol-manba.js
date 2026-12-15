// Savol muharririga tayyor savollar (15.12): «Bazadan tanlash» (fan → mavzu → belgilash) va «AI bilan 10 savol» (web.ug.ai).
// Ikkalasi ham savollarni muharrirga qo'shadi — ustoz har birini tahrirlaydi yoki o'chiradi.
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { tugma, skelet } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { mavzuTanlov, mavzuSavollari } from './mavzu-select.js';

// server saqlash chegarasi (jonli-sozlama.mjs savolTekshir): uzunrog'i yarmidan kesilib qolardi
const sigadi = x => x.q.length <= 240 && x.o.length >= 2 && x.o.every(v => v && v.length <= 90);
const savol = x => ({ tur: 'test', q: x.q, o: x.o.slice(0, 6), c: x.c | 0, e: String(x.e || '').slice(0, 300) });

export function oyna(nom, ...ichi) {
  const d = h('dialog.ulash.sm-oyna', { 'aria-label': nom }, h('div.ulash__bosh', h('strong', nom), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))), ...ichi);
  d.addEventListener('click', e => e.target === d && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}

export async function bazadanTanla(qosh) {
  const F = ((await fanlar().catch(() => ({}))).fans || []).filter(f => f.st !== 'soon');
  const joy = h('div.sm-royxat');
  const belgi = new Set();
  const qoshT = tugma('Qo‘shish', { keng: true, disabled: true, onclick: () => (qosh([...belgi].map(savol)), d.close()) });
  const yozuv = () => {
    qoshT.disabled = !belgi.size;
    qoshT.lastChild.textContent = belgi.size ? belgi.size + ' ta savolni qo‘shish' : 'Qo‘shish';
  };
  const m = mavzuTanlov(F, {
    ozgar: async () => {
      belgi.clear();
      yozuv();
      const set = m.mavzu.value;
      if (!set) return mount(joy);
      mount(joy, skelet('qator', 2));
      const L = (await mavzuSavollari(set)).filter(sigadi);
      if (m.mavzu.value !== set) return;
      mount(
        joy,
        ...(L.length
          ? L.map(x => h('label.sm-savol', h('input', { type: 'checkbox', onchange: e => (e.target.checked ? belgi.add(x) : belgi.delete(x), yozuv()) }), h('span', h('strong', x.q), h('small', x.o[x.c]))))
          : [h('p.kichik', 'Bu mavzuda test savoli yo‘q.')]),
      );
    },
  });
  const d = oyna('Bazadan savol tanlash', ...m.node, joy, qoshT);
}

const AI_XATO = {
  off: 'AI hozir o‘chiq. Bazadan tanlang yoki o‘zingiz yozing.',
  prem: 'AI bilan savol tuzish — Premium.',
  coins: 'Coin yetmaydi: 10 ta savol — 60 coin.',
  budget: 'Bu oy AI byudjeti tugadi. Bazadan tanlang.',
  month: 'Bu oy AI limiti tugadi.',
  src: 'Mavzuni to‘liqroq yozing.',
  limit: 'Biroz kuting va qayta urining.',
  ai: 'AI javob bermadi. Qayta urinib ko‘ring.',
};
export function aiSavollar(qosh) {
  const tekin = S.premium || S.vip || S.ustoz;
  const mavzu = h('input.kiritma', { maxlength: 200, required: true, minlength: 5, placeholder: 'Masalan: Zaruriy mudofaa va uning chegarasi', 'aria-label': 'Mavzu' });
  const holat = h('p.kichik', { role: 'status' });
  const t = tugma(tekin ? '10 ta savol tuzish' : '10 ta savol tuzish · 60 coin', { type: 'submit', ikonka: 'uchqun', keng: true });
  const d = oyna(
    'AI bilan savol yaratish',
    h(
      'form.sm-forma',
      {
        onsubmit: async e => {
          e.preventDefault();
          t.disabled = true;
          holat.textContent = 'AI tuzmoqda, 10–30 soniya…';
          const r = await api('web.ug.ai', { token: S.token, stok: S.stok || undefined, type: 'quiz', src: 'free', topic: mavzu.value.trim(), n: 10 });
          t.disabled = false;
          const L = (r.items || []).map(x => ({ ...x, o: (x.o || []).filter(Boolean) })).filter(sigadi);
          if (r.err || !L.length) return void (holat.textContent = AI_XATO[r.err || 'ai'] || xatoMatni(r.err));
          qosh(L.map(savol));
          d.close();
        },
      },
      mavzu,
      holat,
      t,
    ),
  );
}
