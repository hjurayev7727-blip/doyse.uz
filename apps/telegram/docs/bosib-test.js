// Bosib tekshirish (DOY-0034, egasi 16-poll 15): har tabdagi har bir data-a tugmasi bir marta bosiladi, JS xatolari yig'iladi.
// Ishlatish: sh docs/shot-prep.sh, _shot ni ochib, konsolda: await import('./_bosib.js') yoki faylni to'liq qo'yib, await bosib('fan')
// shortcut: soxta server (mock.js) javob bermagan amal «Nimadir ishlamadi» deydi — bu xato sanalmaydi; faqat JS istisnolari va «undefined» matni.
window.bosib = async function (mode) {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const errs = [];
  let cur = '';
  const onErr = e => errs.push(cur + ' → ' + (e.message || (e.reason && (e.reason.message || e.reason))));
  addEventListener('error', onErr);
  addEventListener('unhandledrejection', onErr);
  const oe = console.error;
  console.error = (...a) => { errs.push(cur + ' → console: ' + a.join(' ').slice(0, 200)); oe(...a); };
  const root = () => document.querySelector('#m6') || document.body;
  const reset = () => {
    document.querySelectorAll('.ov,.dim,.sv,#dyug').forEach(x => x.remove());
  };
  if (mode === 'sert') { document.querySelector('[data-a=mode][data-m=sert]')?.click(); await w(800); reset(); }
  // tashqariga chiqaradigan yoki sahifani yangilaydigan amallar bosilmaydi
  const SKIP = new Set(['logout', 'link', 'reload', 'setfan', 'webopen', 'out', 'share', 'sharego', 'invite', 'homeadd', 'mode', 'rld', 'qr', 'exit', 'avdel', 'sxjcopy', 'copy', 'y9copy', 'pay', 'y9pack', 'sxjpay', 'sxjsend', 'stemo']);
  const seen = new Set(), soft = new Set();
  let clicks = 0, missed = 0;
  const key = b => b.dataset.a + ':' + (b.dataset.p || b.dataset.k || b.dataset.tab || '').slice(0, 6);
  // ilova istisnoni o'zi ushlab «Nimadir ishlamadi» deydi — alohida ro'yxat (soxta serverda javob yo'qligi ham shunday ko'rinadi)
  const check = () => {
    const txt = [...document.querySelectorAll('.ov,.dim')].map(x => x.textContent).join(' ') || root().textContent;
    const bad = txt.match(/.{0,30}(\bundefined\b|\bNaN\b|\[object Object\]).{0,30}/);
    if (bad) errs.push(cur + ' → matnda: ' + bad[0].replace(/\s+/g, ' '));
    const t = document.querySelector('.toast');
    if (t && /Nimadir ishlamadi/.test(t.textContent)) { if ((window.__MISS || []).length === missed) soft.add(cur); t.textContent = ''; }
    missed = (window.__MISS || []).length;
  };
  for (let tab = 0; tab < 5; tab++) {
    for (let pass = 0; pass < 60; pass++) {
      reset();
      const tb = document.querySelector('.k-tab [data-tab="' + tab + '"]');
      tb && tb.click();
      await w(150);
      const next = [...root().querySelectorAll('[data-a]')].find(b => {
        const k = tab + ':' + b.dataset.a + ':' + (b.dataset.p || b.dataset.k || b.dataset.tab || '').slice(0, 6);
        return !seen.has(k) && !SKIP.has(b.dataset.a) && !b.disabled;
      });
      if (!next) break;
      const a = next.dataset.a;
      seen.add(tab + ':' + a + ':' + (next.dataset.p || next.dataset.k || next.dataset.tab || '').slice(0, 6));
      cur = 'tab' + tab + ' ' + a + (next.dataset.p ? '(' + next.dataset.p + ')' : '');
      try { next.click(); } catch (e) { errs.push(cur + ' → ' + e.message); }
      clicks++;
      await w(350);
      check();
      // ochilgan oyna ichidagi tugmalar (ikkinchi qavat)
      const outer = cur;
      for (let i = 0; i < 12; i++) {
        const b = [...document.querySelectorAll('.ov [data-a],.dim [data-a]')].find(x => !seen.has('in:' + key(x)) && !SKIP.has(x.dataset.a) && !/^(closeov|close|tab|qexit)$/.test(x.dataset.a) && !x.disabled);
        if (!b) break;
        seen.add('in:' + key(b));
        cur = outer + ' > ' + b.dataset.a;
        try { b.click(); } catch (e) { errs.push(cur + ' → ' + e.message); }
        clicks++;
        await w(300);
        check();
      }
    }
  }
  reset();
  removeEventListener('error', onErr);
  removeEventListener('unhandledrejection', onErr);
  console.error = oe;
  return { mode: mode || 'fan', clicks, errors: [...new Set(errs)], soft: [...soft], api: [...new Set(window.__API || [])].length, missing: [...new Set(window.__MISS || [])] };
};
