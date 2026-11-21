/* 20.11 (egasi polli): huquq bo'yicha AI suhbat — o'ng pastda suzuvchi tugma. Mehmon 3 savol, keyin kirish (suhbat saqlanadi, kirgach davom etadi); kirgan — kuniga 10. Server: web.ai.ask (sayt4.mjs) */
(function () {
  const KEY = 'dy_gc',
    GID = 'dy_gid',
    FS = /^#\/(seminar|live|pult|sc|o\/|aplus\/a\/)/;
  const lsG = k => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    lsS = (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {
        /* xotira yopiq */
      }
    };
  let C = [];
  try {
    C = JSON.parse(lsG(KEY) || '[]')
      .filter(x => x && typeof x.t === 'string')
      .slice(-20);
  } catch {
    C = [];
  }
  let gid = lsG(GID);
  if (!gid) {
    gid = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => (x % 36).toString(36)).join('');
    lsS(GID, gid);
  }
  let isOpen = 0,
    busy = 0,
    left = null,
    gate = 0,
    root = null;
  const EX = [
    'Zaruriy mudofaa chegarasi qayerda tugaydi?',
    'Mehnat shartnomasini bekor qilish tartibi qanday?',
    'Jinoyat va maʼmuriy huquqbuzarlik farqi nima?',
  ];
  const ERRS = {
    slow: 'Birozdan keyin yozing — AI oldingi savolni tugatayapti.',
    q: 'Savolni toʻliqroq yozing.',
    refusal: 'Bu savolga javob bera olmayman.',
    limit: 'Bugungi savollar tugadi. Ertaga davom ettiramiz.',
    off: 'AI ustoz tez orada ishga tushadi.',
  }; // off — 21.11 egasi polli: o'chiq holat «band» emas
  const AIERR = 'AI hozir band. Birozdan keyin urinib koʻring.';
  const save = () => lsS(KEY, JSON.stringify(C.slice(-20)));
  const bub = m =>
    `<div class="gai-m ${m.r === 'a' ? 'gai-a' : 'gai-u'}${m.err ? ' gai-e' : ''}">${esc(m.t)}${m.m ? `<small>Manba: ${esc(m.m)}</small>` : ''}${m.x ? `<em class="gai-nx">${esc(m.x)}</em>` : ''}</div>`;
  const hidden = () => FS.test(location.hash) || (!isOpen && /^#?\/?$/.test(location.hash)); // 21.11 (egasi 4-poll): Boshda tepadagi AI qatori bor — yopiq suzuvchi tugma yashiriladi, suhbat ochilsa ko'rinadi
  function body() {
    const intro = C.length
      ? ''
      : `<div class="gai-m gai-a">Salom! Men AI ustozman — huquq fanlaridan bilim olishga va bilimingizni tekshirishga yordam beraman. Savolingizni yozing${guest ? ' — 5 ta savol bepul' : ''}.</div><div class="gai-ex">${EX.map(x => `<button type="button" data-gaiq="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
    return (
      intro +
      C.map(bub).join('') +
      (busy ? '<div class="gai-m gai-a gai-t"><i></i><i></i><i></i></div>' : '') +
      (gate
        ? '<div class="gai-gate"><b>Bepul savollar tugadi</b><p>Davom etish uchun kiring — suhbatingiz saqlanadi.</p><button type="button" class="pill" data-gailogin>Telegram bilan kirish</button></div>'
        : '')
    );
  }
  function draw() {
    if (!root) return;
    const msgs = root.querySelector('.gai-ms');
    if (msgs) {
      msgs.innerHTML = body();
      msgs.scrollTop = msgs.scrollHeight;
    }
    const ft = root.querySelector('.gai-ft');
    if (ft)
      ft.textContent =
        left == null
          ? guest
            ? 'Mehmon: 5 ta bepul savol'
            : 'Kuniga 10 ta savol'
          : (guest ? 'Qolgan bepul savol: ' : 'Bugun qolgan: ') + left;
    const inp = root.querySelector('input'),
      bt = root.querySelector('.gai-go');
    if (inp) inp.disabled = !!(busy || gate);
    if (bt) bt.disabled = !!(busy || gate);
    root.classList.toggle('on', !!isOpen);
    root.querySelector('.gai-fab').setAttribute('aria-expanded', String(!!isOpen));
    root.hidden = hidden();
  }
  function send(q) {
    q = String(q || '').trim();
    if (q.length < 3 || busy || gate) return;
    C.push({ r: 'u', t: q.slice(0, 500) });
    busy = 1;
    save();
    draw();
    const h = C.slice(0, -1)
      .filter(x => !x.err)
      .slice(-8)
      .map(x => ({ r: x.r, t: x.t }));
    api({ a: 'web.ai.ask', q, h, gid, token: !guest && SES ? SES : undefined })
      .then(r => {
        busy = 0;
        if (r.ok) {
          C.push({ r: 'a', t: r.answer, m: r.m || '', x: r.next || '' });
          if (r.left != null) left = r.left;
          if (guest && r.left === 0) gate = 1;
        } else if (r.err === 'limit' && guest) {
          C.pop();
          gate = 1;
          left = 0;
        } else {
          C.push({ r: 'a', t: ERRS[r.err] || AIERR, err: 1 });
        }
        save();
        draw();
      })
      .catch(() => {
        busy = 0;
        C.push({ r: 'a', t: AIERR, err: 1 });
        save();
        draw();
      });
  }
  function mount() {
    if (root || !document.body) return;
    root = document.createElement('div');
    root.className = 'gai';
    root.hidden = true;
    root.innerHTML =
      '<div class="gai-p" role="dialog" aria-label="AI ustoz"><div class="gai-h"><b>AI ustoz</b><button type="button" class="gai-x" data-gaix aria-label="Yopish">✕</button></div><div class="gai-ms" aria-live="polite"></div><form class="gai-f"><input maxlength="500" placeholder="Savolingizni yozing…" aria-label="Savol" autocomplete="off"><button class="gai-go" aria-label="Yuborish">➤</button></form><small class="gai-ft"></small></div><button type="button" class="gai-fab" data-gaifab aria-expanded="false"><span aria-hidden="true">✨</span> AI ustoz</button>';
    document.body.appendChild(root);
    root.addEventListener('click', e => {
      if (e.target.closest('[data-gaifab]')) {
        isOpen = isOpen ? 0 : 1;
        draw();
        if (isOpen) setTimeout(() => root.querySelector('input')?.focus(), 60);
        return;
      }
      if (e.target.closest('[data-gaix]')) {
        isOpen = 0;
        draw();
        return;
      }
      const q = e.target.closest('[data-gaiq]');
      if (q) {
        send(q.dataset.gaiq);
        return;
      }
      if (e.target.closest('[data-gailogin]')) {
        isOpen = 0;
        draw();
        typeof login === 'function' ? login(true) : fLogin();
      }
    });
    root.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const i = root.querySelector('input');
      const v = i.value;
      i.value = '';
      send(v);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isOpen) {
        isOpen = 0;
        draw();
      }
    });
    addEventListener('hashchange', draw);
    draw();
  }
  window.dyAI = {
    ask(q) {
      mount();
      isOpen = 1;
      draw();
      send(q);
    },
    open() {
      mount();
      isOpen = 1;
      draw();
      setTimeout(() => root.querySelector('input')?.focus(), 60);
    },
  }; // 21.11: mehmon Boshidagi «Doyse AI» savol qatori shu orqali suhbatni ochadi
  const hsub = e => {
    const f = e.target.closest && e.target.closest('.hsrch');
    if (!f) return;
    e.preventDefault();
    const i = f.querySelector('input'),
      v = i.value.trim();
    if (v.length < 3) {
      i.focus();
      return;
    }
    i.value = '';
    window.dyAI.ask('(' + f.querySelector('select').value + ') ' + v);
  };
  document.addEventListener('submit', hsub);
  // 21.11 (egasi namunasi): qidiruvdagi mikrofon — brauzer ovozni matnga aylantiradi (uz-UZ); qo'llamasa tugma yashiriladi
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const hmic = e => {
    const m = e.target.closest && e.target.closest('[data-hmic]');
    if (!m) return;
    if (!SR) {
      m.hidden = true;
      return;
    }
    const r = new SR();
    r.lang = 'uz-UZ';
    r.interimResults = false;
    m.classList.add('on');
    r.onresult = ev => {
      const i = m.closest('form').querySelector('input');
      i.value = ev.results[0][0].transcript;
      i.focus();
    };
    r.onend = r.onerror = () => m.classList.remove('on');
    try {
      r.start();
    } catch {
      m.classList.remove('on');
    }
  };
  document.addEventListener('click', hmic);
  // 21.11: mehmon Boshi shadow DOM ichida — submit u yerdan document ga chiqmaydi, click esa host ga qayta yo'naltiriladi; wow17.js shadow ildizini shu bilan ulaydi
  window.dyAI.bind = R => {
    R.addEventListener('submit', hsub);
    R.addEventListener('click', hmic);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
