/* doyse.uz — A+ Sertifikat → Dars (146-qaror): Mini App «Dars» tabi saytda. Hamma ma'lumot: ap('dars.*') → DOYSE Worker → A+ /api/doyse.
   #/aplus/dars — talaba (kun materiali, topshiriqlar, jonli quiz, reyting) yoki guruhsiz bo'lsa qo'shilish + chek; #/aplus/dars/ustoz[/<guruh>] — ustoz. */
var APD = null,
  APDL = false,
  APDT = null,
  APDTL = 0,
  APDTAB = 'bugun',
  APDJ = { g: null, o: null, img: null, n: null, p: '' },
  APDA = {},
  APDBUSY = false;
var APDC = {
  done: '#2BD4A4',
  partial: '#E9B44C',
  late: '#F0705E',
  today: '#F5C451',
  test: '#A19C93',
  future: '',
  empty: '',
  todo: '',
  live: '#BEBBB5',
};
function apdLoad() {
  if (APDL) return;
  APDL = true;
  ap('dars.home').then(function (r) {
    APDL = false;
    APD = r.ok ? r : { err: r.err || 'x' };
    if (onR(/^#\/aplus\/dars/)) route();
  });
}
function apdTLoad(g) {
  var k = g || 0;
  if (APDTL === k + '…') return;
  APDTL = k + '…';
  ap('dars.teacher', g ? { group: g } : {}).then(function (r) {
    APDTL = k;
    APDT = r.ok ? r : { err: r.err || 'x' };
    if (onR(/^#\/aplus\/dars\/ustoz/)) route();
  });
}
function apdSum(n) {
  return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘m';
}
function apdPts(n) {
  return n == null ? '–' : Number.isInteger(n) ? String(n) : Number(n).toFixed(1);
}
function apdBc(t) {
  return (
    '<div class="bc" style="margin-bottom:10px"><a href="#/aplus">A+ Sertifikat</a> / ' +
    (t ? '<a href="#/aplus/dars">Dars</a> / ' + t : 'Dars') +
    '</div>'
  );
}
function apdTabs(on) {
  var D = APD || {};
  if (!D.teacher || !D.teacher.length) return '';
  return (
    '<div class="stabs" role="tablist"><button role="tab" aria-selected="' +
    (on == 't') +
    '" data-go="#/aplus/dars">Talaba</button><button role="tab" aria-selected="' +
    (on == 'u') +
    '" data-go="#/aplus/dars/ustoz">Ustoz · guruhlarim</button></div>'
  );
}
function apdWait(t) {
  return '<div class="cd gl"><p class="sub2">' + (t || 'Yuklanmoqda…') + '</p></div>';
}
function apdErr(e) {
  return (
    '<div class="cd gl"><b>Dars ma’lumotlari ochilmadi</b><p class="sub2" style="margin:6px 0 12px">' +
    (e == 'off' ? 'Bo‘lim ulanmoqda.' : 'A+ bilan bog‘lanib bo‘lmadi.') +
    ' Hozircha A+ ilovasidagi «Dars» bo‘limida ishlang.</p><div class="acts2"><button class="pill sm" data-apdre>Qayta urinish</button><a class="ghost" href="https://t.me/aplushuquq_bot?startapp=dars">A+ ilovasi</a></div></div>'
  );
}
function apdPage(a) {
  if (guest) {
    return (
      apdBc() +
      '<div class="cd gl"><p class="sub2">Guruh darslari: ustoz bilan jadval bo‘yicha, uy vazifasi va natija tahlili.</p><button class="pill sm" style="margin-top:10px" data-login>Guruhga qo‘shilamiz</button></div>'
    );
  }
  if (!APD) {
    apdLoad();
    return apdBc() + apdWait();
  }
  if (APD.err) return apdBc() + apdErr(APD.err);
  if (a[2] == 'ustoz') return apdTeacher(+a[3] || 0);
  return apdBc() + apdTabs('t') + (APD.student ? apdStudent(APD.student) : apdJoin(APD.join || {}));
}
/* ---------- talaba ---------- */
function apdStep(s) {
  var c = APDC[s.state] || '',
    mark = s.state == 'done' ? '✓' : s.state == 'late' ? '!' : s.state == 'live' ? '●' : s.n,
    act = '';
  if (s.key == 'read')
    act =
      '<button class="ghost apd-b" data-apdmat="' +
      ((APD.student.material || {}).id || '') +
      '">' +
      (s.state == 'done' ? 'Ochish' : 'O‘qish') +
      '</button>';
  else if (s.key == 'live')
    act = s.href
      ? '<button class="ghost apd-b" data-apdlive>Natija</button>'
      : '<a class="ghost apd-b" href="https://t.me/aplushuquq_bot?startapp=dars">Guruh</a>';
  else if (s.assignmentId)
    act =
      s.score && s.state == 'done'
        ? '<em class="apd-sc">' + esc(s.score) + '</em>'
        : '<button class="' +
          (s.state == 'late' ? 'pill' : 'ghost') +
          ' apd-b" data-apdstart="' +
          s.assignmentId +
          '">' +
          esc(s.chip || 'Boshlash') +
          '</button>';
  return (
    '<div class="apd-st" style="--c:' +
    (c || 'var(--tx3)') +
    '"><span class="apd-n' +
    (c ? ' on' : '') +
    '">' +
    mark +
    '</span><div><b>' +
    esc(s.title) +
    '</b><small>' +
    esc(s.sub || '') +
    (s.score && s.state != 'done' ? ' · ' + esc(s.score) : '') +
    '</small></div>' +
    act +
    '</div>'
  );
}
function apdStudent(s) {
  var g = s.group,
    h =
      '<section class="aph gl apd-h"><span class="aplus">' +
      esc((g.name || 'G').trim().charAt(0).toUpperCase()) +
      '</span><div><h1>' +
      esc(g.name) +
      '</h1><p>Imtihongacha ' +
      APD.exam_days +
      ' kun' +
      (g.paid_until ? ' · ' + dd(g.paid_until) + ' gacha to‘langan' : '') +
      (s.my_place ? ' · reytingda <b style="color:var(--gold)">' + s.my_place + '-o‘rin</b>' : '') +
      '</p></div></section>';
  h += '<div class="g2 apd-g"><div>';
  if (s.current)
    h +=
      '<div class="cd gl apd-day"><span class="tag">' +
      (s.is_today ? 'Bugungi dars' : 'Oxirgi dars') +
      '</span><small class="sub2" style="float:right">' +
      esc(s.current_label) +
      '</small><h2>' +
      esc(s.topic || 'Dars') +
      '</h2><div class="apd-sts">' +
      (s.steps || []).map(apdStep).join('') +
      '</div>' +
      (s.next_label && !s.is_today
        ? '<p class="sub2" style="margin-top:10px">Keyingi dars: <b>' +
          esc(s.next_label) +
          '</b>, 06:00 da ochiladi.</p>'
        : '') +
      '</div>';
  else
    h +=
      '<div class="cd gl"><p class="sub2">Kurs topshiriqlari dars kunlari 06:00 da shu yerda ochiladi.' +
      (s.next_label ? ' Keyingi dars: <b>' + esc(s.next_label) + '</b>.' : '') +
      '</p></div>';
  if ((s.debts || []).length)
    h +=
      '<div class="hd"><h2>Qarzlar</h2><span class="sub2">kechikkan — kamaytirilgan ball</span></div><div class="cd gl apd-sts">' +
      s.debts
        .map(function (t) {
          return (
            '<div class="apd-st" style="--c:#F0705E"><span class="apd-n on">!</span><div><b>' +
            esc(t.title) +
            '</b><small>' +
            esc(t.sub) +
            '</small></div><button class="pill apd-b" data-apdstart="' +
            t.id +
            '" data-kind="' +
            esc(t.kind || '') +
            '">Topshirish</button></div>'
          );
        })
        .join('') +
      '</div>';
  if ((s.past || []).length)
    h +=
      '<div class="hd"><h2>O‘tgan kunlar</h2><span class="sub2">materiallar va natijalar</span></div><div class="cd gl apd-sts">' +
      s.past
        .map(function (p, i) {
          var dn = p.steps.filter(function (x) {
            return x.state == 'done';
          }).length;
          return (
            '<div class="apd-st" style="--c:' +
            (dn == p.steps.length ? '#2BD4A4' : '#E9B44C') +
            ';cursor:pointer" data-apdpast="' +
            i +
            '"><span class="apd-n on">' +
            dn +
            '/' +
            p.steps.length +
            '</span><div><b>' +
            esc(p.label) +
            '</b><small>' +
            esc(p.topic || 'Dars') +
            (p.files ? ' · ' + p.files + ' PDF' : '') +
            '</small></div><span class="sub2">›</span></div>'
          );
        })
        .join('') +
      '</div>';
  h += '</div><div class="apd-side">';
  h +=
    '<div class="cd gl"><div class="apd-row"><b>Shu hafta</b></div><div class="apd-wk">' +
    (s.week || [])
      .map(function (w) {
        return (
          '<span style="--c:' +
          (APDC[w.state] || 'var(--bd)') +
          '" title="' +
          esc(w.day) +
          '"><i></i>' +
          w.label +
          '</span>'
        );
      })
      .join('') +
    '</div><p class="sub2 apd-lg"><i style="--c:#2BD4A4"></i>bajarildi <i style="--c:#E9B44C"></i>qisman <i style="--c:#F0705E"></i>qarz</p></div>';
  var L = s.live;
  if (L)
    h +=
      '<div class="cd gl" style="cursor:pointer" data-apdlive><div class="apd-row"><b>Jonli quiz</b><span class="sub2">' +
      (L.status == 'running' ? 'ketmoqda' : L.people + ' kishi') +
      '</span></div><p class="sub2" style="margin-top:4px">' +
      esc(L.title || '') +
      '</p><div class="apd-big">' +
      (L.mine == null
        ? '<span class="sub2">Qatnashmadingiz</span>'
        : '<b>' + L.mine + '/' + L.total + '</b><span>' + (L.place ? L.place + '-o‘rin' : '') + '</span>') +
      '</div></div>';
  if ((s.rating || []).length)
    h +=
      '<div class="cd gl"><div class="apd-row"><b>Guruh reytingi · hafta</b></div><div class="tl">' +
      s.rating
        .slice(0, 5)
        .map(function (r) {
          return (
            '<div class="tr' +
            (r.me ? ' me' : '') +
            '" style="grid-template-columns:26px 1fr auto"><span class="n">' +
            r.place +
            '</span><b>' +
            esc(r.name) +
            '</b><em>' +
            apdPts(r.total) +
            '</em></div>'
          );
        })
        .join('') +
      '</div>' +
      (s.my_place > 5 ? '<p class="sub2" style="margin-top:8px">Siz: ' + s.my_place + '-o‘rin</p>' : '') +
      '</div>';
  h +=
    '<a class="cd gl apd-tg" href="https://t.me/aplushuquq_bot?startapp=dars"><b>Telegram guruh</b><small class="sub2">Yopiq guruh va jonli quiz · A+ bot orqali</small></a>';
  return h + '</div></div>';
}
function apdMatHtml(m, back) {
  return (
    '<h3>' +
    esc(m.topic || 'Dars materiali') +
    '</h3>' +
    (m.label ? '<p class="sub2">' + esc(m.label) + '</p>' : '') +
    '<div class="apd-sts" style="margin-top:12px">' +
    ((m.files || [])
      .map(function (f) {
        return f.url
          ? '<a class="apd-st apd-file" href="' +
              esc(f.url) +
              '" target="_blank" rel="noopener"><span class="apd-n">PDF</span><div><b>' +
              esc(f.title) +
              '</b><small>yangi oynada ochiladi · havola 1 soat</small></div><span class="sub2">↗</span></a>'
          : '<div class="apd-st"><span class="apd-n">PDF</span><div><b>' +
              esc(f.title) +
              '</b><small>havola ochilmadi</small></div></div>';
      })
      .join('') || '<p class="sub2">Material yo‘q.</p>') +
    '</div>' +
    ((m.key_numbers || m.keyNumbers || []).length
      ? '<p style="margin:14px 0 6px"><b>Tayanch moddalar</b></p><div class="apd-kn">' +
        (m.key_numbers || [])
          .map(function (k) {
            return '<span><b>' + esc(k.n) + '</b>' + esc(k.l) + '</span>';
          })
          .join('') +
        '</div>'
      : '') +
    '<div class="acts2" style="margin-top:16px">' +
    (back || '<button class="ghost" data-x>Yopish</button>') +
    '</div>'
  );
}
function apdStartAsk(id, kind) {
  mdl(
    '<h3>Sertifikat formatidagi test</h3><p class="sub2">45 topshiriq, 90 daqiqa. Boshlagach taymer to‘xtamaydi — tayyor bo‘lganda boshlang.</p><div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Keyinroq</button><button class="pill" data-apdgo="' +
      id +
      '">Boshlash</button></div>',
  );
}
function apdStart(id, btn) {
  if (APDBUSY) return;
  APDBUSY = true;
  if (btn) btn.disabled = true;
  ap('dars.start', { id: +id }).then(function (r) {
    APDBUSY = false;
    if (btn) btn.disabled = false;
    if (r.ok && r.id) {
      closeAll();
      APDA[r.id] = 1;
      APD = null;
      AT = null;
      location.hash = '#/aplus/a/' + r.id;
      return;
    }
    toast(
      r.reason == 'overdue'
        ? 'Muddat butunlay o‘tgan'
        : r.reason == 'not_found'
          ? 'Topshiriq topilmadi'
          : r.reason == 'template' || r.reason == 'questions'
            ? 'Test hali tayyor emas'
            : 'Boshlab bo‘lmadi',
    );
  });
}
/* ---------- qo'shilish + to'lov cheki ---------- */
function apdJoin(J) {
  var h =
    '<section class="aph gl"><span class="aplus">A+</span><h1>Guruhda o‘qish</h1><p>Ustoz bilan har kuni: dars materiali, kunlik test, uy vazifasi, jonli quiz va haftalik reyting. Imtihongacha ' +
    APD.exam_days +
    ' kun.</p></section>';
  if (J.status == 'pending')
    return (
      h +
      '<div class="cd gl" style="margin-top:16px"><b>So‘rovingiz ko‘rib chiqilmoqda</b><p class="sub2" style="margin-top:6px">' +
      (J.last_group ? esc(J.last_group) + ' guruhi · ' : '') +
      'To‘lov cheki admin tekshiruvida. Tasdiqlangach guruhga avtomatik qo‘shilasiz — A+ botda xabar keladi.</p><button class="ghost" style="margin-top:12px;min-height:40px" data-apdre>Yangilash</button></div>'
    );
  if (J.status == 'closed' || !(J.groups || []).length)
    return (
      h +
      '<div class="cd gl" style="margin-top:16px"><p class="sub2">Hozir qabul ochiq guruh yo‘q. Yangi guruh ochilganda kanalda e’lon qilinadi.</p></div>'
    );
  var gs = J.groups,
    g =
      gs.filter(function (x) {
        return x.id == APDJ.g;
      })[0] || gs[0];
  APDJ.g = g.id;
  var os = g.options || [],
    best = os.reduce(function (b, o) {
      var off = function (x) {
        return x.list_price_uzs ? 1 - x.price_uzs / x.list_price_uzs : 0;
      };
      return !b || off(o) >= off(b) ? o : b;
    }, null),
    o =
      os.filter(function (x) {
        return x.code == APDJ.o;
      })[0] || best;
  APDJ.o = o && o.code;
  h +=
    '<div class="g2 apd-g"><div class="cd gl apd-form">' +
    (J.status == 'rejected'
      ? '<p class="apd-warn">Oldingi so‘rov rad etilgan — to‘g‘ri chekni qayta yuboring.</p>'
      : '') +
    '<b>1. Guruh</b><div class="mdt apd-mdt">' +
    gs
      .map(function (x) {
        return (
          '<button data-apdg="' +
          x.id +
          '" aria-pressed="' +
          (x.id == g.id) +
          '" style="--a:#F5C451"><i>' +
          esc(x.name.charAt(0)) +
          '</i>' +
          esc(x.name) +
          ' · ' +
          esc(x.teacher_name || '') +
          '</button>'
        );
      })
      .join('') +
    '</div>' +
    '<b>2. Tarif</b><div class="apd-opts">' +
    os
      .map(function (x) {
        var off = x.list_price_uzs ? Math.round((1 - x.price_uzs / x.list_price_uzs) * 100) : 0;
        return (
          '<button data-apdo="' +
          esc(x.code) +
          '" aria-pressed="' +
          (o && x.code == o.code) +
          '"><small>' +
          esc(x.title) +
          (best && x.code == best.code && off ? ' · eng foydali' : '') +
          '</small><b>' +
          apdSum(x.price_uzs) +
          '</b>' +
          (x.list_price_uzs ? '<s>' + apdSum(x.list_price_uzs) + '</s> <em>−' + off + '%</em>' : '') +
          '</button>'
        );
      })
      .join('') +
    '</div>' +
    (J.credit ? '<p class="sub2">Premium qoldig‘ingiz (' + apdSum(J.credit) + ') narxdan ayirilgan.</p>' : '') +
    '<b>3. Ma’lumotlar</b><label class="apd-f">Ism-familiya<input id="apdname" maxlength="120" autocomplete="name" value="' +
    esc(APDJ.n != null ? APDJ.n : J.name || '') +
    '"></label>' +
    (J.has_phone
      ? ''
      : '<label class="apd-f">Telefon<input id="apdphone" type="tel" inputmode="tel" autocomplete="tel" placeholder="90 123 45 67" value="' +
        esc(APDJ.p) +
        '"></label>') +
    '</div><div class="apd-side">' +
    (J.payme
      ? '<div class="cd gl"><b>Payme orqali</b><p class="sub2" style="margin:6px 0 12px">Karta bilan onlayn to‘lov — tasdiq avtomatik, chek kerak emas.</p><button class="pill" style="width:100%" data-apdpayme>Payme · ' +
        (o ? apdSum(o.price_uzs) : '') +
        '</button></div>'
      : '') +
    (J.card
      ? '<div class="cd gl"><b>Karta orqali (qo‘lda)</b><p class="sub2" style="margin:6px 0 10px">' +
        (o ? apdSum(o.price_uzs) + ' ni' : 'To‘lovni') +
        ' kartaga o‘tkazing va chek rasmini yuklang.' +
        (J.card.note ? ' ' + esc(J.card.note) : '') +
        '</p><button class="apd-card" data-apdcopy="' +
        esc(J.card.number) +
        '"><b>' +
        esc(J.card.number) +
        '</b><small>' +
        esc(J.card.holder || '') +
        ' · nusxalash</small></button>' +
        '<label class="apd-up' +
        (APDJ.img ? ' on' : '') +
        '"><input type="file" accept="image/*" id="apdfile" hidden>' +
        (APDJ.img
          ? '<img src="' + APDJ.img + '" alt="Chek"><span>Chek tanlandi · almashtirish</span>'
          : '<span>📎 Chek rasmini tanlang</span><small class="sub2">JPG, PNG · telefon skrinshoti ham bo‘ladi</small>') +
        '</label>' +
        '<button class="pill" style="width:100%;margin-top:12px" data-apdsend>Chekni yuborish</button><p class="sub2" style="margin-top:8px;font-size:12.5px">Chekni admin tekshiradi. Soxta yoki takroriy chek qabul qilinmaydi.</p></div>'
      : '') +
    '</div></div>';
  return h;
}
function apdImg(f) {
  if (!f) return;
  if (!/^image\//.test(f.type)) {
    toast('Faqat rasm (JPG, PNG)');
    return;
  }
  var fr = new FileReader();
  fr.onload = function () {
    var im = new Image();
    im.onload = function () {
      var k = Math.min(1, 1600 / Math.max(im.width, im.height)),
        c = document.createElement('canvas');
      c.width = Math.round(im.width * k);
      c.height = Math.round(im.height * k);
      var x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(im, 0, 0, c.width, c.height);
      var q = 0.85,
        d = c.toDataURL('image/jpeg', q);
      while (d.length > 2e6 && q > 0.4) {
        q -= 0.15;
        d = c.toDataURL('image/jpeg', q);
      }
      if (d.length > 2e6) {
        toast('Rasm juda katta');
        return;
      }
      APDJ.img = d;
      route();
    };
    im.onerror = function () {
      toast('Rasmni o‘qib bo‘lmadi');
    };
    im.src = fr.result;
  };
  fr.readAsDataURL(f);
}
function apdForm() {
  var n = $('apdname'),
    p = $('apdphone');
  return { group: APDJ.g, option: APDJ.o, full_name: n ? n.value.trim() : '', phone: p ? p.value.trim() : '' };
}
/* ---------- ustoz ---------- */
function apdTeacher(g) {
  if (!APD.teacher || !APD.teacher.length)
    return apdBc('Ustoz') + '<div class="cd gl"><p class="sub2">Sizga biriktirilgan guruh yo‘q.</p></div>';
  if (!APDT || APDTL !== g) {
    if (APDTL !== g + '…') apdTLoad(g);
    if (!APDT || APDT.err || (g && APDT.group && APDT.group.id != g)) return apdBc('Ustoz') + apdTabs('u') + apdWait();
  }
  if (APDT.err) return apdBc('Ustoz') + apdTabs('u') + apdErr(APDT.err);
  var T = APDT,
    G = T.group,
    h = apdBc('Ustoz') + apdTabs('u');
  if (T.groups.length > 1)
    h +=
      '<div class="mdt apd-mdt" style="margin-top:0">' +
      T.groups
        .map(function (x) {
          return (
            '<button data-go="#/aplus/dars/ustoz/' +
            x.id +
            '" aria-pressed="' +
            (x.id == G.id) +
            '" style="--a:#BEBBB5"><i>' +
            esc(x.name.charAt(0)) +
            '</i>' +
            esc(x.name) +
            '</button>'
          );
        })
        .join('') +
      '</div>';
  var n = T.students.length;
  h +=
    '<div class="kpis"><div class="cd gl"><b>' +
    (T.has_tasks ? T.done_count + '/' + n : '—') +
    '</b><span>bugun bajardi</span></div><div class="cd gl"><b>' +
    new Set(
      T.debts.map(function (d) {
        return d.name;
      }),
    ).size +
    '</b><span>qarzdor</span></div><div class="cd gl"><b>' +
    (T.quiz ? T.quiz.people : '21:00') +
    '</b><span>' +
    (T.quiz ? (T.quiz.status == 'running' ? 'quizda hozir' : 'jonli quizda') : 'jonli quiz') +
    '</span></div><div class="cd gl"><b>' +
    (T.report.avg != null ? T.report.avg + '%' : '—') +
    '</b><span>o‘rtacha natija</span></div></div>';
  var tabs = [
    ['bugun', 'Bugun'],
    ['azo', 'A’zolar · ' + T.members.length],
    ['natija', 'Natija'],
    ['mat', 'Materiallar'],
    [
      'sorov',
      'So‘rovlar · ' +
        T.requests.filter(function (r) {
          return r.status == 'pending';
        }).length,
    ],
  ];
  h +=
    '<div class="stabs" role="tablist" style="margin-top:18px">' +
    tabs
      .map(function (t) {
        return (
          '<button role="tab" aria-selected="' + (APDTAB == t[0]) + '" data-apdtab="' + t[0] + '">' + t[1] + '</button>'
        );
      })
      .join('') +
    '</div>';
  var K = { quiz: 'Test', vazifa: 'Vazifa', haftalik: 'Haftalik', modul: 'Modul' };
  if (APDTAB == 'bugun') {
    h +=
      '<div class="cd gl"><div class="apd-row"><b>' +
      esc(T.today_label) +
      ' · kim nima qildi</b><span class="sub2">' +
      n +
      ' o‘quvchi</span></div>' +
      (!T.has_tasks
        ? '<p class="sub2" style="margin-top:8px">Bugun kurs topshirig‘i yo‘q.</p>'
        : '<div class="apd-tt">' +
          T.students
            .map(function (s) {
              return (
                '<div class="apd-tr"><b>' +
                (s.done ? '✓ ' : '') +
                esc(s.name) +
                (s.in_tg ? '' : ' <em class="apd-x">TG yo‘q</em>') +
                '</b><span>' +
                s.tasks
                  .map(function (t) {
                    var c = t.done ? (t.late ? '#E9B44C' : '#2BD4A4') : t.answered ? '#E9B44C' : '#F0705E';
                    return (
                      '<i style="--c:' +
                      c +
                      '" title="' +
                      (K[t.kind] || t.kind) +
                      '">' +
                      (K[t.kind] || t.kind) +
                      ' ' +
                      t.correct +
                      '/' +
                      t.total +
                      '</i>'
                    );
                  })
                  .join('') +
                '<i style="--c:' +
                (s.quiz ? '#BEBBB5' : 'var(--bd)') +
                '">Quiz ' +
                (s.quiz ? s.quiz.ok + '/' + (T.quiz ? T.quiz.total : '') : '–') +
                '</i></span></div>'
              );
            })
            .join('') +
          '</div>') +
      '<p class="sub2 apd-lg" style="margin-top:10px"><i style="--c:#2BD4A4"></i>bajardi <i style="--c:#E9B44C"></i>boshlagan / kechikkan <i style="--c:#F0705E"></i>boshlamagan</p></div>';
    if (T.hard.length)
      h +=
        '<div class="cd gl" style="margin-top:14px"><b>Bugun eng ko‘p xato qilingan savollar</b><ol class="apd-ol">' +
        T.hard
          .map(function (x) {
            return '<li><span>' + esc(x.stem) + '</span><b>' + x.wrong + '/' + x.answered + '</b></li>';
          })
          .join('') +
        '</ol></div>';
    if (T.open_answers || T.only_tg || T.only_app)
      h +=
        '<div class="cd gl" style="margin-top:14px"><b>Harakat kerak</b><p class="sub2" style="margin:6px 0 10px">' +
        [
          T.open_answers ? T.open_answers + ' ta yozma javob tekshiruvda' : '',
          T.only_tg ? T.only_tg + ' kishi ilovaga ulanmagan' : '',
          T.only_app ? T.only_app + ' kishi Telegram guruhda ko‘rinmagan' : '',
        ]
          .filter(Boolean)
          .join(' · ') +
        '.</p><a class="ghost" style="min-height:40px" href="https://t.me/aplushuquq_bot?startapp=ustoz">A+ Ustoz rejimida ochish</a></div>';
  }
  if (APDTAB == 'azo')
    h +=
      '<div class="cd gl"><div class="tl">' +
      T.members
        .map(function (m) {
          var left = m.paid_until ? Math.ceil((new Date(m.paid_until) - new Date()) / 864e5) : null;
          return (
            '<div class="tr" style="grid-template-columns:1fr auto"><div style="min-width:0"><b style="display:block">' +
            esc(m.name) +
            (m.username ? ' <small class="sub2">@' + esc(m.username) + '</small>' : '') +
            '</b><small class="sub2"' +
            (left != null && left <= 3 ? ' style="color:#F0705E"' : '') +
            '>' +
            (m.paid_until
              ? left <= 0
                ? 'to‘lov muddati o‘tgan'
                : dd(m.paid_until) + ' gacha' + (left <= 3 ? ' · ' + left + ' kun qoldi' : '')
              : 'to‘lovsiz') +
            ' · ' +
            (m.last_day ? dd(m.last_day) + ' faol' : 'hali faol emas') +
            '</small></div><em>' +
            m.done +
            ' ✓' +
            (m.avg != null ? ' · ' + m.avg + '%' : '') +
            '</em></div>'
          );
        })
        .join('') +
      '</div><p class="sub2" style="margin-top:10px">7 kun: ' +
      T.report.active7 +
      ' faol, ' +
      T.report.done7 +
      ' topshiriq bajarildi. A’zoni chiqarish va havolalar — A+ Ustoz rejimida.</p></div>';
  if (APDTAB == 'natija') {
    h +=
      '<div class="cd gl"><b>Hafta reytingi</b><div class="tl" style="margin-top:8px">' +
      T.rating
        .map(function (r) {
          return (
            '<div class="tr" style="grid-template-columns:26px 1fr auto"><span class="n">' +
            r.place +
            '</span><div style="min-width:0"><b style="display:block">' +
            esc(r.name) +
            '</b><small class="sub2">kurs ' +
            apdPts(r.course) +
            ' · quiz ' +
            apdPts(r.quiz) +
            '</small></div><em>' +
            apdPts(r.total) +
            '</em></div>'
          );
        })
        .join('') +
      '</div></div>';
    h +=
      '<div class="cd gl" style="margin-top:14px"><b>Qarzlar · ' +
      T.debts.length +
      '</b>' +
      (T.debts.length
        ? '<div class="tl" style="margin-top:6px">' +
          T.debts
            .map(function (d) {
              return (
                '<div class="tr" style="grid-template-columns:1fr auto"><div style="min-width:0"><b style="display:block">' +
                esc(d.name) +
                '</b><small class="sub2">' +
                esc(d.title) +
                '</small></div><em style="color:#F0705E">' +
                dd(d.due) +
                '</em></div>'
              );
            })
            .join('') +
          '</div>'
        : '<p class="sub2">Qarz yo‘q.</p>') +
      '</div>';
  }
  if (APDTAB == 'mat')
    h +=
      '<div class="cd gl apd-sts">' +
      (T.materials.length
        ? T.materials
            .map(function (m, i) {
              return (
                '<div class="apd-st" style="--c:' +
                (m.day == T.today ? '#F5C451' : 'var(--tx3)') +
                ';cursor:pointer" data-apdtmat="' +
                i +
                '"><span class="apd-n' +
                (m.day == T.today ? ' on' : '') +
                '">' +
                m.files.length +
                '</span><div><b>' +
                esc(m.label) +
                '</b><small>' +
                esc(m.topic || 'Mavzu') +
                ' · ' +
                m.files.length +
                ' PDF</small></div><span class="sub2">›</span></div>'
              );
            })
            .join('')
        : '<p class="sub2">Bu va keyingi hafta uchun material yo‘q.</p>') +
      '<p class="sub2" style="margin-top:10px">Material qo‘shish — A+ Ustoz rejimi «Vazifa» bo‘limida.</p></div>';
  if (APDTAB == 'sorov') {
    var RQ = {
      pending: ['Chek admin tekshiruvida', '#E9B44C'],
      joined: ['Qo‘shildi', '#2BD4A4'],
      rejected: ['Rad etildi', '#F0705E'],
    };
    h +=
      '<div class="cd gl">' +
      (T.requests.length
        ? '<div class="tl">' +
          T.requests
            .map(function (r) {
              var s = RQ[r.status] || [r.status, 'var(--tx3)'];
              return (
                '<div class="tr" style="grid-template-columns:1fr auto"><div style="min-width:0"><b style="display:block">' +
                esc(r.full_name) +
                '</b><small class="sub2">' +
                esc(r.phone || '') +
                ' · ' +
                dd(r.created_at) +
                '</small></div><em style="color:' +
                s[1] +
                '">' +
                s[0] +
                '</em></div>'
              );
            })
            .join('') +
          '</div>'
        : '<p class="sub2">So‘rov yo‘q.</p>') +
      '<p class="sub2" style="margin-top:10px">Chekni admin tasdiqlaydi — tasdiqlansa o‘quvchi guruhga avtomatik qo‘shiladi.</p></div>';
  }
  return h;
}
/* ---------- marshrut va A+ bosh sahifasiga kirish ---------- */
var _apd = V.aplus;
V.aplus = function (a) {
  if (a[1] == 'dars') return apdPage(a);
  var h = _apd(a);
  if (a[1] == 'a' && APDA[a[2]])
    return h
      .replace(
        '<a href="#/aplus">A+ Sertifikat</a> / ',
        '<a href="#/aplus">A+ Sertifikat</a> / <a href="#/aplus/dars">Dars</a> / ',
      )
      .replace(
        '<button class="pill" data-go="#/aplus">A+ bo‘limi</button>',
        '<button class="pill" data-go="#/aplus/dars">Darsga qaytish</button>',
      );
  if (!a[1] && !guest && AP && !AP.err)
    h = h.replace(
      '<div class="g2" style="margin-top:6px">',
      '<div class="cd gl apd-in" data-go="#/aplus/dars"><span class="apd-n on" style="--c:#F5C451">📚</span><div><b>Dars · guruh kursi</b><small class="sub2">' +
        ((AP.groups || []).length
          ? esc(AP.groups[0].name || 'Guruh') + ' · bugungi material, topshiriqlar, jonli quiz'
          : 'Ustoz bilan guruhda o‘qish · qo‘shilish va to‘lov') +
        '</small></div><span class="pill sm">Ochish</span></div><div class="g2" style="margin-top:6px">',
    );
  return h;
};
document.addEventListener(
  'input',
  function (e) {
    var i = e.target && e.target.id;
    if (i == 'apdname') APDJ.n = e.target.value;
    if (i == 'apdphone') APDJ.p = e.target.value;
  },
  true,
);
document.addEventListener(
  'change',
  function (e) {
    if (e.target && e.target.id == 'apdfile') apdImg(e.target.files[0]);
  },
  true,
);
document.addEventListener(
  'click',
  function (e) {
    var t = e.target.closest(
      '[data-apdre],[data-apdmat],[data-apdread],[data-apdstart],[data-apdgo],[data-apdlive],[data-apdpast],[data-apdpm],[data-apdg],[data-apdo],[data-apdcopy],[data-apdsend],[data-apdpayme],[data-apdtab],[data-apdtmat]',
    );
    if (!t || t.disabled) return;
    e.stopPropagation();
    var d = t.dataset,
      S = APD && APD.student;
    if (d.apdre != null) {
      APD = null;
      APDT = null;
      APDTL = 0;
      route();
      return;
    }
    if (d.apdtab != null) {
      APDTAB = d.apdtab;
      route();
      return;
    }
    if (d.apdmat != null) {
      var m = S && S.material;
      if (!m) return;
      mdl(
        apdMatHtml(
          m,
          '<button class="ghost" data-x>Yopish</button>' +
            (m.read ? '' : '<button class="pill" data-apdread="' + m.id + '">✓ O‘qidim</button>'),
        ),
      );
      return;
    }
    if (d.apdread != null) {
      t.disabled = true;
      ap('dars.read', { id: +d.apdread }).then(function (r) {
        if (!r.ok) {
          t.disabled = false;
          toast('Belgilanmadi');
          return;
        }
        closeAll();
        toast('O‘qildi deb belgilandi ✓');
        APD = null;
        route();
      });
      return;
    }
    if (d.apdstart != null) {
      var k = d.kind || (S && S.kinds && S.kinds[d.apdstart]);
      if (k == 'haftalik' || k == 'modul') {
        apdStartAsk(d.apdstart, k);
        return;
      }
      apdStart(d.apdstart, t);
      return;
    }
    if (d.apdgo != null) {
      apdStart(d.apdgo, t);
      return;
    }
    if (d.apdlive != null) {
      var L = S && S.live;
      if (!L) return;
      mdl(
        '<h3>' +
          esc(L.title || 'Jonli quiz') +
          '</h3><p class="sub2">' +
          (L.mine == null
            ? 'Siz qatnashmadingiz'
            : 'Siz: ' + L.mine + '/' + L.total + (L.place ? ' · ' + L.place + '-o‘rin' : '')) +
          ' · ' +
          L.people +
          ' kishi</p>' +
          ((L.top || []).length
            ? '<div class="tl" style="margin-top:12px">' +
              L.top
                .map(function (r, i) {
                  return (
                    '<div class="tr' +
                    (r.me ? ' me' : '') +
                    '" style="grid-template-columns:26px 1fr auto"><span class="n">' +
                    (i + 1) +
                    '</span><b>' +
                    esc(r.name) +
                    '</b><em>' +
                    r.ok +
                    '/' +
                    L.total +
                    '</em></div>'
                  );
                })
                .join('') +
              '</div>'
            : '') +
          '<div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Yopish</button><a class="pill" href="https://t.me/aplushuquq_bot?startapp=dars">Savollarni ko‘rish</a></div>',
      );
      return;
    }
    if (d.apdpast != null) {
      var p = S && S.past[+d.apdpast];
      if (!p) return;
      mdl(
        '<h3>' +
          esc(p.label) +
          '</h3><p class="sub2">' +
          esc(p.topic || 'Dars') +
          '</p><div class="apd-sts" style="margin-top:12px">' +
          p.steps.map(apdStep).join('') +
          '</div><div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Yopish</button>' +
          (p.material_id ? '<button class="pill" data-apdpm="' + p.material_id + '">Material</button>' : '') +
          '</div>',
      );
      return;
    }
    if (d.apdpm != null) {
      t.disabled = true;
      ap('dars.material', { id: +d.apdpm }).then(function (r) {
        t.disabled = false;
        if (!r.ok) {
          toast('Material ochilmadi');
          return;
        }
        mdl(apdMatHtml(r));
      });
      return;
    }
    if (d.apdtmat != null) {
      var tm = APDT && APDT.materials[+d.apdtmat];
      if (tm) mdl(apdMatHtml(tm));
      return;
    }
    if (d.apdg != null) {
      APDJ.g = +d.apdg;
      APDJ.o = null;
      route();
      return;
    }
    if (d.apdo != null) {
      APDJ.o = d.apdo;
      route();
      return;
    }
    if (d.apdcopy != null) {
      var c = d.apdcopy.replace(/\s/g, '');
      (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(
        function () {
          toast('Karta raqami nusxalandi');
        },
        function () {
          toast(c);
        },
      );
      return;
    }
    if (d.apdpayme != null) {
      t.disabled = true;
      ap('dars.payme', { group: APDJ.g, option: APDJ.o }).then(function (r) {
        t.disabled = false;
        if (r.url) location.href = r.url;
        else toast('Payme hozir ishlamayapti — karta orqali to‘lang');
      });
      return;
    }
    if (d.apdsend != null) {
      var f = apdForm();
      if (f.full_name.length < 2) {
        toast('Ism-familiyangizni yozing');
        return;
      }
      if ($('apdphone') && f.phone.replace(/\D/g, '').length < 9) {
        toast('Telefon raqamini to‘g‘ri kiriting');
        return;
      }
      if (!APDJ.img) {
        toast('Avval chek rasmini tanlang');
        return;
      }
      t.disabled = true;
      t.textContent = 'Yuborilmoqda…';
      f.data = APDJ.img;
      ap('dars.join', f).then(function (r) {
        if (!r.ok) {
          t.disabled = false;
          t.textContent = 'Chekni yuborish';
          toast(r.message || 'Yuborilmadi');
          return;
        }
        APDJ.img = null;
        APD = null;
        mdlOk('Chek qabul qilindi', esc(r.message || ''));
        route();
      });
      return;
    }
  },
  true,
);
document.addEventListener(
  'click',
  function (e) {
    if (e.target.closest('[data-logout]')) {
      APD = null;
      APDT = null;
      APDTL = 0;
      APDJ = { g: null, o: null, img: null, n: null, p: '' };
      APDA = {};
    }
  },
  true,
);
