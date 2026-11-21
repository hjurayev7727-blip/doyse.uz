/* DOYSE platforma v6 (08.11.2026): v5 ustiga qatlam. Egasi: «bosh sahifa to'lib qolgan, menyu chalkash, tugmalar ishlasin, ko'proq havo, kam rang, bir xil kartalar, katta matn».
   Menyu o'qish yo'li bo'yicha: O'rganish (darslar) → Mashq (o'yinlar) → Imtihon (A+) → Jonli (seminar). Namunadagi barcha tugmalar endi oyna/oqim ochadi. */
NAV = [
  ['home', '#/', 'Bosh', 'home', '', ''],
  ['darslar', '#/fanlar', 'O‘rganish', 'fan', '', ''],
  ['kashf', '#/kashf', 'Mashq', 'kashf', '', ''],
  ['aplus', '#/aplus', 'Imtihon · A+', 'top', '', ''],
  ['seminar', '#/seminar', 'Jonli', 'live', '', ''],
  ['reyting', '#/reyting', 'Reyting', 'top', '', ''],
  ['profil', '#/profil', 'Profil', 'user', '', ''],
];
NAVU = [['sinf', '#/sinf', 'Sinflar', 'sinf', '', '']];
/* ---------- bosh sahifa: hero + bugungi yo'l + 2 qator ---------- */
/* ---------- bosh sahifadan ko'chganlar: to'plamlar → Mashq, TOP va lenta → Reyting, davom ettirish/eshik → Profil ---------- */

/* 16.11 audit: Reytingdagi soxta «Jonli lenta» olib tashlandi */
var MINE = [];

