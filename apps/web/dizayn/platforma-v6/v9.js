/* ---------- v9 (QARORLAR-SAYT-v2 262–281): qora asos + qizil/sariq nur, chuqur shisha, telefonda ☰ menyu (tab-bar yo'q),
   admin menyuda faqat egasiga, kursor nuri, raqamlar sanab chiqadi, skrollda paydo bo'lish. ---------- */
/* ☰ menyu (264) */
var _sh9 = shell;
shell = () => {
  _sh9();
  var tb = document.querySelector('header.tb');
  if (!tb || tb.querySelector('.mnu9')) return;
  tb.insertAdjacentHTML('beforeend', '<button class="mnu9" data-mnu aria-label="Menyu"><i></i><i></i></button>');
  document.body.insertAdjacentHTML('beforeend', '<div class="mm9" id="mm9"></div>');
};
function mmFill() {
  var m = $('mm9');
  if (!m) return;
  var on = document.querySelector('.nav8 a.on'),
    k = on ? on.dataset.nav : 'home';
  m.innerHTML =
    '<nav>' +
    NAV8.map(
      (n, i) =>
        '<a href="' + n[1] + '" style="--d:' + i * 45 + 'ms"' + (n[0] == k ? ' class="on"' : '') + '>' + n[2] + '</a>',
    ).join('') +
    '</nav>' +
    '<div class="mm9f">' +
    (guest
      ? '<button class="pill" data-login>Kirish</button>'
      : '<a class="pill" href="#/profil">' + esc((ME.name || 'Profil').split(' ')[0]) + '</a>') +
    '</div>';
}
document.addEventListener(
  'click',
  e => {
    var b = e.target.closest('[data-mnu]'),
      h = document.documentElement;
    if (b) {
      e.stopPropagation();
      mmFill();
      h.classList.toggle('mm-on');
      return;
    }
    if (h.classList.contains('mm-on') && e.target.closest('#mm9 a,#mm9 button')) h.classList.remove('mm-on');
  },
  true,
);
addEventListener('hashchange', () => {
  document.documentElement.classList.remove('mm-on');
});
var _rt10 = route;
route = function () {
  _rt10.apply(this, arguments);
  setTimeout(fx9, 30);
};
/* kursor nuri (276) */
document.addEventListener(
  'pointermove',
  e => {
    var c = e.target.closest && e.target.closest('.glass8,.cd,.drow,.pl8 a,.pd8');
    if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty('--mx', e.clientX - r.left + 'px');
    c.style.setProperty('--my', e.clientY - r.top + 'px');
  },
  { passive: true },
);
/* skrollda paydo bo'lish (273) + raqamlar sanab chiqishi (277) */
var IO9 =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        es => {
          es.forEach(x => {
            if (!x.isIntersecting) return;
            x.target.classList.add('in9');
            IO9.unobserve(x.target);
            if (x.target.dataset.cnt != null) count9(x.target);
          });
        },
        { rootMargin: '0px 0px -6% 0px' },
      )
    : null;
function count9(el) {
  var to = +el.dataset.cnt,
    t0 = performance.now(),
    d = 900;
  (function f(t) {
    var p = Math.max(0, Math.min(1, (t - t0) / d)); // birinchi kadr vaqti t0 dan oldin bo'lishi mumkin
    el.firstChild.nodeValue = Math.round(to * (1 - (1 - p) ** 3))
      .toLocaleString('ru')
      .replace(/,/g, ' ');
    if (p < 1) requestAnimationFrame(f);
  })(t0);
}
function fx9() {
  if (!IO9) return;
  [].forEach.call(document.querySelectorAll('#vw .cd,#vw .drow,#vw .pl8 a,#vw .dh8,#vw .pd8,#vw .lh8'), n => {
    if (!n.classList.contains('rv9')) {
      n.classList.add('rv9');
      if (n.getBoundingClientRect().top < innerHeight) n.classList.add('in9');
      else IO9.observe(n);
    }
  });
  [].forEach.call(document.querySelectorAll('#vw .kp .cd>b'), b => {
    var tn = [].filter.call(b.childNodes, c => c.nodeType === 3 && /\d/.test(c.nodeValue)).pop();
    if (!tn || b.dataset.cnt != null) return;
    var v = parseInt(tn.nodeValue.replace(/\D/g, ''), 10);
    if (!v) return;
    var s = document.createElement('span');
    s.textContent = '0';
    tn.parentNode.replaceChild(s, tn);
    s.dataset.cnt = v;
    IO9.observe(s);
  });
}
