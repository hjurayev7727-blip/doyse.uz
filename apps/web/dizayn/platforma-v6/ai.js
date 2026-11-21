/* ai.js (18.11, optimizatsiya — admin saytdan chiqarildi, 7-qaror): admin.js dan foydalanuvchi qismlari ko'chirildi —
   ustoz muharriridagi «AI bilan yaratish» oynasi (web.ug.ai) va o'yindagi «Xato bor» tugmasi (ug.report). Admin ishlari — admin.doyse.uz (apps/admin). */
V.admin = () => {
  location.replace('https://admin.doyse.uz/');
  return '';
}; // eski #/admin havolalari (menyu, xatcho'p) — yangi panelga
/* ---------- AI oynasi (muharrirda) ---------- */
var AISRC = 'text';
function aiModal() {
  var w = WZ;
  mdl(
    '<h3>✨ AI bilan yaratish · ' +
      esc(tl(w.type)) +
      '</h3><p class="sub2">Claude AI savollarni tuzadi; Jinoyat kodeksi moddalari lex.uz matni bilan qayta tekshiriladi. Natijani albatta ko‘rib chiqing.</p>' +
      '<div class="stabs" style="margin-top:10px">' +
      [
        ['text', 'Mening matnim'],
        ['bank', 'DOYSE mavzusi'],
        ['free', 'Erkin mavzu'],
      ]
        .map(function (t) {
          return '<button data-aisrc="' + t[0] + '" aria-selected="' + (AISRC == t[0]) + '">' + t[1] + '</button>';
        })
        .join('') +
      '</div>' +
      (AISRC == 'text'
        ? '<textarea id="aitx" rows="8" style="width:100%" placeholder="Ma’ruza, darslik yoki modda matnini qo‘ying (12 000 belgigacha)"></textarea>'
        : AISRC == 'bank'
          ? '<div class="mdt" id="aitp" style="max-height:220px;overflow:auto">' +
            TP.slice(0, 120)
              .map(function (t) {
                return '<button data-aitp="' + esc(t.k) + '" aria-pressed="false">' + esc(t.title) + '</button>';
              })
              .join('') +
            '</div>'
          : '<input id="aifr" style="width:100%" placeholder="Masalan: Jinoyat ishtirokchiligi turlari">') +
      '<b style="display:block;margin:12px 0 6px">Nechta element</b><div class="mdt" id="ain">' +
      [5, 8, 12]
        .map(function (n, i) {
          return '<button data-ain="' + n + '" aria-pressed="' + (i == 1) + '">' + n + '</button>';
        })
        .join('') +
      '</div>' +
      '<div class="acts2" style="margin-top:14px"><button class="pill" data-aigo>Yaratish</button><button class="ghost" data-x>Bekor</button></div><p class="sub2" id="aist" aria-live="polite"></p>',
  );
}
var AIERR = {
  off: 'AI hozircha yoqilmagan.',
  prem: 'AI bilan yaratish ustozlar va Premium uchun.',
  month: 'Bu oygi AI limiti tugadi (oyiga 20 ta). VIP tarifda cheklov yo‘q.',
  budget: 'Bu oy uchun AI byudjeti tugadi. Keyingi oy yana yoqiladi.',
  limit: 'Bugungi limit tugadi (kuniga 10 ta).',
  src: 'Matn yoki mavzu juda qisqa.',
  refusal: 'AI bu so‘rovni bajarmadi. Matnni o‘zgartirib ko‘ring.',
  ai: 'AI javob bermadi. Birozdan keyin urinib ko‘ring.',
  type: 'Shablon noto‘g‘ri.',
};
function aiApply(r) {
  var w = WZ,
    k = KIND[w.type];
  if (!w.title) w.title = r.title || '';
  var ck = r.checks || {},
    bad = 0,
    okn = 0;
  if (k == 'pair')
    w.pairs = w.pairs
      .filter(function (p) {
        return p[0].trim();
      })
      .concat(r.pairs || []);
  else {
    var add = (r.items || []).map(function (x, i) {
      var y = JSON.parse(JSON.stringify(x));
      if (k == 'q') {
        while (y.o.length < 4) y.o.push('');
      }
      var c = ck[i];
      if (c) {
        y.lex = c;
        if (c.ok === 0) bad++;
        else if (c.ok === 1) okn++;
      }
      return y;
    });
    if (k == 'cat' && r.cats && r.cats.length) w.cats = r.cats;
    w.items = w.items
      .filter(function (x) {
        return x.q || x.t || x.w;
      })
      .concat(add);
  }
  return { bad: bad, okn: okn };
}
document.addEventListener(
  'click',
  function (e) {
    var t = e.target.closest('[data-aisrc],[data-aitp],[data-ain],[data-aigo],[data-ureport]');
    if (!t || t.disabled) return;
    var d = t.dataset;
    e.stopPropagation();
    if (d.aisrc) {
      AISRC = d.aisrc;
      aiModal();
      return;
    }
    if (d.aitp != null || d.ain) {
      [].forEach.call(t.parentNode.children, function (x) {
        x.setAttribute('aria-pressed', 'false');
      });
      t.setAttribute('aria-pressed', 'true');
      return;
    }
    if (d.aigo != null) {
      var st = $('aist'),
        b = {
          a: 'web.ug.ai',
          token: SES,
          type: WZ.type,
          src: AISRC,
          n: +document.querySelector('#ain [aria-pressed=true]').dataset.ain,
        };
      if (AISRC == 'text') b.text = $('aitx').value;
      else if (AISRC == 'bank') {
        var tp = document.querySelector('#aitp [aria-pressed=true]');
        if (!tp) {
          st.textContent = 'Mavzuni tanlang.';
          return;
        }
        b.topic = tp.dataset.aitp;
      } else b.topic = $('aifr').value;
      t.disabled = true;
      st.textContent = 'AI ishlamoqda… (20–60 soniya)';
      api(b).then(function (r) {
        t.disabled = false;
        if (!r.ok) {
          st.textContent = AIERR[r.err] || 'Xato.';
          return;
        }
        var c = aiApply(r);
        closeAll();
        route();
        toast(
          'AI ' +
            (r.items || r.pairs || []).length +
            ' ta element qo‘shdi' +
            (c.bad ? ' · ⚠ ' + c.bad + ' tasi lex.uz bilan mos emas' : '') +
            (c.okn ? ' · ✓ ' + c.okn + ' tasi tasdiqlandi' : ''),
        );
      });
      return;
    }
    if (d.ureport) {
      if (guest) {
        login(1);
        return;
      }
      uiText('Qanday xato bor?', 'Masalan: noto‘g‘ri javob, eskirgan modda').then(function (why2) {
        if (why2 == null) return;
        api({ a: 'ug.report', id: d.ureport, why: why2 }).then(function (r) {
          toast(r.ok ? 'Rahmat! Admin ko‘rib chiqadi.' : 'Yuborilmadi');
        });
      });
      return;
    }
  },
  true,
);
