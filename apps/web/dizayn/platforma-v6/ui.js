/* doyse.uz — tugmalar ishonchliligi (QARORLAR-SAYT-v2 152–163).
   Sabab: ilova ichidagi brauzer (Claude Browser paneli, ba'zi Telegram webview'lar) confirm()/prompt() oynasini ko'rsatmaydi — darhol false/null;
   t.me havolalari o'sha oynada ochilmaydi. Shuning uchun: sayt ichidagi tasdiq/matn oynasi (uiAsk/uiText), tashqi havola oynasi,
   bosilganda yuklanish belgisi, tushunarli xato matni, lokal rol almashtirgich, lokal tugmalar audit (?audit=1). */
function uiBox(html) {
  var o = $('uiask');
  if (!o) {
    o = el('div', 'ov uiov');
    o.id = 'uiask';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    document.body.appendChild(o);
  }
  o.innerHTML = '<div class="sheet uisheet lg-s">' + html + '</div>';
  o.classList.add('on');
  return o;
}
function uiClose() {
  var o = $('uiask');
  if (o) o.classList.remove('on');
}
// tasdiq: Promise<boolean>
function uiAsk(text, opt) {
  opt = opt || {};
  return new Promise(function (res) {
    var o = uiBox(
      '<p class="uiq">' +
        esc(text) +
        '</p><div class="acts2"><button class="pill' +
        (opt.danger ? ' uidanger' : '') +
        '" data-uiok>' +
        esc(opt.ok || 'Ha') +
        '</button><button class="ghost" data-uino>' +
        esc(opt.no || 'Bekor') +
        '</button></div>',
    );
    o.onclick = function (e) {
      var y = e.target.closest('[data-uiok]'),
        n = e.target.closest('[data-uino]') || e.target === o;
      if (!y && !n) return;
      e.stopPropagation();
      uiClose();
      res(!!y);
    };
    setTimeout(function () {
      var b = o.querySelector('[data-uiok]');
      b && b.focus();
    }, 30);
  });
}
// matn: Promise<string|null>
function uiText(title, ph, opt) {
  opt = opt || {};
  return new Promise(function (res) {
    var o = uiBox(
      '<h3 style="margin-bottom:8px">' +
        esc(title) +
        '</h3><textarea id="uitx" rows="3" style="width:100%" placeholder="' +
        esc(ph || '') +
        '"></textarea><div class="acts2" style="margin-top:10px"><button class="pill" data-uiok>' +
        esc(opt.ok || 'Yuborish') +
        '</button><button class="ghost" data-uino>Bekor</button></div>',
    );
    o.onclick = function (e) {
      var y = e.target.closest('[data-uiok]'),
        n = e.target.closest('[data-uino]') || e.target === o;
      if (!y && !n) return;
      e.stopPropagation();
      var v = $('uitx').value.trim();
      if (y && !v) {
        $('uitx').focus();
        return;
      }
      uiClose();
      res(y ? v : null);
    };
    setTimeout(function () {
      $('uitx').focus();
    }, 30);
  });
}
document.addEventListener('keydown', function (e) {
  if (e.key == 'Escape' && $('uiask') && $('uiask').classList.contains('on')) {
    var n = $('uiask').querySelector('[data-uino]');
    n && n.click();
  }
});
/* tashqi havolalar (159): yangi oyna; brauzer to'ssa — nusxa + QR */
document.addEventListener(
  'click',
  function (e) {
    var a = e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (!/^(https?:\/\/(t\.me|telegram\.me)\/|tg:)/.test(h)) return;
    e.preventDefault();
    e.stopPropagation();
    tgOpen(h);
  },
  true,
);
/* 20.11 (egasi polli): Telegram ochish — telefonda ilova to'g'ridan-to'g'ri (tg://), ochilmasa t.me; kompyuterda yangi oyna, bo'lmasa Telegram Desktop, bo'lmasa QR */
function tgOpen(h) {
  document.dispatchEvent(new CustomEvent('tgopen', { detail: h }));
  var m = h.match(/^https?:\/\/(?:t|telegram)\.me\/([A-Za-z0-9_]+)(?:\?(.*))?$/),
    mob = /Mobi|Android|iPhone|iPad/.test(navigator.userAgent),
    tg = m ? 'tg://resolve?domain=' + m[1] + (m[2] ? '&' + m[2] : '') : h;
  if (mob) {
    location.href = tg;
    if (m)
      setTimeout(function () {
        if (!document.hidden) location.href = h;
      }, 1600);
    return;
  }
  var w = null;
  try {
    w = window.open(h, '_blank', 'noopener');
  } catch (x) {}
  if (w) return;
  if (m) {
    var op = 0,
      mk = function () {
        op = 1;
      };
    addEventListener('blur', mk, { once: true });
    document.addEventListener('visibilitychange', mk, { once: true });
    location.href = tg;
    setTimeout(function () {
      removeEventListener('blur', mk);
      document.removeEventListener('visibilitychange', mk);
      if (!op) uiTg(h);
    }, 1800);
    return;
  }
  uiTg(h);
}
function uiTg(h) {
  uiBox(
    '<h3 style="margin-bottom:6px">Telegram’da oching</h3><ol class="lgn-st lgn-qs"><li class="on"><b>1</b><span>Telefon kamerasini QR ga tuting</span></li><li><b>2</b><span>Telegram ochiladi — «Start»</span></li><li><b>3</b><span>«Tasdiqlash» ni bosing</span></li></ol><div class="qrb" id="uiqr" style="margin:12px auto"></div><div class="acts2" style="margin-top:10px"><button class="pill" data-uicopy="' +
      esc(h) +
      '">Havolani nusxalash</button><button class="ghost" data-uino>Yopish</button></div><input readonly value="' +
      esc(h) +
      '" aria-label="Havola" style="position:absolute;left:-9999px">',
  ).onclick = function (ev) {
    if (ev.target.closest('[data-uino]') || ev.target === $('uiask')) uiClose();
    var c = ev.target.closest('[data-uicopy]');
    if (c) {
      try {
        navigator.clipboard.writeText(c.dataset.uicopy).then(
          function () {
            toast('Nusxa olindi ✓');
          },
          function () {
            $('uiask').querySelector('input').select();
          },
        );
      } catch (x) {
        $('uiask').querySelector('input').select();
      }
    }
  };
  qrIn('uiqr', h);
}
/* bosilganda darhol belgi + so'rov davomida yuklanish (157) */
var UIN = 0;
(function () {
  var of = window.fetch;
  window.fetch = function () {
    UIN++;
    document.documentElement.classList.add('uibusy');
    return of.apply(this, arguments).finally(function () {
      if (--UIN <= 0) {
        UIN = 0;
        document.documentElement.classList.remove('uibusy');
      }
    });
  };
})();
document.addEventListener(
  'pointerdown',
  function (e) {
    var b = e.target.closest('button,.pill,.ghost,[data-go]');
    if (!b) return;
    b.classList.add('uitap');
    setTimeout(function () {
      b.classList.remove('uitap');
    }, 350);
  },
  true,
);
/* tushunarli xato matni (158): «Xato: role» → o'zbekcha */
var UIERR = {
  auth: 'Kirish muddati tugagan — qayta kiring.',
  role: 'Bu amal uchun ruxsatingiz yo‘q.',
  noteacher: 'Bu bo‘lim ustozlar uchun.',
  noadmin: 'Bu bo‘lim faqat admin uchun.',
  own: 'Bu sizniki emas.',
  gr: 'Guruh tanlanmagan.',
  slow: 'Juda tez — bir oz kutib qayta urining.',
  limit: 'Limit tugadi.',
  bad: 'Ma’lumot noto‘g‘ri.',
  id: 'Topilmadi.',
  none: 'Topilmadi.',
  nf: 'Topilmadi.',
  pk: 'Talaba bu guruhda topilmadi.',
  team: 'Bunday jamoa yo‘q.',
  text: 'Matn yozing.',
  off: 'Hozircha yoqilmagan.',
  srv: 'Serverda xato — birozdan keyin urinib ko‘ring.',
  items: 'Elementlar yetarli emas.',
  title: 'Nom yozing.',
  days: 'Kunlar soni noto‘g‘ri.',
  often: 'Yaqinda yuborilgan — keyinroq.',
  notest: 'Avval o‘zingizga sinov yuboring.',
  until: 'Muddat noto‘g‘ri.',
  undefined: 'Tarmoq xatosi — internetni tekshiring.',
  noauth: 'Kirish muddati tugagan — qayta kiring.',
  slow2: 'Juda tez — bir oz kutib qayta urining.',
  method: 'Bu to‘lov usuli hozircha yoqilmagan.',
  noust: 'Ustoz akkauntingiz bloklangan — admin bilan bog‘laning.',
  full: 'Joy qolmadi.',
  dup: 'Bu allaqachon bajarilgan.',
  closed: 'Bu yopilgan.',
  expired: 'Muddati o‘tgan.',
  lim: 'Bepul tarif chegarasiga yetdingiz.',
  tgonly: 'Bu amal Telegram hisobi bilan ishlaydi.',
  quiet: 'Tunda (22:00–08:00) eslatma yuborilmaydi — ertalab qayta urinib ko‘ring.',
};
// 16.11 audit: texnik kod foydalanuvchiga chiqmaydi — noma'lum kodga ham tushunarli matn va nima qilish kerakligi
function uiErr(code) {
  return UIERR[code] || 'Bajarilmadi. Sahifani yangilab, qayta urinib ko‘ring.';
}
var _uiToast = toast;
toast = function (m) {
  m = String(m == null ? '' : m).replace(
    /^(?:Xato|Saqlanmadi|Yuborilmadi)[:\s(]+([a-z_.0-9]+|undefined)\)?\.?$/,
    function (_, c) {
      return uiErr(c);
    },
  );
  return _uiToast(m);
};
/* «tez kunda» o'yin turi chiplari (161): Hamjamiyat o'yinlari sahifasiga yoki yaratishga; mos turi yo'q chip olib tashlanadi */

