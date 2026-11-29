/* ---------- 15.11.2026: YENGILLIKLAR (12-poll, 11–12-savol). Server: src/yengil.mjs.
   Talaba Profilda yoqadi: ovozli oʻqish (sifatli oʻzbek ovozi — R2 tts/<h>.mp3 boʻlsa), kirill yozuvi, yirik shrift.
   Ustoz: oʻz ochiq sinfidagi talabaga qoʻshimcha vaqt (1,5×) — studiyaning talaba oynasiga tugma qoʻshiladi (MutationObserver; studiya.js ga tegilmaydi).
   window.YNG.k — vaqt koeffitsienti: oʻyin taymerlari shunga koʻpaytiriladi. Klasslar «yng-» prefiksi bilan. ---------- */
{
  /*tr{*/ // oʻzbek lotin → kirill (A+ apps/aplus/src/lib/translit.ts dan; 1995-yil qoidalari). test/yengil.unit.mjs shu blokni ajratib sinaydi
  const APOS = "['‘’ʻʼ`]",
    VOW = 'aeiouAEIOU';
  const DIG = [
    [new RegExp(`o${APOS}`, 'gi'), 'ў', 'Ў'],
    [new RegExp(`g${APOS}`, 'gi'), 'ғ', 'Ғ'],
    [/ts(?=i[yo])/gi, 'ц', 'Ц'],
    [/sh/gi, 'ш', 'Ш'],
    [/ch/gi, 'ч', 'Ч'],
    [/yo/gi, 'ё', 'Ё'],
    [/yu/gi, 'ю', 'Ю'],
    [/ya/gi, 'я', 'Я'],
  ];
  const ONE = {
    a: 'а',
    b: 'б',
    d: 'д',
    f: 'ф',
    g: 'г',
    h: 'ҳ',
    i: 'и',
    j: 'ж',
    k: 'к',
    l: 'л',
    m: 'м',
    n: 'н',
    o: 'о',
    p: 'п',
    q: 'қ',
    r: 'р',
    s: 'с',
    t: 'т',
    u: 'у',
    v: 'в',
    x: 'х',
    y: 'й',
    z: 'з',
    c: 'с',
    w: 'в',
  };
  const caseLike = (m, lo, up) => (m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() ? up : lo);
  function toCyr(text) {
    let s = text;
    s = s.replace(/(^|[^a-zA-Zʻ'‘’])([Yy][Ee])/g, (_, p, ye) => p + (ye[0] === 'Y' ? 'Е' : 'е'));
    s = s.replace(new RegExp(`([${VOW}])([Yy][Ee])`, 'g'), (_, v, ye) => v + (ye[0] === 'Y' ? 'Е' : 'е'));
    s = s.replace(/(^|[^a-zA-Zа-яА-ЯўғқҳЎҒҚҲ'‘’ʻ])([Ee])/g, (_, p, e) => p + (e === 'E' ? 'Э' : 'э'));
    for (const [re, lo, up] of DIG) s = s.replace(re, m => caseLike(m, lo, up));
    s = s.replace(new RegExp(`(?<=[a-zA-Zа-яА-Я])${APOS}(?=[a-zA-Zа-яА-Я])`, 'g'), 'ъ');
    return s.replace(/[a-zA-Z]/g, ch => {
      const lo = ONE[ch.toLowerCase()] ?? (ch.toLowerCase() === 'e' ? 'е' : ch);
      return ch === ch.toUpperCase() ? lo.toUpperCase() : lo;
    });
  }
  // havola, email, @nik, #teg va brend nomlari — oʻgirilmaydi
  const KEEP =
    /(https?:\/\/\S+|www\.\S+|[\w.+-]+@[\w-]+\.[\w.]+|@\w+|#\w+|\b(?:Google|Telegram|YouTube|Doyse|Doyse|Payme|Click|Premium|VIP|XP|PIN|QR|PDF|ID)\b)/g;
  function toCyrSafe(t) {
    let out = '',
      last = 0;
    for (const m of t.matchAll(KEEP)) {
      out += toCyr(t.slice(last, m.index)) + m[0];
      last = m.index + m[0].length;
    }
    return out + toCyr(t.slice(last));
  }
  /*}tr*/

  const Y = (window.YNG = { k: 1, o: { tts: 0, kir: 0, big: 0 }, cyr: toCyrSafe });
  let LD = 0,
    OBS = null,
    Q = new Set(),
    RAF = 0;
  const read = () => {
    try {
      return JSON.parse(sget('yng') || 'null');
    } catch {
      return null;
    }
  };

  /* ----- kirill: sahifadagi lotin matn oʻgiriladi (yangi paydo boʻlgani ham); oʻchirilsa — asli tiklanadi ----- */
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'NOSCRIPT', 'svg', 'SVG']),
    LAT = /[A-Za-zʻ‘’']/,
    ATTR = ['placeholder', 'aria-label', 'title'];
  const OT = new WeakMap(),
    OA = new WeakMap();
  const skip = el => {
    for (let e = el; e; e = e.parentElement)
      if (SKIP.has(e.tagName) || e.hasAttribute('data-no-translit') || e.isContentEditable || /^gg/.test(e.id))
        return true;
    return false;
  };
  function cText(n) {
    const v = n.nodeValue || '';
    if (!LAT.test(v) || skip(n.parentElement)) return;
    const x = toCyrSafe(v);
    if (x !== v) {
      OT.set(n, v);
      n.nodeValue = x;
    }
  }
  function cAttr(el) {
    if (skip(el)) return;
    for (const a of ATTR) {
      const v = el.getAttribute(a);
      if (!v || !LAT.test(v)) continue;
      OA.set(el, { ...(OA.get(el) || {}), [a]: v });
      el.setAttribute(a, toCyrSafe(v));
    }
  }
  function cTree(root) {
    if (root.nodeType === 3) return cText(root);
    if (root.nodeType !== 1) return;
    cAttr(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode())
      if (n.nodeType === 3) cText(n);
      else cAttr(n);
  }
  function restore() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) {
        const o = OT.get(n);
        if (o !== undefined) n.nodeValue = o;
      } else {
        const o = OA.get(n);
        if (o) for (const [k, v] of Object.entries(o)) n.setAttribute(k, v);
      }
    }
  }
  const orig = n => (n.nodeType === 3 ? (OT.get(n) ?? n.nodeValue) : ''); // ovoz kaliti lotin matndan hisoblanadi

  /* ----- ovozli oʻqish: savol va har variant alohida kalit (variantlar har safar aralashadi) — server ttsHash bilan bir xil; savol ovozi boʻlsa tugma ----- */
  const QS = '.o3q, .lvq h2, .tlf-qt, .vqi h3',
    OS = '.o3opts button, .lvo button, .tlf-an button',
    TTS = new Map();
  const txt = el => {
    let s = '';
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (!n.parentElement.closest('i,svg,.n4,.yng-say')) s += orig(n);
    return s
      .replace(/^[▲◆●■]\s*/, '')
      .normalize('NFC')
      .replace(/\s+/g, ' ')
      .trim();
  };
  async function hash(s) {
    const d = new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)));
    return Array.from(d.slice(0, 8), x => x.toString(16).padStart(2, '0')).join('');
  }
  const src = h => {
    if (!TTS.has(h))
      TTS.set(
        h,
        api({ a: 'web.yng.tts', token: SES, h }).then(r => (r.ok ? r.src : null)),
      );
    return TTS.get(h);
  };
  const play = s =>
    new Promise(ok => {
      Y.au = new Audio(s);
      Y.au.onended = Y.au.onerror = ok;
      Y.au.play().catch(ok);
    });
  async function sayAll(el) {
    // savol, keyin «A» … variantlar ekrandagi tartibda (ovozi yoʻq variant oʻtkazib yuboriladi)
    Y.au?.pause();
    const run = (Y.run = {}),
      root = el.closest('.lvq,.tlf-qc,.vqi,.o3stg') || el.parentElement;
    const L = [txt(el), ...[...root.querySelectorAll(OS)].map(txt)];
    for (const t of L) {
      if (Y.run !== run) return;
      const s = await src(await hash(t));
      if (s && Y.run === run) await play(s);
    }
  }
  async function say(el) {
    const h = await hash(txt(el));
    if (el.dataset.yng === h) return;
    el.dataset.yng = h;
    const s = await src(h);
    if (!s || el.dataset.yng !== h || el.querySelector('.yng-say')) return;
    const b = document.createElement('button');
    b.className = 'yng-say';
    b.type = 'button';
    b.setAttribute('aria-label', 'Ovozli oʻqish');
    b.setAttribute('data-no-translit', '');
    b.innerHTML =
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>';
    b.onclick = e => {
      e.stopPropagation();
      e.preventDefault();
      sayAll(el);
    };
    el.appendChild(b);
  }

  /* ----- ustoz: talaba oynasida qoʻshimcha vaqt (faqat ochiq sinf — u yerda talaba tg si bor) ----- */
  async function kBtn(m) {
    const kick = m.querySelector('[data-stu="kick"]');
    if (!kick || m.querySelector('.yng-kb')) return;
    const [c, tg] = kick.dataset.v.split('|'),
      b = document.createElement('button');
    b.className = 'stu-b stu-sm stu-wh yng-kb';
    b.type = 'button';
    kick.before(b);
    const draw = k => {
      b.dataset.k = k;
      b.setAttribute('aria-pressed', String(k > 1));
      b.textContent = k > 1 ? 'Qoʻshimcha vaqt: 1,5× ✓' : 'Qoʻshimcha vaqt berish (1,5×)';
    };
    const r = await api({ a: 'web.yng.k', token: SES, c, tg: +tg });
    if (!r.ok) {
      b.remove();
      return;
    }
    draw(r.k);
    b.onclick = () =>
      api({ a: 'web.yng.k', token: SES, c, tg: +tg, k: b.dataset.k > 1 ? 1 : 1.5 }).then(x => {
        if (x.ok) {
          draw(x.k);
          toast(x.k > 1 ? 'Talabaga qoʻshimcha vaqt berildi' : 'Qoʻshimcha vaqt olib tashlandi');
        }
      });
  }

  /* ----- bitta kuzatuvchi: kirill, ovoz va ustoz tugmasi ----- */
  function flush() {
    RAF = 0;
    const L = [...Q];
    Q.clear();
    for (const n of L) {
      if (!n.isConnected) continue;
      if (Y.o.kir) cTree(n);
      if (n.nodeType !== 1) continue;
      if (Y.o.tts && SES) for (const el of [...(n.matches?.(QS) ? [n] : []), ...n.querySelectorAll(QS)]) say(el);
      const m = n.closest?.('.stum') || n.querySelector?.('.stum');
      if (m) kBtn(m);
    }
  }
  const watch = () => {
    if (OBS) return;
    Q.add(document.body);
    OBS = new MutationObserver(R => {
      for (const r of R) {
        if (r.type === 'characterData') Q.add(r.target);
        else for (const n of r.addedNodes) Q.add(n);
      }
      if (!RAF) RAF = requestAnimationFrame(flush);
    });
    OBS.observe(document.body, { childList: true, subtree: true, characterData: true });
    flush();
  };
  function apply() {
    const H = document.documentElement;
    H.classList.toggle('yng-big', !!Y.o.big);
    H.lang = Y.o.kir ? 'uz-Cyrl' : 'uz';
    if (!Y.o.kir) restore();
    else Q.add(document.body);
    watch();
    if (!RAF) RAF = requestAnimationFrame(flush);
  }
  function sync() {
    if (LD || guest || !SES) return;
    LD = 1;
    api({ a: 'web.yng.me', token: SES }).then(r => {
      if (!r.ok) {
        LD = 0;
        return;
      }
      Y.o = r.o;
      Y.k = r.k;
      sset('yng', JSON.stringify(r.o));
      apply();
      if (/^#\/profil/.test(location.hash)) route();
    });
  }
  const c0 = read();
  if (c0) {
    Y.o = c0;
    apply();
  } else watch();
  addEventListener('hashchange', sync);
  setTimeout(sync, 1200);
  document.addEventListener(
    'click',
    e => {
      if (e.target.closest('[data-logout]')) {
        LD = 0;
        Y.k = 1;
        Y.o = { tts: 0, kir: 0, big: 0 };
        sset('yng', null);
        apply();
      }
    },
    true,
  );

  /* ----- Profil «Sozlamalar»: Qulay oʻqish qatorlari ----- */
  const ROW = [
    [
      'tts',
      'Ovozli oʻqish',
      'Savol va variantlar oʻzbek tilida ovoz bilan oʻqiladi (ovozi tayyor savollarda karnay belgisi chiqadi)',
    ],
    ['kir', 'Kirill yozuvi', 'Butun sayt kirill alifbosida koʻrinadi'],
    ['big', 'Yirik shrift', 'Matn va tugmalar kattaroq'],
  ];
  const card =
    () => `${ROW.map(([k, h, p]) => `<button class="yng-row" type="button" data-yng="${k}" aria-pressed="${!!Y.o[k]}"><span><b>${h}</b><small>${p}</small></span><i class="yng-sw"></i></button>`).join('')}
  ${Y.k > 1 ? `<p class="yng-k">Ustozingiz sizga qoʻshimcha vaqt berdi: oʻyinlarda vaqt ${String(Y.k).replace('.', ',')} baravar koʻp.</p>` : ''}`;
  const _pfY = V.profil;
  V.profil = a => {
    const h = _pfY(a);
    if (guest || !SES) return h;
    sync();
    return h.replace('<!--soz-->', card());
  }; // 20.11: Profil «Sozlamalar» guruhida
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-yng]');
    if (!b) return;
    e.preventDefault();
    const k = b.dataset.yng,
      o = { ...Y.o, [k]: Y.o[k] ? 0 : 1 };
    Y.o = o;
    sset('yng', JSON.stringify(o));
    apply();
    b.setAttribute('aria-pressed', String(!!o[k]));
    api({ a: 'web.yng.set', token: SES, o }).then(r => {
      if (!r.ok) toast('Saqlanmadi. Qayta urinib koʻring.');
    });
  });
}
