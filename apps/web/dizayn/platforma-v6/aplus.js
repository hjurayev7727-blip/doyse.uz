/* doyse.uz — A+ Sertifikat bo'limi (QURISH-REJA 2-bosqich, 75/100-qarorlar). Hamma amal: api web.aplus (DOYSE Worker → A+ /api/doyse).
   Variant (sinov imtihoni: taymer, navigatsiya, saqlash, yakun, ball/75), Blits, kunlik test, natija tahlili (topic_skill), guruhlar, Profil ID. */
var AP = null,
  APL = false,
  AT = null,
  ATI = 0,
  ATS = {},
  APT = null,
  APX = {}; // APX — 16-poll bento ma'lumotlari (st5.js)
function ap(x, o) {
  var b = { a: 'web.aplus', token: SES, x: x };
  for (var k in o || {}) b[k] = o[k];
  return api(b);
}
function apLoad(force) {
  if (!SES || (APL && !force)) return;
  APL = true;
  ap('home').then(function (r) {
    AP = r.ok ? r : { err: r.err || 'x' };
    if (/#\/(aplus|profil)/.test(location.hash) || location.hash == '' || location.hash == '#/') route();
  });
}
function hjno(n) {
  return n ? 'HJ-' + String(n).padStart(6, '0') : '';
}
V.aplus = function (a) {
  if (guest)
    return '<section class="aph gl"><span class="aplus">A+</span><h1>Milliy sertifikat tayyorlovi</h1><p>Variantlar, Blits, kunlik test va natija tahlili — saytda ham. Kirsangiz A+ dagi natija va Premium shu yerda.</p><div class="acts2" style="margin-top:16px"><button class="pill" data-login>Telegram bilan kirish</button><a class="ghost" style="color:#fff" href="https://t.me/aplushuquq_bot?startapp=doyse_sayt">A+ ilovasi</a></div></section>';
  if (a[1] == 'a' && a[2]) return attPage(a[2]);
  if (!AP) {
    apLoad();
    return '<div class="cd gl"><p class="sub2">A+ ma’lumotlari yuklanmoqda…</p></div>';
  }
  if (AP.err)
    return (
      '<section class="aph gl"><span class="aplus">A+</span><h1>Milliy sertifikat tayyorlovi</h1><p>' +
      (AP.err == 'off' ? 'Bo‘lim ulanmoqda.' : 'A+ bilan bog‘lanib bo‘lmadi.') +
      ' Hozircha A+ ilovasida ishlang.</p><div class="acts2" style="margin-top:16px"><a class="pill" href="https://t.me/aplushuquq_bot?startapp=doyse_sayt">A+ ilovasi</a><button class="ghost" style="color:#fff" data-apre>Qayta urinish</button></div></section>'
    );
  var done = {};
  (AP.mocks || []).forEach(function (m) {
    if (m.finished_at && m.scaled_score != null && !done.last) done.last = m;
  });
  var h =
    '<section class="aph gl"><span class="aplus">A+</span><h1>Milliy sertifikat tayyorlovi</h1><p>' +
    (AP.premium
      ? '⭐ Premium faol' + (AP.premium_until ? ' · ' + new Date(AP.premium_until).toLocaleDateString('uz') : '')
      : 'Bepul tarif: 1-variant, kuniga 1 Blits va kunlik test.') +
    (AP.profile_no ? ' · Profil ID <b style="color:var(--gold)">' + hjno(AP.profile_no) + '</b>' : '') +
    '</p>' +
    '<div class="acts2" style="margin-top:16px"><button class="pill" data-apgo="daily.start">📅 Kunlik test</button><button class="ghost" style="color:#fff" data-apgo="blitz.start">⚡ Blits · 10 savol</button>' +
    (AP.premium ? '' : '<a class="ghost" style="color:#fff" href="#/aplus/premium">Premium</a>') +
    '</div></section>' +
    bosh5();
  h +=
    '<div class="g2" style="margin-top:6px"><div><div class="hd"><h2>Variantlar</h2><span class="sub2">Rasmiy format · ball 75 dan</span></div><button class="ghost" style="min-height:40px;margin-bottom:12px" data-apgo="mock.random">Tasodifiy sinov' +
    (AP.premium ? '' : ' · Premium') +
    '</button><div class="vars">' +
    (AP.variants || [])
      .map(function (v) {
        var lock = !v.is_free && !AP.premium;
        return (
          '<div class="vr" ' +
          (lock ? 'data-aplock' : 'data-apvar="' + v.number + '"') +
          '><small>' +
          (lock ? '🔒 Premium' : 'Variant') +
          '</small><b>' +
          v.number +
          '</b><small>' +
          esc(v.title || '') +
          '</small></div>'
        );
      })
      .join('') +
    '</div>';
  var ms = (AP.mocks || []).filter(function (m) {
    return m.finished_at;
  });
  if (ms.length)
    h +=
      '<div class="hd"><h2>Natijalarim</h2></div><div class="cd gl"><div class="tl">' +
      ms
        .slice(0, 8)
        .map(function (m) {
          return (
            '<div class="tr" style="grid-template-columns:1fr auto;cursor:pointer" data-go="#/aplus/a/' +
            m.id +
            '"><div><b>' +
            new Date(m.finished_at).toLocaleDateString('uz') +
            (m.grade ? ' · ' + esc(m.grade) : '') +
            '</b><small>' +
            (m.correct_count || 0) +
            ' to‘g‘ri</small></div><em>' +
            Math.round(m.scaled_score) +
            ' / 75</em></div>'
          );
        })
        .join('') +
      '</div></div>';
  var open = (AP.mocks || []).filter(function (m) {
    return !m.finished_at && new Date(m.deadline_at) > new Date();
  })[0];
  if (open)
    h +=
      '<div class="cd gl" style="margin-top:14px"><b>Tugallanmagan sinov bor</b><p class="sub2" style="margin:4px 0 10px">Muddat: ' +
      new Date(open.deadline_at).toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' }) +
      '</p><button class="pill sm" data-go="#/aplus/a/' +
      open.id +
      '">Davom etish</button></div>';
  h += '</div><div style="display:grid;gap:16px;margin-top:30px">';
  if ((AP.skills || []).length)
    h +=
      '<div class="cd gl"><h2 style="font-size:20px;margin-bottom:10px">Zaif mavzular</h2><div class="tbars">' +
      AP.skills
        .slice(0, 6)
        .map(function (s) {
          var p = Math.round((s.correct / Math.max(s.answered, 1)) * 100);
          return (
            '<div>' +
            esc(s.title) +
            '<b style="text-align:right">' +
            p +
            '%</b><i><b style="width:' +
            p +
            '%;background:' +
            (p < 50 ? '#F0705E' : p < 75 ? '#E9B44C' : '#2BD4A4') +
            '"></b></i></div>'
          );
        })
        .join('') +
      '</div></div>';
  h +=
    '<div class="cd gl"><h2 style="font-size:20px;margin-bottom:8px">Guruhlarim</h2>' +
    ((AP.groups || []).length
      ? AP.groups
          .map(function (g) {
            return (
              '<div class="ch" style="margin-bottom:6px;grid-template-columns:1fr auto"><div><b>' +
              esc(g.name || 'Guruh') +
              '</b>' +
              (g.paid_until
                ? '<small class="sub2">to‘langan: ' + new Date(g.paid_until).toLocaleDateString('uz') + '</small>'
                : '') +
              '</div><a class="ghost" style="min-height:36px" href="https://t.me/aplushuquq_bot?startapp=dars">Dars</a></div>'
            );
          })
          .join('')
      : '<p class="sub2">Hali guruhda emassiz.</p>') +
    '<button class="ghost" style="margin-top:10px;min-height:40px" data-apgroups>Ochiq guruhlar</button></div></div></div>';
  return h;
};
/* ---------- urinish: sinov imtihoni yoki mashq (Blits/kunlik) ---------- */
function attPage(id) {
  if (!AT || AT.attempt.id != id) {
    AT = null;
    ap('attempt', { id: id }).then(function (r) {
      if (!r.ok) {
        toast('Urinish topilmadi');
        location.hash = '#/aplus';
        return;
      }
      AT = r;
      ATI = 0;
      ATS = {};
      (r.answers || []).forEach(function (x) {
        ATS[x.question_id] = x;
      });
      var qi = {};
      r.questions.forEach(function (q) {
        qi[q.id] = q;
      });
      var ids =
        r.attempt.plan && r.attempt.plan.length
          ? r.attempt.plan.map(function (p) {
              return p.q;
            })
          : r.attempt.question_ids;
      AT.list = ids
        .map(function (i) {
          return qi[i];
        })
        .filter(Boolean);
      if (!r.attempt.finished_at && r.attempt.mode != 'mock') {
        var i = AT.list.findIndex(function (q) {
          return !ATS[q.id];
        });
        ATI = i < 0 ? AT.list.length - 1 : i;
      }
      route();
    });
    return '<div class="cd gl"><p class="sub2">Yuklanmoqda…</p></div>';
  }
  var at = AT.attempt,
    mock = at.mode == 'mock' || at.mode == 'contest',
    fin = !!at.finished_at; // 16-poll: musobaqa ham sinovdek (javoblar oxirida)
  if (fin && (mock || ATI >= AT.list.length)) return attResult();
  var q = AT.list[ATI];
  if (!q) return attResult();
  var sv = ATS[q.id],
    resp = sv && sv.response,
    fb = !mock && sv && sv.fb;
  var ct = at.mode == 'contest' && !fin,
    sn = (AT.seen = AT.seen || {}),
    qx = ct && sn[q.id] > 1 && Date.now() > sn[q.id] + 12e4;
  if (ct && !sn[q.id]) {
    sn[q.id] = 1;
    ap('contest.seen', { attempt: at.id, q: q.id }).then(function (r) {
      sn[q.id] = (r && r.seen && Date.parse(r.seen)) || Date.now();
      if (AT && AT.attempt.id == at.id) route();
    });
  }
  var lab =
    at.mode == 'contest'
      ? 'Musobaqa'
      : mock
        ? 'Sinov imtihoni'
        : at.label == 'blitz'
          ? 'Blits'
          : at.mode == 'daily'
            ? 'Kunlik test'
            : 'Mashq';
  var h =
    '<div class="bc" style="margin-bottom:10px"><a href="#/aplus">A+ Sertifikat</a> / ' +
    lab +
    '</div><div class="av5"><div class="avq"><span class="tag" style="--c:#F5C451">' +
    (ATI + 1) +
    ' / ' +
    AT.list.length +
    '</span>' +
    (q.context ? '<p class="sub2" style="margin-top:10px;white-space:pre-line">' + esc(q.context) + '</p>' : '') +
    '<p class="qt">' +
    esc(q.stem) +
    '</p>' +
    qBody(q, resp, !!fb || fin || qx) +
    (qx ? '<p class="sub2" style="margin-top:10px">Bu savolning vaqti tugadi.</p>' : '') +
    (fb ? fbBox(q, fb) : '') +
    '<div style="display:flex;justify-content:space-between;gap:10px;margin-top:16px">' +
    (mock
      ? '<button class="ghost" data-apnav="' +
        (ATI - 1) +
        '"' +
        (ATI ? '' : ' disabled') +
        '>← Oldingi</button><button class="pill" data-apnav="' +
        (ATI + 1) +
        '">' +
        (ATI + 1 < AT.list.length ? 'Keyingi →' : 'Ko‘rib chiqish') +
        '</button>'
      : fb
        ? '<span></span><button class="pill" data-apnext>' +
          (ATI + 1 < AT.list.length ? 'Keyingi →' : 'Natija') +
          '</button>'
        : '<span></span><button class="pill" data-apsend>Javob berish</button>') +
    '</div></div>';
  if (mock)
    h +=
      '<div>' +
      (ct ? '<div class="timer5" style="margin-bottom:10px"><span>Savolga</span><b id="apq">…</b></div>' : '') +
      '<div class="timer5"><span>Qolgan vaqt</span><b id="apt">…</b></div><div class="cd"><div style="display:flex;justify-content:space-between;margin-bottom:10px"><b>Savollar</b><small class="sub2">' +
      Object.keys(ATS).length +
      ' / ' +
      AT.list.length +
      '</small></div><div class="nav90">' +
      AT.list
        .map(function (x, i) {
          return (
            '<button data-apnav="' +
            i +
            '" class="' +
            (i == ATI ? 'c' : '') +
            (ATS[x.id] ? ' a' : '') +
            '">' +
            (i + 1) +
            '</button>'
          );
        })
        .join('') +
      '</div><button class="pill" style="width:100%;margin-top:14px" data-apfin>Yakunlash</button></div></div>';
  else
    h +=
      '<div><div class="cd gl"><b>' +
      lab +
      '</b><p class="sub2" style="margin-top:6px">' +
      (at.label == 'blitz'
        ? '10 ta tezkor savol. Javobdan keyin izoh va manba.'
        : 'Javobdan keyin izoh va manba ko‘rinadi.') +
      '</p></div></div>';
  clearInterval(APT);
  if (mock && at.deadline_at)
    APT = setInterval(function () {
      var e = $('apt');
      if (!e) {
        clearInterval(APT);
        return;
      }
      var s = Math.max(0, Math.round((new Date(at.deadline_at) - new Date()) / 1000));
      e.textContent =
        Math.floor(s / 3600) +
        ':' +
        String(Math.floor(s / 60) % 60).padStart(2, '0') +
        ':' +
        String(s % 60).padStart(2, '0');
      if (!s) {
        clearInterval(APT);
        apFinish();
        return;
      }
      var eq = $('apq'),
        t0 = AT && AT.seen && AT.seen[q.id];
      if (eq && t0 > 1) {
        var l = Math.max(0, Math.round((t0 + 12e4 - Date.now()) / 1000));
        eq.textContent = Math.floor(l / 60) + ':' + String(l % 60).padStart(2, '0');
        if (!l && !qx) {
          if (ATI + 1 < AT.list.length) ATI++;
          route();
        }
      }
    }, 1000);
  return h + '</div>';
}
function qBody(q, r, lock) {
  var p = q.payload || {},
    t = q.type,
    dis = lock ? ' disabled' : '';
  if (t == 'single' || t == 'fill_blank' || t == 'case' || t == 'multi') {
    var multi = t == 'multi',
      sel = multi ? (r && r.indexes) || [] : r && r.index != null ? [r.index] : [];
    return (
      (p.statements && p.statements.length
        ? '<ol class="apst" style="margin:-6px 0 14px 18px;padding:0">' +
          p.statements
            .map(function (s) {
              return (
                '<li style="list-style:' +
                (/^\s*\d+\)/.test(s) ? 'none;margin-left:-18px' : 'decimal') +
                ';padding:6px 0 6px 4px;color:var(--t1)">' +
                esc(s) +
                '</li>'
              );
            })
            .join('') +
          '</ol>'
        : '') +
      '<div class="ao">' +
      (p.options || [])
        .map(function (o, j) {
          return (
            '<button data-apo="' +
            j +
            '" data-multi="' +
            (multi ? 1 : 0) +
            '" class="' +
            (sel.indexOf(j) >= 0 ? 'sel' : '') +
            '"' +
            dis +
            '><i>' +
            (multi ? (sel.indexOf(j) >= 0 ? '✓' : '') : 'ABCDEFGH'[j]) +
            '</i>' +
            esc(o) +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      (multi ? '<p class="sub2" style="margin-top:8px">Bir nechta javob tanlanadi.</p>' : '')
    );
  }
  if (t == 'matching') {
    var m =
      (r && r.map) ||
      p.left.map(function () {
        return -1;
      });
    return (
      '<div class="ao">' +
      p.left
        .map(function (l, i) {
          return (
            '<div class="ch" style="grid-template-columns:1fr auto;gap:10px"><b style="font-weight:700">' +
            esc(l) +
            '</b><button class="ghost" style="min-height:38px;max-width:260px;text-align:left" data-apm="' +
            i +
            '"' +
            dis +
            '>' +
            (m[i] >= 0 ? esc(p.right[m[i]]) : 'Tanlang ▾') +
            '</button></div>'
          );
        })
        .join('') +
      '</div><p class="sub2" style="margin-top:8px">Tugmani bosib mos javobni almashtiring.</p>'
    );
  }
  if (t == 'ordering') {
    var o =
      (r && r.order) ||
      p.items.map(function (_, i) {
        return i;
      });
    return (
      '<div class="ao">' +
      o
        .map(function (k, i) {
          return (
            '<div class="ch" style="grid-template-columns:32px 1fr auto"><span class="n4" style="width:30px;height:30px;font-size:13px">' +
            (i + 1) +
            '</span><b style="font-weight:700">' +
            esc(p.items[k]) +
            '</b><span><button class="ghost" style="min-height:32px;padding:0 10px" data-apu="' +
            i +
            '"' +
            dis +
            '>↑</button><button class="ghost" style="min-height:32px;padding:0 10px" data-apd="' +
            i +
            '"' +
            dis +
            '>↓</button></span></div>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  return (
    '<textarea id="apopen" maxlength="300" rows="3" style="width:100%;padding:12px;border-radius:12px;background:var(--s2);color:var(--tx);border:0;box-shadow:inset 0 0 0 1px var(--glb);font:inherit"' +
    dis +
    '>' +
    esc((r && r.text) || '') +
    '</textarea>'
  );
}
function ansText(q, a) {
  var p = q.payload || {};
  if (!a) return '';
  if (a.index != null) return (p.options || [])[a.index];
  if (a.indexes)
    return a.indexes
      .map(function (i) {
        return p.options[i];
      })
      .join('; ');
  if (a.map)
    return p.left
      .map(function (l, i) {
        return l + ' → ' + (p.right[a.map[i]] || '');
      })
      .join('; ');
  if (a.order)
    return a.order
      .map(function (i) {
        return p.items[i];
      })
      .join(' → ');
  return a.show || '';
}
function fbBox(q, f) {
  return (
    '<div class="ex" style="margin-top:14px"><div><b>' +
    (f.correct ? 'To‘g‘ri!' : 'Noto‘g‘ri.') +
    '</b>' +
    (f.correct ? '' : '<p>To‘g‘ri javob: ' + esc(ansText(q, f.answer)) + '</p>') +
    (f.explanation ? '<p>' + esc(f.explanation) + '</p>' : '') +
    (f.sourceNote ? '<cite>📚 ' + esc(f.sourceNote) + '</cite>' : '') +
    '</div></div>' +
    fbAct5(q, f)
  );
}
function curResp() {
  var q = AT.list[ATI],
    sv = ATS[q.id] || {},
    r = sv.response;
  if (q.type == 'open') {
    var t = ($('apopen') || {}).value || '';
    return t.trim() ? { text: t.trim() } : null;
  }
  if (q.type == 'ordering')
    return (
      r || {
        order: q.payload.items.map(function (_, i) {
          return i;
        }),
      }
    );
  return r || null;
}
function setResp(r, save) {
  var q = AT.list[ATI];
  ATS[q.id] = Object.assign({}, ATS[q.id] || {}, { question_id: q.id, response: r });
  if (save && (AT.attempt.mode == 'mock' || AT.attempt.mode == 'contest'))
    ap(AT.attempt.mode == 'contest' ? 'contest.save' : 'mock.save', {
      attempt: AT.attempt.id,
      q: q.id,
      response: r,
    }).then(function (x) {
      if (!x.ok && x.reason)
        toast(x.reason == 'expired' || x.reason == 'locked' ? 'Vaqt tugadi' : 'Saqlanmadi: ' + x.reason);
    });
  route();
}
function apFinish() {
  var md = AT.attempt.mode;
  if (md == 'contest') {
    ap('contest.finish', { attempt: AT.attempt.id }).then(function () {
      AT = null;
      APX = {};
      location.hash = '#/aplus/musobaqa';
    });
    return;
  }
  ap(md == 'mock' ? 'mock.finish' : 'finish', { attempt: AT.attempt.id }).then(function () {
    var id = AT.attempt.id;
    AT = null;
    APL = false;
    APX = {};
    apLoad(true);
    location.hash = '#/aplus/a/' + id;
    route();
  });
}
function attResult() {
  var at = AT.attempt,
    mock = at.mode == 'mock',
    n = AT.list.length,
    c =
      at.correct_count != null
        ? at.correct_count
        : Object.keys(ATS).filter(function (k) {
            return ATS[k].is_correct || (ATS[k].fb && ATS[k].fb.correct);
          }).length;
  if (!at.finished_at) {
    apFinish();
    return '<div class="cd gl"><p class="sub2">Natija hisoblanmoqda…</p></div>';
  }
  var bd = (at.breakdown && at.breakdown.byDoc) || [];
  return (
    '<div class="bc" style="margin-bottom:10px"><a href="#/aplus">A+ Sertifikat</a> / Natija</div><section class="aph"><span class="aplus">A+</span><h1>' +
    (mock ? Math.round(at.scaled_score || 0) + ' / 75' : c + ' / ' + n) +
    '</h1><p>' +
    (mock
      ? (at.grade ? 'Daraja: ' + esc(at.grade) + ' · ' : '') + (at.correct_count || 0) + ' ta to‘g‘ri'
      : 'To‘g‘ri javoblar') +
    '</p><div class="acts2" style="margin-top:14px"><button class="pill" data-go="#/aplus">A+ bo‘limi</button><button class="ghost" style="color:#fff" data-go="#/fanlar">Zaif mavzuni o‘rganish</button></div></section>' +
    (bd.length
      ? '<div class="cd gl" style="margin-top:16px"><h2 style="font-size:22px;margin-bottom:12px">Hujjatlar bo‘yicha</h2><div class="tbars">' +
        bd
          .map(function (d) {
            var p = Math.round((d.earned / Math.max(d.max, 1)) * 100);
            return (
              '<div>' +
              esc(d.title || d.doc) +
              '<b style="text-align:right">' +
              p +
              '%</b><i><b style="width:' +
              p +
              '%;background:' +
              (p < 50 ? '#F0705E' : p < 75 ? '#E9B44C' : '#2BD4A4') +
              '"></b></i></div>'
            );
          })
          .join('') +
        '</div></div>'
      : '')
  );
}
/* ---------- bosishlar ---------- */
document.addEventListener(
  'click',
  function (e) {
    var t = e.target.closest(
      '[data-apgo],[data-apvar],[data-aplock],[data-apre],[data-apgroups],[data-apo],[data-apm],[data-apu],[data-apd],[data-apnav],[data-apsend],[data-apnext],[data-apfin]',
    );
    if (!t || t.disabled) return;
    e.stopPropagation();
    var d = t.dataset;
    if (d.apre != null) {
      AP = null;
      APL = false;
      route();
      return;
    }
    if (d.aplock != null) {
      mdl(
        '<h3>Premium variant</h3><p class="sub2">Bu variant Premium bilan ochiladi. Bitta Premium — A+ va DOYSE fanlari birga.</p><div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Yopish</button><a class="pill" href="#/aplus/premium" data-x>Premium</a></div>',
      );
      return;
    }
    if (d.apgo || d.apvar) {
      t.disabled = true;
      var x = d.apvar ? ap('mock.start', { variant: +d.apvar }) : ap(d.apgo);
      x.then(function (r) {
        t.disabled = false;
        var id = r.id || (r.ok && r.id);
        if (r.ok && id) {
          AT = null;
          location.hash = '#/aplus/a/' + id;
          return;
        }
        if (r.reason == 'premium') {
          tarifM('premium');
          return;
        }
        toast(
          r.reason == 'limit'
            ? 'Bugungi bepul limit tugadi — Premium yoki ertaga'
            : r.reason == 'no_questions'
              ? 'Bugungi test hali tayyor emas'
              : 'Boshlab bo‘lmadi',
        );
      });
      return;
    }
    if (d.apgroups != null) {
      ap('groups.open').then(function (r) {
        mdl(
          '<h3>Ochiq guruhlar</h3><p class="sub2">Qo‘shilish va to‘lov A+ ilovasida (avvalgidek).</p><div style="display:grid;gap:8px;margin-top:12px">' +
            ((r.list || [])
              .map(function (g) {
                return (
                  '<div class="ch" style="grid-template-columns:1fr auto"><div><b>' +
                  esc(g.name) +
                  '</b><small class="sub2">' +
                  esc(g.teacher_name || '') +
                  ' · ' +
                  g.members +
                  ' a’zo</small></div><a class="pill sm" href="https://t.me/aplushuquq_bot?startapp=dars">Qo‘shilish</a></div>'
                );
              })
              .join('') || '<p class="sub2">Hozir ochiq guruh yo‘q.</p>') +
            '</div>',
        );
      });
      return;
    }
    var q = AT && AT.list[ATI];
    if (!q) return;
    var r = (ATS[q.id] || {}).response;
    if (d.apo != null) {
      var j = +d.apo;
      if (d.multi == '1') {
        var s = ((r && r.indexes) || []).slice(),
          k = s.indexOf(j);
        k < 0 ? s.push(j) : s.splice(k, 1);
        setResp({ indexes: s.sort() }, true);
      } else setResp({ index: j }, true);
      return;
    }
    if (d.apm != null) {
      var m = (
          (r && r.map) ||
          q.payload.left.map(function () {
            return -1;
          })
        ).slice(),
        i = +d.apm;
      m[i] = m[i] + 1 >= q.payload.right.length ? -1 : m[i] + 1;
      setResp({ map: m }, true);
      return;
    }
    if (d.apu != null || d.apd != null) {
      var o = (
          (r && r.order) ||
          q.payload.items.map(function (_, i) {
            return i;
          })
        ).slice(),
        a2 = +(d.apu != null ? d.apu : d.apd),
        b2 = d.apu != null ? a2 - 1 : a2 + 1;
      if (b2 < 0 || b2 >= o.length) return;
      var tmp = o[a2];
      o[a2] = o[b2];
      o[b2] = tmp;
      setResp({ order: o }, true);
      return;
    }
    if (d.apnav != null) {
      if (q.type == 'open') {
        var tx = curResp();
        if (tx) setResp(tx, true);
      }
      var n = +d.apnav;
      if (n >= AT.list.length) {
        mdl(
          '<h3>Yakunlaysizmi?</h3><p class="sub2">' +
            Object.keys(ATS).length +
            ' / ' +
            AT.list.length +
            ' savolga javob berildi.</p><div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Qaytish</button><button class="pill" data-apfin>Yakunlash</button></div>',
        );
        return;
      }
      if (n >= 0) {
        ATI = n;
        route();
        scrollTo(0, 0);
      }
      return;
    }
    if (d.apfin != null) {
      closeAll();
      apFinish();
      return;
    }
    if (d.apsend != null) {
      var rs = curResp();
      if (!rs) {
        toast('Avval javobni tanlang');
        return;
      }
      t.disabled = true;
      ap('answer', { attempt: AT.attempt.id, q: q.id, response: rs, ms: 5000 }).then(function (x) {
        if (!x.ok) {
          toast(
            x.reason == 'limit'
              ? 'Bugungi bepul limit tugadi'
              : x.reason == 'duplicate'
                ? 'Bu savolga javob berilgan'
                : 'Yuborilmadi',
          );
          t.disabled = false;
          if (x.reason == 'duplicate') {
            ATI++;
            route();
          }
          return;
        }
        ATS[q.id] = { question_id: q.id, response: rs, fb: x, is_correct: x.correct };
        if (x.correct) {
          S.ok();
          var rr = t.getBoundingClientRect();
          flyCoin(rr.left + rr.width / 2, rr.top);
        } else S.no();
        route();
      });
      return;
    }
    if (d.apnext != null) {
      ATI++;
      if (ATI >= AT.list.length) {
        apFinish();
        return;
      }
      route();
      scrollTo(0, 0);
    }
  },
  true,
);
/* Profilda Profil ID */
document.addEventListener(
  'click',
  function (e) {
    if (e.target.closest('[data-logout]')) {
      AP = null;
      APL = false;
      AT = null;
    }
  },
  true,
);
