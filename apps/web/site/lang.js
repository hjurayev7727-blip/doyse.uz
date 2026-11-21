// v10: talaba ilovasi tili (uz / ru / en). Interfeys matnlari o'zbekcha yozilgan; bu fayl ularni lug'at (i18n.js)
// bo'yicha ko'rsatish paytida almashtiradi: butun matn mos kelsa — to'liq, aks holda ma'lum bo'laklar (eng uzuni birinchi).
// Savollar va dalillar tarjimasi serverdan keladi (api: lang). LANG — data.js da.
(function () {
  if (typeof LANG === 'undefined' || LANG === 'uz' || typeof I18N_DICT === 'undefined') return;
  const D = I18N_DICT,
    L = LANG;
  try {
    document.documentElement.lang = L;
  } catch (e) {}
  const keys = Object.keys(D)
    .filter(k => D[k][L] && k.length >= 2)
    .sort((a, b) => b.length - a.length);
  if (!keys.length) return;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // So'z ichidan emas: bo'lak harf bilan boshlansa/tugasa — atrofida harf bo'lmasin
  const re = new RegExp(
    keys
      .map(k => (/^\p{L}/u.test(k) ? '(?<![\\p{L}ʻʼ‘’])' : '') + esc(k) + (/\p{L}$/u.test(k) ? '(?![\\p{L}ʻʼ‘’])' : ''))
      .join('|'),
    'gu',
  );
  const norm = s => s.replace(/\s+/g, ' ').trim();
  function tr(s) {
    if (!s || !/[A-Za-z]/.test(s)) return s;
    const t = norm(s),
      d = D[t];
    if (d && d[L]) return s.replace(s.trim(), d[L]);
    return s.replace(re, m => (D[m] && D[m][L]) || m);
  }
  window.T = tr; // kodda kerak bo'lsa: T('O‘zbekcha matn')
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, NOSCRIPT: 1 };
  function walk(root) {
    if (root.nodeType === 3) {
      // <script>/<style> ichidagi matn hech qachon tarjima qilinmaydi (parser skript matnini qo'shayotganda observer uni ko'radi — inglizcha «won't» kodni buzar edi)
      const p = root.parentNode;
      if (!p || SKIP[p.nodeName] || (p.closest && p.closest('.notr'))) return;
      const v = tr(root.nodeValue);
      if (v !== root.nodeValue) root.nodeValue = v;
      return;
    }
    if (root.nodeType !== 1 || SKIP[root.tagName] || (root.classList && root.classList.contains('notr'))) {
      if (root.nodeType === 1 && root.tagName === 'INPUT')
        for (const a of ['placeholder', 'title']) {
          const v = root.getAttribute(a);
          if (v) {
            const t = tr(v);
            if (t !== v) root.setAttribute(a, t);
          }
        }
      return;
    }
    for (const a of ['placeholder', 'title', 'aria-label']) {
      const v = root.getAttribute && root.getAttribute(a);
      if (v) {
        const t = tr(v);
        if (t !== v) root.setAttribute(a, t);
      }
    }
    for (let c = root.firstChild; c; c = c.nextSibling) walk(c);
  }
  const start = () => {
    walk(document.body);
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'characterData') walk(m.target);
        else m.addedNodes.forEach(walk);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
  const A = window.alert.bind(window),
    C = window.confirm.bind(window);
  window.alert = m => A(tr(String(m)));
  window.confirm = m => C(tr(String(m)));
})();

// Til tanlash tugmalari (profil / onboarding): langPick(el) — el ichiga 3 ta tugma
function langPick(el) {
  if (!el) return;
  const cur = typeof LANG === 'undefined' ? 'uz' : LANG;
  el.innerHTML = [
    ['uz', 'O‘zbekcha'],
    ['ru', 'Русский'],
  ] /* v30: ingliz tili olib tashlandi */
    .map(
      ([k, n]) =>
        '<button class="pill notr' +
        (k === cur ? ' on' : '') +
        '" data-l="' +
        k +
        '" style="margin:2px;padding:5px 12px;font-size:12.5px;min-height:0">' +
        n +
        '</button>',
    )
    .join('');
  el.querySelectorAll('button').forEach(
    b =>
      (b.onclick = () => {
        try {
          localStorage.setItem('dy_lang', b.dataset.l);
          ['bank6', 'bankkey2'].forEach(k => localStorage.removeItem('dy_' + k));
        } catch (e) {}
        location.reload();
      }),
  );
}
