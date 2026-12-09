// platforma.js ishga tushmasa (skript xatosi, uzilgan yuklash, eski kesh) sahifa «Yuklanmoqda…»da qotib qolmasin.
(() => {
  let bad = false;
  const stuck = () => {
    const v = document.getElementById('vw');
    return v && v.children.length === 1 && /Yuklanmoqda/.test(v.textContent) ? v : null;
  };
  const reload = () => location.reload();
  const show = () => {
    const v = stuck();
    if (!v) return;
    v.innerHTML =
      '<div style="max-width:520px;margin:14vh auto;padding:24px;text-align:center"><h1 style="font-size:24px;margin:0 0 10px">Sahifa yuklanmadi</h1><p style="margin:0 0 18px;opacity:.75">Internet aloqasini tekshirib, qayta yuklang.</p><button id="hq" type="button" style="padding:12px 22px;border-radius:999px;border:0;background:#F5C451;color:#111;font:600 15px system-ui;cursor:pointer">Qayta yuklash</button></div>';
    document.getElementById('hq').onclick = () =>
      (window.caches ? caches.keys().then(k => Promise.all(k.map(x => caches.delete(x)))) : Promise.resolve()).then(
        reload,
        reload,
      );
  };
  addEventListener(
    'error',
    e => {
      // 09.12: fayl yuklanmasa yoki kesh HTML bersa (MIME rad) — bad emas: load'da heal ?r= bilan qayta yuklaydi
      if (/platforma\.(?:[0-9a-f]+\.)?js/.test(e?.filename || '')) {
        bad = true;
        setTimeout(show, 1500);
      }
    },
    true,
  );
  setTimeout(() => {
    if (!bad) show();
  }, 15000);
  // 17.11: deploydan keyin Cloudflare chekkasi yangi platforma.<hash>.js o'rniga index.html ni (1 yil, immutable) keshlab qo'yishi mumkin —
  // skript «yuklanadi», lekin ishlamaydi (window.R17 yo'q). Shunda bir marta ?r= bilan (boshqa kesh kaliti) qayta yuklaymiz; CSS ham.
  const heal = () => {
    if (window.R17) {
      try {
        sessionStorage.removeItem('dy_heal');
      } catch (e) {
        /* yopiq */
      }
      return;
    }
    if (bad) return;
    let n = 0;
    try {
      n = +sessionStorage.getItem('dy_heal') || 0;
      sessionStorage.setItem('dy_heal', n + 1);
    } catch (e) {
      /* yopiq */
    }
    if (n > 1) return;
    const r = '?r=' + Date.now();
    document.querySelectorAll('link[rel=stylesheet][href*="/platforma."]').forEach(l => {
      const c = l.cloneNode();
      c.href = l.getAttribute('href').split('?')[0] + r;
      l.after(c);
    });
    const o = document.querySelector('script[src*="/platforma."]');
    if (!o) return;
    const sc = document.createElement('script');
    sc.src = o.getAttribute('src').split('?')[0] + r;
    document.body.appendChild(sc);
  };
  if (document.readyState === 'complete') heal();
  else addEventListener('load', heal);
})();
