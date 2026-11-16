// platforma.js ishga tushmasa (skript xatosi, uzilgan yuklash, eski kesh) sahifa «Yuklanmoqda…»da qotib qolmasin.
(() => {
  let bad = false;
  const stuck = () => { const v = document.getElementById('vw'); return v && v.children.length === 1 && /Yuklanmoqda/.test(v.textContent) ? v : null; };
  const reload = () => location.reload();
  const show = () => {
    const v = stuck(); if (!v) return;
    v.innerHTML = '<div style="max-width:520px;margin:14vh auto;padding:24px;text-align:center"><h1 style="font-size:24px;margin:0 0 10px">Sahifa yuklanmadi</h1><p style="margin:0 0 18px;opacity:.75">Internet aloqasini tekshirib, qayta yuklang.</p><button id="hq" type="button" style="padding:12px 22px;border-radius:999px;border:0;background:#F5C451;color:#111;font:600 15px system-ui;cursor:pointer">Qayta yuklash</button></div>';
    document.getElementById('hq').onclick = () => (window.caches ? caches.keys().then(k => Promise.all(k.map(x => caches.delete(x)))) : Promise.resolve()).then(reload, reload);
  };
  addEventListener('error', e => { if (/platforma\.(?:[0-9a-f]+\.)?js/.test(e?.filename || e?.target?.src || '')) { bad = true; setTimeout(show, 1500); } }, true);
  setTimeout(() => { if (!bad) show(); }, 15000);
})();
