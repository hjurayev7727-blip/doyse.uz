/* ---------- Huquq milliy sertifikati (24.11, APL-0010): #/milliy ----------
   40 qonun → har biriga O'yin (DOYSE o'yin dvigateli, O3S.ext) va Test; Rasmiy sinov (45 topshiriq, 90 daqiqa).
   Server: apps/api/src/sert.mjs (sert.home, sert.set, sert.test, sert.finish). Hammaga bepul, mehmon ham yechadi.
   Ko'rinishlar: #/milliy — bosh, #/milliy/test — davom etayotgan test, #/milliy/natija — oxirgi natija.
   Bundle'da: V, api, SES, STOK, pg10, ld10, route, toast, esc — umumiy doiradan. */
{
  const SX = { home: null, ld: 0, run: null, res: null, tm: 0 };
  const BOLIM = { 1: 'Davlat va huquq nazariyasi', 2: 'Konstitutsiyaviy huquq asoslari', 3: 'Huquq sohalari' };
  const sx = o => api({ ...o, ...(SES ? { token: SES } : {}), ...(STOK ? { stok: STOK } : {}) });
  const go = h => {
    if (location.hash === h) route();
    else location.hash = h;
  };
  const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const jami = s => s.y1 + s.y2 + s.o;

  function load(force) {
    if (SX.ld && !force) return;
    SX.ld = 1;
    sx({ a: 'sert.home' }).then(r => {
      SX.home = r?.ok ? r : { err: r?.err || 'net' };
      if (/^#\/milliy\/?$/.test(location.hash)) route();
    });
  }

  /* ----- A+ / GIPER a'zosi: bugungi vazifa (yagona platforma, 24.11) — A+ ko'prigi (aplus.js: apLoad → AP.plan) ----- */
  function apKarta() {
    if (!SES || typeof apLoad !== 'function') return '';
    if (!AP) {
      apLoad();
      const t = setInterval(() => {
        if (!AP) return;
        clearInterval(t);
        if (/^#\/milliy\/?$/.test(location.hash)) route();
      }, 400);
      setTimeout(() => clearInterval(t), 15000);
      return '';
    }
    if (AP.err || !AP.plan) return ''; // A+ a'zosi emas yoki ko'prik ishlamadi — karta chiqmaydi
    const nx = (AP.plan.steps || []).find(s => !s.done);
    return `<section class="sx-w"><div class="sx-r sx-ap"><div><b>A+ · bugungi vazifa</b><small>${nx ? esc(nx.title || '') : 'Bugungi reja bajarildi'}</small></div>
      <a class="sx-b sx-p" href="#/abituriyent">${nx ? 'Davom etamiz' : 'Rejani ko‘rish'}</a></div></section>`;
  }

  /* ----- bosh ----- */
  function card(q) {
    const n = jami(q.soni),
      off = n < 5;
    return `<article class="sx-q${off ? ' off' : ''}">
      <div class="sx-qh"><span class="sx-n">${q.n}</span><b>${esc(q.nom)}</b></div>
      <small>${off ? 'Savollar tayyorlanmoqda' : `${n} ta savol${q.best != null ? ` · eng yaxshi natija ${q.best}%` : ''}`}</small>
      <div class="sx-qa">
        <button class="sx-b" data-sx="oyin" data-q="${esc(q.id)}" ${off ? 'disabled' : ''}>O‘yin</button>
        <button class="sx-b sx-p" data-sx="test" data-q="${esc(q.id)}" ${off ? 'disabled' : ''}>Test</button>
      </div></article>`;
  }
  function bosh() {
    const H = SX.home;
    if (H.err)
      return pg10(
        'sx',
        '<header class="rh4 tp10"><h1>Milliy sertifikat</h1></header>',
        '<section class="sx-w"><p class="sx-e">Maʼlumot yuklanmadi. Sahifani yangilang.</p></section>',
      );
    const R = H.rasmiy,
      groups = [1, 2, 3]
        .map(b => {
          const L = H.qonunlar.filter(q => q.bolim === b);
          return `<section class="sx-w"><h2>${BOLIM[b]}</h2><div class="sx-g">${L.map(card).join('')}</div></section>`;
        })
        .join('');
    const top = `<header class="rh4 tp10 sx-top"><h1>Milliy sertifikat · Huquq</h1>
      <p>Rasmiy test tafsilotidagi 40 ta qonunchilik hujjati bo‘yicha o‘yinlar va testlar. Hammasi bepul.</p></header>`;
    const rasmiy = `<section class="sx-w"><div class="sx-r">
      <div><b>Rasmiy formatdagi sinov</b><small>${R.y1 + R.y2 + R.o} topshiriq: ${R.y1} ta bir javobli, ${R.y2} ta vaziyatli, ${R.o} ta ochiq javobli · ${R.vaqt / 60} daqiqa${H.bestRasmiy != null ? ` · eng yaxshi natija ${H.bestRasmiy}%` : ''}</small></div>
      <button class="sx-b sx-p" data-sx="rasmiy">Boshlash</button></div>
      ${H.kirgan ? '' : '<p class="sx-m">Natijalaringiz saqlanishi uchun tizimga kiring. Kirmasdan ham yechish mumkin.</p>'}</section>`;
    return pg10('sx', top, apKarta() + rasmiy + groups);
  }

  /* ----- o'yin: DOYSE dvigateliga tashqi to'plam ----- */
  async function oyin(id) {
    if (!window.O3S) return toast('O‘yinlar yuklanmadi — sahifani yangilang');
    const r = await sx({ a: 'sert.set', qonun: id });
    if (!r?.ok) return toast(r?.err === 'slow' ? 'Juda ko‘p so‘rov — birozdan keyin urinib ko‘ring' : 'Yuklanmadi');
    if (r.q.length < 3) return toast('Bu qonun bo‘yicha o‘yin savollari hali yetarli emas');
    const ty = new Set(['quiz']);
    if (r.p.length >= 3) ty.add('xotira');
    if (r.t.length) ty.add('tasnif');
    O3S.ext({
      id: 'sx-' + id,
      fan: 'sx',
      t: id,
      title: r.title,
      ty,
      n: r.q.length,
      free: 1,
      x: { q: r.q, p: r.p, t: r.t, w: r.w, o: [] },
      opt: null,
      on: {
        exit: () => {},
        ai: q =>
          q &&
          mdl(
            `<h3>${esc(q.q)}</h3><p class="sub2"><b>${esc(q.o?.[q.c] ?? '')}</b></p><p class="sub2">${esc(q.e || '')}</p><p class="sub2">${esc(q.s || '')}</p><div class="acts2"><button class="pill" data-x>Tushunarli</button></div>`,
          ),
      },
    });
  }

  /* ----- test ----- */
  async function boshla(o) {
    const r = await sx({ a: 'sert.test', ...o });
    if (r?.err === 'kam')
      return toast(
        o.tur === 'rasmiy'
          ? 'Rasmiy sinov uchun savollar bazasi hali to‘lmagan'
          : 'Bu qonun bo‘yicha savollar hali kam',
      );
    if (!r?.ok)
      return toast(r?.err === 'slow' ? 'Juda ko‘p so‘rov — birozdan keyin urinib ko‘ring' : 'Test boshlanmadi');
    SX.run = { ...r, ans: r.savollar.map(() => null), end: Date.now() + r.vaqt * 1000, qonun: o.qonun || null };
    SX.res = null;
    go('#/milliy/test');
  }
  function testView() {
    const T = SX.run;
    const qs = T.savollar
      .map((s, i) => {
        const body = s.o
          ? `<div class="sx-os">${s.o
              .map(
                (v, j) =>
                  `<button class="sx-o${T.ans[i] === j ? ' on' : ''}" data-sx="ans" data-i="${i}" data-j="${j}" aria-pressed="${T.ans[i] === j}"><span>${'ABCDEF'[j]}</span>${esc(v)}</button>`,
              )
              .join('')}</div>`
          : `<input class="sx-in" data-sxin="${i}" maxlength="300" placeholder="Javobni yozing" value="${esc(T.ans[i] ?? '')}" autocomplete="off">`;
        return `<li class="sx-t" id="sx-t${i}"><p class="sx-tq"><span>${i + 1}.</span>${s.tur === 'y2' ? '<em>Vaziyat</em> ' : s.tur === 'o' ? '<em>Ochiq javob</em> ' : ''}${esc(s.q)}</p>${body}</li>`;
      })
      .join('');
    clearInterval(SX.tm);
    SX.tm = setInterval(tick, 1000);
    setTimeout(tick, 0);
    const top = `<header class="rh4 tp10 sx-top sx-tt"><h1>${esc(T.title)}</h1><div class="sx-tm"><b id="sxTime">${mmss(Math.max(0, Math.round((T.end - Date.now()) / 1000)))}</b><small id="sxCnt"></small></div></header>`;
    return pg10(
      'sx',
      top,
      `<section class="sx-w"><ol class="sx-ts">${qs}</ol><div class="sx-end"><button class="sx-b sx-p sx-big" data-sx="fin">Yakunlash</button></div></section>`,
    );
  }
  function tick() {
    const T = SX.run,
      el = document.getElementById('sxTime');
    if (!T || !el) return clearInterval(SX.tm);
    const s = Math.max(0, Math.round((T.end - Date.now()) / 1000));
    el.textContent = mmss(s);
    el.classList.toggle('low', s < 60);
    const c = document.getElementById('sxCnt');
    if (c) c.textContent = `${T.ans.filter(a => a != null && a !== '').length} / ${T.ans.length} javob`;
    if (!s) finish(1);
  }
  async function finish(auto) {
    const T = SX.run;
    if (!T || T.sending) return;
    const bo = T.ans.filter(a => a == null || a === '').length;
    if (!auto && bo && !confirm(`${bo} ta savolga javob berilmagan. Yakunlaysizmi?`)) return;
    T.sending = 1;
    clearInterval(SX.tm);
    const r = await sx({
      a: 'sert.finish',
      id: T.id,
      javoblar: T.ans.map(a => (typeof a === 'string' ? a.trim() : a)),
    });
    if (!r?.ok) {
      T.sending = 0;
      SX.tm = setInterval(tick, 1000);
      return toast('Natija yuborilmadi — internetni tekshirib, qayta bosing');
    }
    SX.res = { ...r, title: T.title, savollar: T.savollar, qonun: T.qonun };
    SX.run = null;
    SX.ld = 0; // eng yaxshi natija yangilansin
    go('#/milliy/natija');
  }

  /* ----- natija ----- */
  function natija() {
    const R = SX.res,
      p = R.jami ? Math.round((R.togri * 100) / R.jami) : 0,
      NOM = { y1: 'Bir javobli', y2: 'Vaziyatli', o: 'Ochiq javobli' };
    const turlar = Object.entries(R.tur)
      .map(([k, v]) => `<span><b>${v.togri}/${v.jami}</b>${NOM[k] || k}</span>`)
      .join('');
    const xato = R.res
      .filter(x => !x.ok)
      .map(x => {
        const s = R.savollar[x.i];
        return `<li class="sx-t"><p class="sx-tq"><span>${x.i + 1}.</span>${esc(s.q)}</p>
        ${x.tur === 'o' ? `<p class="sx-my">Sizning javobingiz: ${esc(x.sizniki || '—')}</p>` : ''}
        <p class="sx-ok">To‘g‘ri javob: <b>${esc(x.javob)}</b></p>${x.e ? `<p class="sx-ex">${esc(x.e)}</p>` : ''}${x.s ? `<p class="sx-s">${esc(x.s)}</p>` : ''}</li>`;
      })
      .join('');
    const top = `<header class="rh4 tp10 sx-top"><h1>${esc(R.title)}</h1></header>`;
    const body = `<section class="sx-w"><div class="sx-sc"><b>${R.togri} / ${R.jami}</b><small>${p}% to‘g‘ri${R.kech ? ' · vaqt tugagandan keyin yuborildi' : ''}</small><div class="sx-tr">${turlar}</div></div>
      <div class="sx-qa sx-c">${R.qonun ? `<button class="sx-b sx-p" data-sx="test" data-q="${esc(R.qonun)}">Yana test</button><button class="sx-b" data-sx="oyin" data-q="${esc(R.qonun)}">O‘yin</button>` : '<button class="sx-b sx-p" data-sx="rasmiy">Yana sinov</button>'}<a class="sx-b" href="#/milliy">Barcha qonunlar</a></div></section>
      ${xato ? `<section class="sx-w"><h2>Xatolar ustida ishlash</h2><ol class="sx-ts">${xato}</ol></section>` : '<section class="sx-w"><p class="sx-m">Barcha javoblar to‘g‘ri.</p></section>'}`;
    return pg10('sx', top, body);
  }

  // 25.11 (egasi): sert_* jadvallari va savol banki prod D1 da yo'q — chiqquncha yopiq (Mini App: SERT=false). Ochish: true.
  const SERT_OCHIQ = false;
  V.milliy = h => {
    if (!SERT_OCHIQ) {
      setTimeout(() => location.replace('#/abituriyent'), 0);
      return ld10('Milliy sertifikat');
    }
    const sub = h?.[1] || '';
    if (sub === 'test' && SX.run) return testView();
    if (sub === 'natija' && SX.res) return natija();
    clearInterval(SX.tm);
    if (!SX.home || !SX.ld) {
      load(1);
      return ld10('Milliy sertifikat');
    }
    return bosh();
  };

  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-sx]');
    if (!b) return;
    const k = b.dataset.sx;
    if (k === 'oyin') oyin(b.dataset.q);
    else if (k === 'test') boshla({ qonun: b.dataset.q });
    else if (k === 'rasmiy') {
      if (confirm('Rasmiy formatdagi sinov 90 daqiqa davom etadi. Boshlaymizmi?')) boshla({ tur: 'rasmiy' });
    } else if (k === 'fin') finish(0);
    else if (k === 'ans' && SX.run) {
      const i = +b.dataset.i,
        j = +b.dataset.j;
      SX.run.ans[i] = j;
      for (const o of document.querySelectorAll(`#sx-t${i} .sx-o`)) {
        const on = +o.dataset.j === j;
        o.classList.toggle('on', on);
        o.setAttribute('aria-pressed', on);
      }
      tick();
    }
  });
  document.addEventListener('input', e => {
    const i = e.target?.dataset?.sxin;
    if (i != null && SX.run) {
      SX.run.ans[+i] = e.target.value;
      tick();
    }
  });
  // test davomida sahifadan chiqib ketish — ogohlantirish (yangilash yoki yopish)
  addEventListener('beforeunload', e => {
    if (SX.run && !SX.run.sending) e.preventDefault();
  });
}