/* ---------- oyna (modal) ---------- */
var MDLF = null;
function mdl(html) {
  var o = $('mdl');
  if (!o) {
    o = el('div', 'ov');
    o.id = 'mdl';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    document.body.appendChild(o);
    o.onclick = function (e) {
      if (e.target === o || e.target.closest('[data-x]')) {
        o.classList.remove('on');
        MDLF && MDLF.focus && MDLF.focus();
      }
    };
    o.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = o.querySelectorAll('button,a[href],input,select,textarea');
      if (!f.length) return;
      var a = f[0],
        z = f[f.length - 1]; // fokus oyna ichida aylanadi
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    });
  }
  MDLF = document.activeElement;
  o.innerHTML =
    '<div class="md lg-s"><button class="x" type="button" data-x aria-label="Yopish">×</button>' + html + '</div>';
  void o.offsetWidth;
  o.dataset.h = location.hash;
  o.classList.add('on');
  setTimeout(function () {
    var f = o.querySelector('input,select') || o.querySelector('.md button:not(.x)') || o.querySelector('.x');
    if (f) f.focus();
  }, 30);
} // rAF fon/webview'da to'xtaydi — oyna ochilmay qolardi (163)
addEventListener('hashchange', function () {
  var o = $('mdl');
  if (o && o.classList.contains('on') && o.dataset.h !== location.hash) o.classList.remove('on');
}); // 14.11: boshqa sahifaga o'tilsa oyna yopiladi
function mdlOk(t, p, btn) {
  mdl(
    '<div style="text-align:center"><div class="okb">✓</div><h3>' +
      t +
      '</h3><p class="sub2">' +
      p +
      '</p><div class="acts2" style="justify-content:center;margin-top:18px">' +
      (btn || '<button class="pill" data-x>Yaxshi</button>') +
      '</div></div>',
  );
}
function closeAll() {
  var o = $('mdl');
  if (o && o.classList.contains('on')) {
    o.classList.remove('on');
    MDLF && MDLF.focus && MDLF.focus();
  }
  login(false);
}
/* ---------- oqimlar ---------- */
var JOINED = {};
function fJoin(name) {
  mdl(
    '<h3>Guruhga qo‘shilish</h3><p class="sub2">' +
      esc(name) +
      ' guruhi. Ustoz tasdiqlagach jadval, topshiriqlar va guruh chati ochiladi. To‘lov avvalgidek.</p><form class="fm" data-f="join" data-n="' +
      esc(name) +
      '"><label>Ism familiya<input required value="' +
      (guest ? '' : esc(ME.name)) +
      '"></label><label>Telefon (ixtiyoriy)<input inputmode="tel" placeholder="+998 90 123 45 67"></label><div class="acts2"><button type="button" class="ghost" data-x>Bekor</button><button class="pill">So‘rov yuborish</button></div></form>',
  );
}
function fClass() {
  mdl(
    '<h3>Yangi sinf</h3><p class="sub2">Talabalar kod yoki havola bilan qo‘shiladi.</p><form class="fm" data-f="cls"><label>Sinf nomi<input required placeholder="Masalan: 303-guruh"></label><label>Fan<select>' +
      OPENF.map(function (f) {
        return '<option>' + FANS[f][0] + '</option>';
      }).join('') +
      '</select></label><div class="acts2"><button type="button" class="ghost" data-x>Bekor</button><button class="pill">Yaratish</button></div></form>',
  );
}
function fTask() {
  var L = TP.slice(0, 15);
  mdl(
    '<h3>Topshiriq berish</h3><p class="sub2">Talabalarga bot orqali xabar boradi, natija jurnalga tushadi.</p><form class="fm" data-f="task"><label>Sinf<select>' +
      CLS.map(function (c) {
        return '<option>' + esc(c[0]) + '</option>';
      }).join('') +
      '</select></label><label>Mavzu va o‘yin<select>' +
      L.map(function (t) {
        return '<option>' + esc(t.title) + ' · Viktorina</option>';
      }).join('') +
      '</select></label><label>Muddat<input type="date" required value="2026-11-15"></label><div class="acts2"><button type="button" class="ghost" data-x>Bekor</button><button class="pill">Topshiriq berish</button></div></form>',
  );
}
function fChapter() {
  var it = ((SNAP.games['jh-m03-quiz'] || {}).items || []).slice(0, 4);
  mdl(
    '<h3>Bob o‘qish</h3><p class="sub2">Darslikdan qisqa o‘qish, keyin 20 savollik test.</p><ul class="kons" style="margin:12px 0">' +
      it
        .map(function (x) {
          return '<li>' + esc(x.e) + '</li>';
        })
        .join('') +
      '</ul><div class="acts2"><button type="button" class="ghost" data-x>Yopish</button><button class="pill" data-btest>20 savollik test</button></div>',
  );
}
function fNotif() {
  var n = $('ntf');
  if (!n) {
    n = el('div', 'ntf');
    n.id = 'ntf';
    n.innerHTML = [
      ['🎓', 'Yangi dars', 'Jinoyat tarkibi: obyekt — video qo‘shildi'],
      ['📝', 'Topshiriq', '301-guruh: muddat 15-noyabr 23:59'],
      ['🏆', 'Liga', 'Kumush ligasida 7-o‘rindasiz, 3 pog‘ona yuqorida Oltin zonasi'],
      ['A+', 'A+ Sertifikat', 'Ertaga 8-variant ochiladi'],
    ]
      .map(function (x) {
        return '<a href="#/"><i>' + x[0] + '</i><span><b>' + x[1] + '</b>' + x[2] + '</span></a>';
      })
      .join('');
    document.body.appendChild(n);
  }
  n.classList.toggle('on');
}
function fLoginTg() {
  mdl(
    '<h3>Telegram orqali kirish</h3><p class="sub2">Telegram ilovasida @doyse_uz_bot ochildi. U yerda «✅ Kirishni tasdiqlash» tugmasini bosing.</p><div class="acts2" style="margin-top:18px"><button type="button" class="ghost" data-x>Bekor</button><button class="pill" data-lgok>Tasdiqladim</button></div>',
  );
}
function fLoginSms(ph) {
  mdl(
    '<h3>SMS kod</h3><p class="sub2">' +
      esc(ph || '+998 …') +
      ' raqamiga 4 xonali kod yuborildi.</p><form class="fm" data-f="sms"><label>Kod<input required inputmode="numeric" maxlength="4" placeholder="• • • •"></label><div class="acts2"><button type="button" class="ghost" data-x>Bekor</button><button class="pill">Kirish</button></div></form>',
  );
}
function loginDone() {
  closeAll();
  if (guest) {
    guest = false;
    rerender();
  }
  toast('Xush kelibsiz! Mini App dagi natijalaringiz shu yerda.');
}
function fSave() {
  var P = [];
  Object.keys(SNAP.games).forEach(function (id) {
    var g = SNAP.games[id];
    if (g && g.items)
      g.items.forEach(function (x) {
        if (
          wz.items.indexOf(x.q) >= 0 &&
          !P.some(function (y) {
            return y.q == x.q;
          })
        )
          P.push(x);
      });
  });
  if (!P.length) {
    toast('Avval kamida 1 ta savol qo‘shing');
    wz.s = 2;
    route();
    return;
  }
  var id = 'u-' + wz.fan + '-' + (MINE.length + 1),
    tt = ($('wtt') || {}).value || wz.title;
  SNAP.games[id] = { ok: 1, id: id, fan: wz.fan, t: 'u' + MINE.length, type: 'quiz', title: tt, items: P };
  var g = { id: id, fan: wz.fan, t: 'u' + MINE.length, type: 'quiz', title: tt, n: P.length };
  D.push(g);
  BY[id] = g;
  MINE.push(id);
  var url = 'https://doyse.uz/#/o/' + id;
  mdlOk(
    'O‘yin saqlandi',
    '«' +
      esc(tt) +
      '» · ' +
      P.length +
      ' savol. Havola va QR bilan ulashing yoki sinfga topshiriq qiling.<div style="width:160px;height:160px;margin:16px auto 0;background:#fff;border-radius:14px;padding:8px" id="sqr"></div>',
    '<button class="ghost" data-copy="' +
      url +
      '">Havolani nusxalash</button><button class="pill" data-play="' +
      id +
      '">O‘ynab ko‘rish</button>',
  );
  setTimeout(function () {
    if ($('sqr') && window.QRCode)
      new QRCode($('sqr'), { text: url, width: 144, height: 144, correctLevel: QRCode.CorrectLevel.M });
  }, 60);
  wz.s = 1;
  wz.items = [];
}
function fInfo(t, p, href) {
  mdl(
    '<h3>' +
      t +
      '</h3><p class="sub2">' +
      p +
      '</p><div class="acts2" style="margin-top:18px"><button type="button" class="ghost" data-x>Yopish</button>' +
      (href ? '<a class="pill" href="' + href + '">Ochish</a>' : '') +
      '</div>',
  );
}
/* «namuna» tugmalari endi ishlaydi: matnga qarab tegishli oqim */
document.addEventListener(
  'click',
  function (e) {
    var t = e.target.closest('[data-soon],[data-lgok],[data-btest]');
    if (!t) return;
    if (t.hasAttribute('data-lgok')) {
      e.stopPropagation();
      loginDone();
      return;
    }
    if (t.hasAttribute('data-btest')) {
      e.stopPropagation();
      closeAll();
      playRandom('Darslik bobi testi: 20 savol');
      return;
    }
    var s = t.dataset.soon || '';
    if (/tez kunda/.test(s)) return;
    e.stopPropagation();
    if (/Guruhga qo/.test(s)) {
      var c = t.closest('.gp');
      fJoin(c ? c.querySelector('b').textContent : 'Guruh');
      JOINED.btn = t;
      return;
    }
    if (/^Yangi sinf/.test(s)) return fClass();
    if (/^Topshiriq/.test(s)) return fTask();
    if (/^Jonli xona/.test(s)) {
      smode = 'xona';
      location.hash = '#/seminar';
      route();
      return;
    }
    if (/saqlanadi/.test(s)) return fSave();
    if (/^Bildirishnoma/.test(s)) return fNotif();
    if (/^Darslik bobi/.test(s)) return fChapter();
    if (/bot orqali/.test(s)) {
      login(false);
      return fLoginTg();
    }
    if (/SMS/.test(s)) {
      var ph = t.closest('.opt') && t.closest('.opt').querySelector('input');
      login(false);
      return fLoginSms(ph && ph.value ? '+998 ' + ph.value : '');
    }
    if (/Ma.ruza/.test(s))
      return fInfo(
        'Ma’ruza rejimi',
        'Bitta xonada bir nechta guruh bir vaqtda bellashadi, har guruh o‘z jurnaliga yoziladi. Ustoz panelidan yoqiladi.',
        '/panel',
      );
    if (/Masofaviy/.test(s))
      return fInfo(
        'Masofaviy guruh',
        'Talaba qisqa havola orqali faqat ismi bilan kiradi, ro‘yxatdan o‘tish shart emas.',
        '/panel',
      );
    toast(s);
  },
  true,
);
document.addEventListener(
  'submit',
  function (e) {
    var f = e.target.closest('form[data-f]');
    if (!f) return;
    e.preventDefault();
    var k = f.dataset.f,
      inp = f.querySelectorAll('input,select');
    if (k == 'join') {
      if (JOINED.btn) {
        JOINED.btn.textContent = 'So‘rov yuborildi';
        JOINED.btn.disabled = true;
      }
      mdlOk('So‘rov yuborildi', 'Ustoz tasdiqlagach Telegramda xabar keladi va guruh Darslar bo‘limida ochiladi.');
    }
    if (k == 'cls') {
      var nm = inp[0].value.trim(),
        code = Math.random().toString(36).slice(2, 6).toUpperCase();
      CLS.push([nm, inp[1].value, 0, code]);
      mdlOk(
        'Sinf yaratildi',
        '«' +
          esc(nm) +
          '» · kod <b style="color:var(--gold);letter-spacing:.15em">' +
          code +
          '</b>. Talabalarga kod yoki havolani yuboring.',
      );
      if (/sinf/.test(location.hash)) route();
    }
    if (k == 'task')
      mdlOk(
        'Topshiriq berildi',
        esc(inp[0].value) +
          ' talabalariga bot orqali xabar yuborildi. Muddat: ' +
          esc(inp[2].value) +
          '. Natija jurnalga tushadi.',
      );
    if (k == 'sms') loginDone();
  },
  true,
);
document.addEventListener('keydown', function (e) {
  if (e.key == 'Escape') closeAll();
});
/* bildirishnoma paneli boshqa joy bosilsa yopilsin */
document.addEventListener('click', function (e) {
  var n = $('ntf');
  if (n && n.classList.contains('on') && !e.target.closest('.ntf,[data-soon^="Bildirishnoma"]'))
    n.classList.remove('on');
});
rerender();