V.hj = function (a) {
  var t = a[1] || '',
    L = ((HAM && HAM.list) || []).filter(function (x) {
      return x.type == t;
    });
  hamLoad();
  return (
    '<div class="hd"><div><h2>' +
    esc(tl(t)) +
    '</h2><span class="sub2">Hamjamiyat o‘yinlari · ' +
    L.length +
    ' ta</span></div><button class="pill" data-hjnew="' +
    esc(t) +
    '">+ Shu turda yaratish</button></div>' +
    (L.length
      ? '<div class="row">' + L.map(ugk).join('') + '</div>'
      : '<div class="cd gl"><p class="sub2">Bu turda hali o‘yin yo‘q. Birinchisini siz yarating — tayyor bo‘lgach shu yerda chiqadi.</p></div>')
  );
};
document.addEventListener(
  'click',
  function (e) {
    var t = e.target.closest('[data-hjnew]');
    if (!t) return;
    e.stopPropagation();
    var ty = t.dataset.hjnew;
    location.hash = '#/yarat';
    setTimeout(function () {
      var b = document.querySelector('[data-wnew="' + ty + '"]');
      if (b) b.click();
    }, 400);
  },
  true,
);
/* lokal sinov: rol almashtirgich (160) — faqat localhost, prodda yo'q */
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  api({ a: 'dev.roles' }).then(function (x) {
    if (!x || !x.roles) return;
    var rb = el('div', 'uirole');
    rb.innerHTML =
      '<b data-uitog>Rol ▾</b>' +
      x.roles
        .map(function (r) {
          return (
            '<button data-uirole="' +
            esc(r[1]) +
            '" aria-pressed="' +
            ((sget('dy_web') || '') == r[1]) +
            '">' +
            esc(r[0]) +
            '</button>'
          );
        })
        .join('');
    document.body.appendChild(rb);
    rb.onclick = function (e) {
      if (e.target.closest('[data-uitog]')) {
        rb.classList.toggle('open');
        return;
      }
      var b = e.target.closest('[data-uirole]');
      if (!b) return;
      sset('dy_web', b.dataset.uirole || null);
      try {
        localStorage.removeItem('dy_adm');
      } catch (z) {}
      location.reload();
    };
  });
  /* lokal tugmalar audit (162): ?audit=1 — har ko'rinadigan tugmani bosib, hech narsa o'zgartirmaganlarini ro'yxatlaydi */
  if (/[?&]audit=1/.test(location.search))
    setTimeout(function () {
      uiAudit();
    }, 3500);
}
function uiAudit() {
  var R = [
      '#/',
      '#/kashf',
      '#/fanlar',
      '#/aplus',
      '#/seminar',
      '#/reyting',
      '#/profil',
      '#/yarat',
      '#/creator',
      '#/sinf',
      '#/admin',
    ],
    w = function (ms) {
      return new Promise(function (r) {
        setTimeout(r, ms);
      });
    },
    sel = '#vw button:not([disabled]):not([data-logout]), #vw [data-go], #vw [role=tab], #vw a[href^="#"]';
  var ss = function (k, v) {
    try {
      if (v === undefined) return JSON.parse(sessionStorage.getItem(k));
      sessionStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      return null;
    }
  };
  var st = ss('aud') || { ri: 0, i: 0, out: [] };
  if (st.pend) {
    st.out.push(st.pend + ' (sahifani qayta yukladi)');
    st.pend = null;
    st.i++;
  }
  var cnt = 0,
    of = window.fetch;
  window.fetch = function () {
    cnt++;
    return of.apply(this, arguments);
  };
  (async function () {
    for (; st.ri < R.length; st.ri++, st.i = 0) {
      var r = R[st.ri];
      location.hash = r;
      await w(1200);
      var n = document.querySelectorAll(sel).length;
      for (; st.i < n; st.i++) {
        location.hash = '#/__';
        await w(80);
        location.hash = r;
        await w(900);
        var e = [].filter.call(document.querySelectorAll(sel), function (x) {
          return x.offsetParent !== null;
        })[st.i];
        if (!e) continue;
        var lab =
          r + ' · ' + (e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30);
        st.pend = lab;
        ss('aud', st);
        var snap = function () {
          return (
            location.hash +
            $('vw').innerHTML +
            cnt +
            ($('mdl') && $('mdl').className) +
            ($('uiask') && $('uiask').className) +
            ($('pl') && $('pl').className) +
            ($('toast') && $('toast').textContent) +
            e.className +
            e.getAttribute('aria-pressed')
          );
        };
        var s0 = snap();
        e.click();
        await w(600);
        var s1 = snap();
        st.pend = null;
        if (s0 === s1 && e.getAttribute('aria-pressed') !== 'true' && e.getAttribute('aria-selected') !== 'true')
          st.out.push(lab);
        ss('aud', st);
        closeAll();
        uiClose();
        if ($('pl') && $('pl').classList.contains('on')) $('plx').click();
      }
    }
    window.__audit = st.out;
    sessionStorage.removeItem('aud');
    uiBox(
      '<h3>Tugmalar audit</h3><p class="sub2">' +
        (st.out.length ? st.out.length + ' ta ta’sirsiz tugma:' : 'Hamma tugma ishlaydi ✓') +
        '</p><ol style="font-size:13px;max-height:50vh;overflow:auto">' +
        st.out
          .map(function (x) {
            return '<li>' + esc(x) + '</li>';
          })
          .join('') +
        '</ol><button class="ghost" data-uino>Yopish</button>',
    ).onclick = function (e) {
      if (e.target.closest('[data-uino]')) uiClose();
    };
  })();
}
