/* 17.11 CSP: shtab.html dagi inline skript shu faylga ko'chdi (script-src 'unsafe-inline'siz) */
const LS = DKM ? 'dyD_' : 'dyT_'; // doska rejimi — alohida xotira (shu brauzerdagi shtab kirishiga tegmaydi)
function sv(k, v) {
  try {
    localStorage.setItem(LS + k, JSON.stringify(v));
  } catch (e) {}
}
function ld(k, d) {
  try {
    const v = localStorage.getItem(LS + k);
    return v ? JSON.parse(v) : d;
  } catch (e) {
    return d;
  }
}
const $ = id => document.getElementById(id);

/* ---------- Kirish (parol → 12 soatlik token; parol brauzerda saqlanmaydi) ---------- */
try {
  localStorage.removeItem('dyT_pin');
} catch (e) {}
// v20: ROLE — 'a' admin, 't' seminarchi ustoz (faqat o'z guruhlari; Lidlar, Server, parol, to'lov, savol muharriri yo'q)
let ROLE = 'a',
  TNAME = '';
function applyRole() {
  document.body.classList.toggle('roleT', ROLE === 't');
  const h = $('roleTag');
  if (h) {
    h.textContent = ROLE === 't' ? '🧑‍🏫 ' + TNAME : '';
    h.classList.toggle('hide', ROLE !== 't');
  }
}
let TOK = (() => {
  const t = ld('tok', null);
  return t && t.exp > Date.now() ? t.t : '';
})();
let GATE = 'login';
function gateMode(m, msg) {
  GATE = m;
  $('forgotL').style.display = m === 'setup' ? 'none' : 'block';
  $('pinGate').style.display = 'flex';
  $('setupKey').classList.toggle('hide', m !== 'setup');
  $('pinIn2').classList.toggle('hide', m !== 'setup');
  $('pinIn').placeholder = m === 'setup' ? 'Yangi parol (kamida 8 belgi)' : 'Parol';
  $('pinBtn').textContent = m === 'setup' ? "Parolni o'rnatish" : 'Kirish';
  $('pinHint').textContent =
    msg ||
    (m === 'setup' ? "Birinchi o'rnatish: sozlash kaliti va yangi parolni kiriting." : 'Shtab parolini kiriting');
}
async function adm(obj, noRetry, ms) {
  const r = await api(Object.assign({ tok: TOK }, obj), ms || 12000, 0, !!noRetry);
  if (r && r.err === 'auth') {
    TOK = '';
    sv('tok', null);
    if (DKM) {
      dkUp({ e: 'auth' });
      throw new Error('auth');
    }
    gateMode('login', 'Sessiya muddati tugadi — qayta kiring.');
    throw new Error('auth');
  }
  return r;
}
/* v10: Telegram Mini App — o'qituvchi akkaunti: birinchi marta parol bilan bog'lanadi, keyin parolsiz */
let TG_INIT = '';
// tezlik-v6: telegram-web-app.js 3 s ichida yuklanmasa — ilova usiz davom etadi
function loadTgJs() {
  return new Promise(r => {
    if (window.Telegram && Telegram.WebApp) return r(true);
    setTimeout(() => r(!!(window.Telegram && Telegram.WebApp)), 3000);
    const s = document.createElement('script');
    s.src = 'https://telegram.org/js/telegram-web-app.js';
    s.onload = () => r(!!(window.Telegram && Telegram.WebApp));
    s.onerror = () => r(false);
    document.head.appendChild(s);
  });
}
async function tgAdminLogin() {
  if (!/tgWebAppData=/.test(location.hash) || !(await loadTgJs())) return false;
  const W = Telegram.WebApp;
  try {
    W.ready();
    W.expand();
    W.setHeaderColor('#100f0e');
    if (['tdesktop', 'macos'].includes(W.platform) && W.requestFullscreen && W.isVersionAtLeast('8.0'))
      W.requestFullscreen();
  } catch (e) {} // v23: kompyuterda (Telegram Desktop) — to'liq ekran, parolsiz
  if (!W.initData) return false;
  let r;
  try {
    r = await api({ a: 'tg.alogin', init: W.initData });
  } catch (e) {
    return false;
  }
  if (r && r.tok) {
    TOK = r.tok;
    sv('tok', { t: r.tok, exp: r.exp });
    return 'ok';
  }
  if (r && r.err === 'needpw') {
    TG_INIT = W.initData;
    gateMode(
      'login',
      'Telegram akkauntingizni shtabga bog‘lash uchun parolni bir marta kiriting. Keyin parolsiz ochiladi.',
    );
    return 'pw';
  }
  if (r && r.err === 'noadmin') {
    gateMode('login', 'Bu akkaunt shtab admini emas. Admin paroli bilan kiring.');
    return 'pw';
  }
  if (r && r.err === 'noteacher') {
    location.replace('talaba' + location.hash);
    return 'stop';
  } // v22: talaba — o'z ilovasiga (parol oynasi ko'rsatilmaydi)
  return false;
}
async function pinInit() {
  if (DKM) return dkBoot();
  if (/tgWebAppData=/.test(location.hash) && window.innerWidth < 760) {
    let w = 0;
    try {
      w = sessionStorage.getItem('dyWide');
    } catch (e) {}
    if (!w) {
      location.replace('panel' + location.hash);
      return;
    }
  } // v22: telefonda — panel (keng shtab — paneldan «🖥 Keng shtab»)
  if (!TOK) {
    const tg = await tgAdminLogin();
    if (tg === 'pw' || tg === 'stop') return;
  }
  if (TOK) {
    try {
      await afterLogin();
      return;
    } catch (e) {
      if (e.message === 'auth') return;
    }
  }
  try {
    const r = await api({ a: 'init' });
    if (!r.set) {
      if (r.setup) gateMode('setup');
      else gateMode('login', 'Server hali sozlanmagan (parol o‘rnatilmagan). Administratorga murojaat qiling.');
    } else gateMode('login');
  } catch (e) {
    $('pinHint').textContent = "Server uyg'onmoqda… qayta urinilmoqda";
    setTimeout(pinInit, 4000);
  }
}
function showRC(rc) {
  if (!rc) return Promise.resolve();
  return uiInfo(
    '🔑 Tiklash kodi',
    '<div style="font-size:26px;font-weight:900;letter-spacing:4px;color:var(--gold);text-align:center;margin:12px 0;font-family:monospace">' +
      esc(rc) +
      '</div>Bu kodni yozib yoki rasmga olib qo‘ying. Parolni unutsangiz faqat shu kod bilan tiklaysiz. Kod qayta ko‘rsatilmaydi.<div style="text-align:center;margin-top:10px"><button class="pill" data-act="copyBtn(this,\'' +
      rc +
      '\')">📋 Nusxalash</button></div>',
  );
}
async function pinForgot() {
  const v = await uiAsk({
    title: 'Parolni tiklash',
    text: 'Parol o‘rnatilganda berilgan tiklash kodini kiriting (masalan ABCD-EFGH-JKLM).',
    ok: 'Tiklash',
    fields: [
      { id: 'rc', label: 'Tiklash kodi', max: 20 },
      { id: 'p1', label: 'Yangi parol (kamida 8 belgi)', type: 'password', ac: 'new-password' },
      { id: 'p2', label: 'Yangi parolni takrorlang', type: 'password', ac: 'new-password' },
    ],
    check: v =>
      !v.rc.trim()
        ? 'Tiklash kodini kiriting'
        : v.p1.length < 8
          ? 'Parol kamida 8 belgi bo‘lishi kerak'
          : v.p1 !== v.p2
            ? 'Parollar mos emas'
            : '',
  });
  if (!v) return;
  try {
    const r = await api({ a: 'recover', rc: v.rc, pw: v.p1 });
    if (r.err === 'locked') {
      uiInfo('Blok', 'Juda ko‘p xato urinish. ' + waitTxt(r.wait) + ' kuting.');
      return;
    }
    if (r.err === 'rc') {
      uiInfo('Xato', 'Tiklash kodi noto‘g‘ri' + (r.left != null ? ' (yana ' + r.left + ' urinish)' : '') + '.');
      return;
    }
    if (!r.tok) {
      uiInfo('Xato', 'Tiklab bo‘lmadi: ' + esc(r.err || ''));
      return;
    }
    TOK = r.tok;
    sv('tok', { t: r.tok, exp: r.exp });
    await showRC(r.rc);
    await afterLogin();
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Serverga ulanib bo‘lmadi.');
  }
}
function waitTxt(ms) {
  return Math.ceil(ms / 60000) + ' daqiqa';
}
async function pinSubmit() {
  const v = $('pinIn').value;
  if (v.length < 8) {
    $('pinErr').textContent = "Parol kamida 8 belgi bo'lishi kerak";
    return;
  }
  $('pinErr').textContent = 'Tekshirilmoqda…';
  try {
    let r;
    if (GATE === 'setup') {
      if (v !== $('pinIn2').value) {
        $('pinErr').textContent = 'Parollar mos emas';
        return;
      }
      r = await api({ a: 'setup', key: $('setupKey').value.trim(), pw: v });
    } else r = await api(TG_INIT ? { a: 'tg.alogin', init: TG_INIT, pw: v } : { a: 'login', pw: v });
    if (r.err === 'locked') {
      $('pinErr').textContent = "Juda ko'p xato urinish. Kirish " + waitTxt(r.wait) + ' ga bloklandi.';
      return;
    }
    if (r.err === 'pw') {
      $('pinErr').textContent = "Parol noto'g'ri" + (r.left != null ? ' (yana ' + r.left + ' urinish)' : '');
      return;
    }
    if (r.err === 'key') {
      $('pinErr').textContent = "Sozlash kaliti noto'g'ri";
      return;
    }
    if (r.err === 'tgonly') {
      $('pinErr').textContent = 'Admin faqat Telegram orqali kiradi — shtabni botdan oching';
      return;
    }
    if (r.err === 'already') {
      gateMode('login');
      $('pinErr').textContent = "Parol allaqachon o'rnatilgan";
      return;
    }
    if (!r.tok) {
      $('pinErr').textContent = 'Xato: ' + (r.err || "noma'lum");
      return;
    }
    TOK = r.tok;
    sv('tok', { t: r.tok, exp: r.exp });
    $('pinIn').value = '';
    $('pinIn2').value = '';
    $('setupKey').value = '';
    if (r.rc) await showRC(r.rc);
    $('pinErr').textContent = "Ma'lumotlar yuklanmoqda…";
    await afterLogin();
  } catch (e) {
    if (e.message !== 'auth' && e.message !== 'load') $('pinErr').textContent = 'Aloqa xatosi — qayta bosing';
  }
}
$('pinIn').onkeydown = e => {
  if (e.key === 'Enter') pinSubmit();
};
document.addEventListener('keydown', e => {
  const t = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && t && t.getAttribute && t.getAttribute('role') === 'button') {
    e.preventDefault();
    t.click();
  }
});
$('pinIn2').onkeydown = e => {
  if (e.key === 'Enter') pinSubmit();
};
let READY = false;
/* v6.5b: kirishda «Ma'lumotlar yuklanmoqda…» da qotib qolish tuzatildi.
   Sabab: savollar banki (570 savol + dalillar, katta javob) 12 s ichida serverdan kelmasa bekor qilinib,
   4 marta qaytadan boshlanardi (~1 daqiqa). Endi: uzoqroq kutish, jarayon ko'rsatkichi, bank shu tab
   sessiyasida saqlanadi (F5 dan keyin darrov ochiladi), xatoda aniq xabar. */
function bankCacheGet() {
  try {
    const x = JSON.parse(sessionStorage.getItem('dy_bank9') || 'null');
    if (x && x.t && Date.now() - x.t < 6 * 3600e3 && x.b && x.b.bank) return x.b;
  } catch (e) {}
  return null;
}
function bankCacheSet(b) {
  try {
    sessionStorage.setItem('dy_bank9', JSON.stringify({ t: Date.now(), b }));
  } catch (e) {}
}
async function afterLogin() {
  const t0 = Date.now();
  let cOk = false,
    bOk = false;
  const info = () => {
    const el = $('pinErr');
    if (el && $('pinGate').style.display !== 'none')
      el.textContent =
        "Ma'lumotlar yuklanmoqda… " +
        Math.round((Date.now() - t0) / 1000) +
        ' s · sozlamalar ' +
        (cOk ? '✓' : '…') +
        ' · savollar banki ' +
        (bOk ? '✓' : '…');
  };
  const iv = setInterval(info, 1000);
  info();
  const cached = bankCacheGet();
  try {
    const [c, b] = await Promise.all([
      adm({ a: 'cfg' }, false, 30000).then(r => {
        cOk = !!(r && r.ok);
        info();
        return r;
      }),
      cached
        ? Promise.resolve(cached)
        : adm({ a: 'bank.all' }, false, 90000).then(r => {
            bOk = !!(r && r.ok);
            if (bOk) bankCacheSet(r);
            info();
            return r;
          }),
    ]);
    if (cached) bOk = true;
    if (!c || !c.ok || !b || !b.ok) throw new Error('load');
    var C_ = c,
      B_ = b;
  } catch (e) {
    clearInterval(iv);
    if (e.message === 'auth') throw e;
    const el = $('pinErr');
    if (el)
      el.textContent =
        '⚠ Server javob bermadi (' + Math.round((Date.now() - t0) / 1000) + ' s). «Kirish» tugmasini qayta bosing.';
    throw new Error('load');
  }
  clearInterval(iv);
  const c = C_,
    b = B_;
  try {
    const w = await adm({ a: 'whoami' });
    if (w && w.ok) {
      ROLE = w.role;
      TNAME = w.name || '';
      applyRole();
    }
  } catch (e) {}
  try {
    const t = sessionStorage.getItem('dyTab');
    if (t) {
      sessionStorage.removeItem('dyTab');
      setTimeout(() => tab(t), 300);
    }
    if (sessionStorage.getItem('dyWide') && /tgWebAppData=/.test(location.hash)) {
      const b = document.createElement('div');
      b.textContent = '‹ Panel';
      b.style.cssText =
        'position:fixed;left:10px;top:10px;z-index:140;background:#1f1e1b;color:#fff;font:800 13px Inter,system-ui;padding:7px 12px;border-radius:99px;cursor:pointer';
      b.onclick = () => {
        try {
          sessionStorage.removeItem('dyWide');
        } catch (e) {}
        location.href = 'panel' + location.hash;
      };
      document.body.appendChild(b);
    }
  } catch (e) {} // v22: paneldan kelganda
  try {
    mBarInit();
    mBarOn('ses');
    if (ROLE !== 't')
      adm({ a: 'qr.list' })
        .then(r => {
          if (r && r.ok) s21Badge(r.open);
        })
        .catch(() => {});
  } catch (e) {} // v21: telefon menyusi + shikoyatlar soni
  loadBank(b.bank);
  evLoad(Object.values(b.ev || {}));
  applyCfg(c.groups);
  $('pinGate').style.display = 'none';
  $('pinErr').textContent = '';
  if (!READY) {
    READY = true;
    initSetup();
    resumeSes();
    pullArch(true).then(() => markDone());
  }
}
async function logout() {
  if (!(await uiConfirm('Chiqish', 'Shtabdan chiqasizmi?', 'Chiqish'))) return;
  twsStop();
  try {
    await adm({ a: 'logout' });
  } catch (e) {}
  TOK = '';
  sv('tok', null);
  location.reload();
}
async function changePin() {
  const v = await uiAsk({
    title: 'Parolni o‘zgartirish',
    text: 'Yangi parolni hech kimga aytmang. Boshqa qurilmalardagi kirishlar bekor qilinadi.',
    ok: 'O‘zgartirish',
    fields: [
      { id: 'old', label: 'Joriy parol', type: 'password', ac: 'current-password' },
      { id: 'p1', label: 'Yangi parol (kamida 8 belgi)', type: 'password', ac: 'new-password' },
      { id: 'p2', label: 'Yangi parolni takrorlang', type: 'password', ac: 'new-password' },
    ],
    check: v =>
      !v.old
        ? 'Joriy parolni kiriting'
        : v.p1.length < 8
          ? 'Parol kamida 8 belgi bo‘lishi kerak'
          : v.p1 !== v.p2
            ? 'Parollar mos emas'
            : '',
  });
  if (!v) return;
  try {
    const r = await adm({ a: 'chpw', old: v.old, pw: v.p1 });
    if (r.tok) {
      TOK = r.tok;
      sv('tok', { t: r.tok, exp: r.exp });
      await uiInfo('✅ Parol yangilandi', 'Boshqa qurilmalardagi kirishlar bekor qilindi.');
      await showRC(r.rc);
    } else
      uiInfo(
        'Xato',
        r.err === 'pw'
          ? 'Joriy parol noto‘g‘ri.'
          : r.err === 'locked'
            ? 'Juda ko‘p xato urinish. ' + waitTxt(r.wait) + ' kuting.'
            : 'O‘zgartirib bo‘lmadi: ' + esc(r.err || ''),
      );
  } catch (e) {
    if (e.message !== 'auth') uiInfo('Aloqa xatosi', 'Server bilan aloqa xatosi.');
  }
}
const TEAMCOL = ['#c7c5bf', '#3ddc97', '#e8b84b', '#aba79e', '#ff9e64', '#ff6b7a', '#a7a39a', '#9ece6a'];

/* ---------- guruh modeli (manba — server) ---------- */
// GR: {'105':{teams:[...],open:['m01','ev:m01e2',...],cum:{team:pts},hist:[],seq,envDone}}
const GR = {};
GROUPS.forEach(g => {
  GR[g] = { teams: DEFAULT_TEAMS.slice(), orig: DEFAULT_TEAMS.slice(), open: [], cum: {}, hist: [], seq: 0 };
});
function applyCfg(groups) {
  // v10: guruhlar ro'yxati serverdan (shtabdan qo'shiladi)
  const keys = Object.keys(groups || {});
  if (keys.length) {
    GROUPS.splice(0, GROUPS.length, ...keys);
    if (!GROUPS.includes(selGr)) selGr = GROUPS[0];
    if (!GROUPS.includes(ligaG)) ligaG = GROUPS[0];
  }
  GROUPS.forEach(g => {
    const x = groups[g];
    if (!x) return;
    const env = (GR[g] || {}).envDone;
    const keepEdit = GR[g] && (TSAVING[g] || TDIRTY[g]); // tahrirlanayotgan jamoa nomlari ustidan yozilmaydi
    GR[g] = {
      free: x.free,
      ponly: x.ponly === true,
      masof: x.masof === true,
      teams: keepEdit ? GR[g].teams : x.teams,
      orig: keepEdit ? GR[g].orig : x.teams.slice(),
      open: x.open,
      ren: x.ren || {},
      live: x.live || null,
      cum: (x.liga || {}).cum || {},
      hist: (x.liga || {}).hist || [],
      seq: (x.liga || {}).seq || 0,
      rosterText: x.rosterText || '',
      rosterList: x.rosterList || [],
      envDone: ld('env_' + g, env || ''),
    };
  });
}
function normNm(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}
function saveGR() {
  GROUPS.forEach(g => {
    if (GR[g] && GR[g].envDone) sv('env_' + g, GR[g].envDone);
  });
}
// v9: liga o'zgarishlari — serverda qo'shiladi (delta), javobdagi yangi holat qabul qilinadi
async function ligaAdd(g, delta, hist) {
  try {
    const r = await adm({ a: 'liga.add', gr: g, delta, hist });
    if (r && r.ok) {
      GR[g].cum = r.cum;
      GR[g].hist = r.hist;
      GR[g].seq = r.seq;
      return true;
    }
  } catch (e) {}
  uiInfo('⚠ Liga saqlanmadi', 'Server bilan aloqa yo‘q. Qayta urinib ko‘ring.');
  return false;
}
async function ligaSetAll(g) {
  try {
    const r = await adm({ a: 'liga.set', gr: g, cum: GR[g].cum, hist: GR[g].hist });
    if (r && r.ok) {
      GR[g].cum = r.cum;
      GR[g].seq = r.seq;
      return true;
    }
  } catch (e) {}
  return false;
}
async function pullLiga(g) {
  try {
    const c = await adm({ a: 'cfg' });
    applyCfg(c.groups);
  } catch (e) {}
}
/* Ochiq ro'yxatni serverga yozish (missiyalar va dalillar) */
async function setOpen(g, list) {
  try {
    const r = await adm({ a: 'open.set', gr: g, open: list });
    if (r.ok) {
      GR[g].open = r.open;
      return true;
    }
  } catch (e) {}
  return false;
}
function appBase() {
  return location.origin + location.pathname.replace(/[^/]*$/, '');
}

/* ---------- tablar ---------- */
function tab(t) {
  ['ses', 'liga', 'gr', 'arch', 'srv', 'lead', 'act', 'learn', 'tch', 'xab', 'shk', 'amal', 'dhn'].forEach(x => {
    $(x).classList.toggle('hide', x !== t);
  });
  try {
    mBarOn(t);
  } catch (e) {}
  document.querySelectorAll('.tab').forEach(b => {
    b.classList.toggle('on', b.dataset.t === t);
  });
  if (t === 'liga') {
    renderLigaTabs();
    renderLiga();
  }
  if (t === 'gr') renderGr();
  if (t === 'arch') {
    archOpen = null;
    renderArch();
    pullArch().then(okk => {
      if (okk && archOpen === null) renderArch();
    });
  }
  if (t === 'srv') renderSrv();
  if (t === 'lead') renderLeads();
  if (t === 'act') renderActivity($('act'));
  if (t === 'learn') renderLearn($('learn'));
  if (t === 'tch') renderTeacher($('tch'));
  if (t === 'xab') renderXab($('xab'));
  if (t === 'shk') renderShk($('shk'));
  if (t === 'amal') renderAmal($('amal'));
  if (t === 'dhn') renderDhn($('dhn'));
}

/* ---------- sozlash UI ---------- */
let selGr = GROUPS[0],
  selM = 'm01';
function initSetup() {
  const g = $('selGr');
  g.innerHTML = '';
  GROUPS.forEach(x => {
    const b = document.createElement('div');
    b.className = 'pill' + (x === selGr ? ' on' : '');
    b.textContent = x;
    b.onclick = () => {
      selGr = x;
      g.querySelectorAll('.pill').forEach(p => {
        p.classList.toggle('on', p.textContent === x);
      });
      markDone();
      openWarn();
    };
    g.appendChild(b);
  });
  const m = $('selM');
  m.innerHTML = '';
  MISSIONS.forEach(x => {
    const b = document.createElement('div');
    b.className = 'pill' + (x.id === selM ? ' on' : '');
    b.dataset.mid = x.id;
    b.textContent = x.n + ' · ' + x.nom;
    b.onclick = () => {
      selM = x.id;
      m.querySelectorAll('.pill').forEach(p => {
        p.classList.remove('on');
      });
      b.classList.add('on');
      openWarn();
    };
    m.appendChild(b);
  });
  markDone();
  openWarn();
  renderLiveBox();
}
/* Ochiq qolgan jonli seminarlar (brauzer yopilgan/boshqa qurilma) — davom ettirish yoki yopish */
function renderLiveBox() {
  const box = $('liveBox');
  if (!box) return;
  const L = GROUPS.map(g => (GR[g] && GR[g].live ? Object.assign({ gr: g }, GR[g].live) : null)).filter(
    x => x && (!SES || SES.room !== x.room),
  );
  if (SES || !L.length) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }
  const PH = { lobby: 'lobbi', q: 'savol', se: 'bosqich yakuni', vote: 'ovoz', ve: 'ovoz yakuni' };
  box.style.display = '';
  box.innerHTML =
    '<h3 style="margin-top:0">⚠ Ochiq qolgan seminar</h3>' +
    L.map(x => {
      const m = MISSIONS.find(k => k.id === x.mid) || { n: x.mid, nom: '' };
      return (
        '<div class="tchip" style="padding:10px;flex-wrap:wrap;gap:8px"><b style="min-width:48px">' +
        esc(x.gr) +
        '</b><span style="flex:1">' +
        esc(m.n + ' · ' + m.nom) +
        ' · xona <b>' +
        esc(x.room) +
        '</b> · ' +
        esc(PH[x.ph] || x.ph) +
        '</span>' +
        '<button class="pill" data-r="' +
        esc(x.room) +
        '" data-act="resumeRoom(this.dataset.r)">▶ Davom ettirish</button>' +
        '<button class="pill" data-r="' +
        esc(x.room) +
        '" data-act="closeRoom(this.dataset.r)">■ Yopish</button></div>'
      );
    }).join('') +
    '<div class="dim" style="font-size:12px;margin-top:6px">Talabalar telefoni shu xonaga ulanib turadi. Davom ettiring yoki yoping (6 soat harakatsiz xona o‘zi yopiladi).</div>';
}
async function resumeRoom(room) {
  let r;
  try {
    r = await adm({ a: 'ses.data', room });
  } catch (e) {
    alert('Server bilan aloqa xatosi');
    return;
  }
  if (!r || !r.ok || !r.room) {
    alert('Xona topilmadi');
    return;
  }
  const x = r.room;
  sv('ses6', {
    room,
    gr: x.gr,
    mid: x.mid,
    ...(x.fan ? { fan: x.fan, tp: x.tp } : {}),
    ph: x.ph,
    si: x.si || 0,
    idx: x.idx,
    stages: x.stages,
    plan: x.plan || null,
    revealed: false,
    added: false,
    kicked: r.kicked || [],
    paused: false,
    locked: false,
    res: Object.fromEntries(Object.entries(x.res || {}).filter(([k, v]) => v && v.t)),
    void: [],
    adj: {},
  });
  if (!resumeSes()) {
    alert('Seminarni tiklab bo‘lmadi');
    return;
  }
  renderLiveBox();
}
async function closeRoom(room) {
  if (!(await xConfirm(room + ' xonasidagi seminar yopilsinmi? Natijalar arxivga yozilmaydi.'))) return;
  try {
    await adm({ a: 'ses.end', room });
  } catch (e) {}
  try {
    const c = await adm({ a: 'cfg' });
    if (c && c.ok) applyCfg(c.groups);
  } catch (e) {}
  renderLiveBox();
}
function openWarn() {
  const w = $('openWarn');
  if (!w) return;
  const on = (GR[selGr].open || []).includes(selM);
  w.style.display = on ? 'block' : 'none';
  w.textContent = on
    ? '⚠ Bu missiya ' +
      selGr +
      ' talabalariga yakka rejimda allaqachon OCHIQ — javob kalitlari ularning telefonida bor. Jonli seminarni hali ochilmagan missiya bo‘yicha o‘tkazing.'
    : '';
}
function markDone() {
  // shu guruhda o'tkazilgan seminarlar ✓ bilan
  const A = ld('arch', [])
    .filter(r => r.gr === selGr)
    .map(r => r.mid);
  document.querySelectorAll('#selM .pill').forEach(p => {
    const x = MISSIONS.find(m => m.id === p.dataset.mid);
    p.textContent = (A.includes(p.dataset.mid) ? '✓ ' : '') + x.n + ' · ' + x.nom;
  });
}

/* ---------- SEMINAR (sessiya) ---------- */
// SES: {room,gr,mid,ph:'lobby'|'q'|'se'|'vote'|'ve'|'end',si,idx,stages:{a:[ids]..},revealed,students,answers,okd,kicked,paused,res:{a:{pct,ne}},votes}
let SES = null;
function buildStages(mid) {
  const out = {};
  STAGES.forEach(s => {
    let ids = stageQ(mid, s);
    if (s === 'a' || s === 'b' || s === 'c') ids = shuffle(ids);
    out[s] = ids.slice(0, 20);
  });
  return out;
}
async function buildSession() {
  const btn = event && event.target;
  if (btn && btn.disabled) return;
  const stages = buildStages(selM);
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Ochilmoqda…';
  }
  let r;
  try {
    r = await adm({ a: 'ses.open', gr: selGr, mid: selM, stages, plan: 'auto' });
  } catch (e) {
    // v15: server har seminarga boshqacha reja tuzadi
    if (e.message !== 'auth') alert('Server bilan aloqa xatosi');
    return;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Lobbini ochish ▶';
    }
  }
  if (!r || !r.room) {
    alert("Seminarni ochib bo'lmadi: " + ((r && r.err) || ''));
    return;
  }
  if (r.open) GR[selGr].open = r.open;
  SES = {
    room: r.room,
    gr: selGr,
    mid: selM,
    ph: 'lobby',
    si: 0,
    idx: -1,
    stages: r.stages || stages,
    plan: r.plan || null,
    revealed: false,
    students: [],
    answers: [],
    added: false,
    kicked: [],
    paused: false,
    locked: false,
    res: {},
    void: [],
    adj: {},
  };
  $('setup').classList.add('hide');
  openLobby();
}
function curStage() {
  return STAGES[SES.si];
}
// v15: bosqich turi (reja bo'yicha): nom va belgi
function KM(s) {
  return stMeta(SES && SES.plan, s);
}
function renderPlan() {
  const el = $('lobPlan');
  if (!el || !SES) return;
  const P = SES.plan;
  el.innerHTML = P
    ? '<div class="dim" style="font-size:12px;letter-spacing:2px;margin-top:14px">BUGUNGI REJA</div><div class="planRow">' +
      STAGES.filter(s => P[s])
        .map((s, i) => {
          const k = P[s],
            m = STAGE_META[k] || ['', ''];
          return (
            '<span class="planChip' +
            ('TJD'.includes(k) ? ' g' : '') +
            '">' +
            (i + 1) +
            '. ' +
            m[1] +
            ' ' +
            esc(m[0]) +
            '</span>'
          );
        })
        .join('') +
      '<button class="btn ghost" data-act="reroll()">🎲 Boshqa reja</button></div>'
    : '';
  const b = $('lobStart');
  if (b) {
    const m = KM(STAGES[0]);
    b.textContent = m[1] + ' ' + m[0] + ' ni boshlash ▶';
  }
}
async function reroll() {
  if (!SES || SES.ph !== 'lobby') return;
  let r;
  try {
    r = await admRoom({ a: 'ses.plan', room: SES.room });
  } catch (e) {}
  if (!r || !r.ok) return uiInfo('Bajarilmadi', 'Server javobi: ' + esc((r && r.err) || 'aloqa'));
  SES.plan = r.plan;
  SES.stages = r.stages;
  svSes();
  renderPlan();
}
// Proyektor: bosqich turi kirish kartasi (2,8 s yoki bosilganda)
function gIntro(s, cb) {
  const k = stKind(SES.plan, s),
    m = STAGE_META[k] || ['', ''];
  $('gIntroIn').innerHTML =
    '<div class="gi"><div class="ic">' +
    m[1] +
    '</div><div class="nm">' +
    esc(m[0]) +
    '</div><div class="tg">' +
    esc(GAME_INTRO[k] || '') +
    '</div></div>';
  $('gIntro').classList.add('on');
  clearTimeout(gIntro.t);
  gIntro.cb = cb;
  gIntro.t = setTimeout(introGo, 2800);
}
function introGo() {
  clearTimeout(gIntro.t);
  $('gIntro').classList.remove('on');
  const cb = gIntro.cb;
  gIntro.cb = null;
  if (cb) cb();
}
function curList() {
  return SES.stages[curStage()] || [];
}
function curId() {
  return curList()[SES.idx];
}
function evOpenG() {
  return evOpenFrom((GR[SES.gr] || {}).open);
}
function openLobby() {
  $('lobby').classList.remove('hide');
  const m = MISSIONS.find(x => x.id === SES.mid);
  $('lobTtl').textContent = m.ikon + ' ' + Number(m.n) + '-mavzu. ' + m.nom + ' · ' + SES.gr; // v15: o‘quv dasturi nomi
  const c = CASE.m[SES.mid];
  $('lobIntro').innerHTML =
    '<div class="dim" style="font-size:12px;letter-spacing:2px;margin:6px 0">O‘TGAN SAFAR</div><div class="recap">' +
    c.oldin.map(x => '<div>' + esc(x) + '</div>').join('') +
    '</div>' +
    '<div class="dim" style="font-size:12px;letter-spacing:2px;margin:14px 0 6px">BUGUNGI VAZIFA</div><div style="font-size:19px;font-weight:700;line-height:1.45">' +
    esc(c.vazifa) +
    '</div>' +
    '<div style="margin-top:12px"><span class="pill" data-act="showDoc(\'' +
    SES.mid +
    'e1\')">📄 ' +
    esc((evGet(SES.mid + 'e1') || {}).n) +
    ' · ' +
    esc((evGet(SES.mid + 'e1') || {}).sarlavha) +
    '</span></div>';
  $('roomBig').textContent = SES.room;
  $('roomSide').textContent = SES.room;
  renderPlan();
  const url = appBase() + 'talaba.html?room=' + SES.room;
  SES.url = url;
  $('qr').innerHTML = '';
  try {
    if (window.QRCode) new QRCode($('qr'), { text: url, width: 210, height: 210 });
  } catch (e) {}
  $('qr').style.cursor = 'zoom-in';
  $('qr').onclick = showQrBig;
  $('urlHint').textContent = url.replace(/^https?:\/\//, '');
  pushState();
  pollStart();
  svSes();
  renderLiveBox();
}
function svSes() {
  try {
    if (SES) {
      const c = Object.assign({}, SES);
      delete c.poll;
      delete c.students;
      delete c.answers;
      delete c._S;
      delete c._A;
      delete c._X;
      delete c._last;
      delete c._sc;
      sv('ses6', c);
    } else sv('ses6', null);
  } catch (e) {}
}
function resumeSes() {
  const s = ld('ses6', null);
  if (!s || !s.room || !s.stages) return false;
  SES = s;
  SES.poll = null;
  SES.students = [];
  SES.answers = [];
  SES.void = SES.void || [];
  SES.adj = SES.adj || {};
  {
    const rs = $('roomSide');
    if (rs) rs.textContent = SES.room;
  }
  $('setup').classList.add('hide');
  if (SES.ph === 'lobby') {
    openLobby();
    return true;
  }
  pollStart();
  if (SES.ph === 'q') {
    showOnly('liveWrap');
    SES.revealed = false;
    SES._needSync = true;
    renderQuestion();
    $('timerBig').textContent = '…';
    stopAdvance();
  } else if (SES.ph === 'se') {
    renderStageEnd();
  } else if (SES.ph === 'vote' || SES.ph === 've') {
    renderVote();
  } else {
    sv('ses6', null);
    SES = null;
    $('setup').classList.remove('hide');
    return false;
  }
  return true;
}
function showOnly(id) {
  ['lobby', 'liveWrap', 'stageWrap', 'voteWrap', 'finalWrap'].forEach(x => {
    $(x).classList.toggle('hide', x !== id);
  });
  renderLiveBox();
}
/* O'qituvchi holatini serverga yuborish (server shu bo'yicha savolni ochadi/yopadi va javob oynasini hisoblaydi) */
function pushState() {
  if (!SES || !SES.room) return Promise.resolve();
  const r = (SES.res || {})[curStage()] || {};
  const o = {
    a: 'ses.push',
    room: SES.room,
    ph: SES.ph === 'end' ? 'end' : SES.ph,
    si: SES.si,
    idx: SES.ph === 'q' ? SES.idx : -1,
    reveal: SES.revealed || SES.ph === 've' ? 1 : 0,
    pz: SES.paused ? 1 : 0,
    lk: SES.locked ? 1 : 0,
    pct: r.pct || 0,
    ne: r.ne || '',
    void: SES.void || [],
  };
  if (SES.ph === 'q' && !SES.revealed) o.left = SES.paused ? pauseRem : Math.max(0, lEnds - Date.now());
  return admRoom(o)
    .then(r => {
      if (r && r.err === 'ended') {
        hardStop();
        uiInfo('Seminar yopilgan', 'Bu seminar boshqa qurilmadan yoki avtomatik yopilgan.');
      }
      return r;
    })
    .catch(() => {});
}
function notKicked(x) {
  return !(SES.kicked || []).includes(x.sid);
}
/* v15: ballar site/score.js (server bilan YAGONA formula): bir odam = bitta yozuv, 100 ballik shkala, jamoaviy dalillar */
const SCR = window.SEMSCORE;
function shownIds() {
  // proyektorda ochilgan savollar (joriy savol javobi ochilmaguncha hisobga kirmaydi)
  const out = [];
  STAGES.forEach((s, i) => {
    const L = SES.stages[s] || [];
    if (i < SES.si || (SES.ph !== 'q' && i === SES.si) || SES.ph === 'vote' || SES.ph === 've' || SES.ph === 'end')
      out.push(...L);
    else if (i === SES.si) out.push(...L.slice(0, Math.max(0, SES.idx + (SES.revealed ? 1 : 0))));
  });
  return out;
}
function semScore(all) {
  const key = all ? 'all' : 'live|' + SES.ph + '|' + SES.si + '|' + SES.idx + '|' + (SES.revealed ? 1 : 0);
  if (SES._sc && SES._sc[key]) return SES._sc[key];
  const m = SES.meta || {},
    rows = [];
  (SES._S || []).forEach(x => {
    rows.push(Object.assign({ kind: 'join' }, x));
  });
  (SES._A || []).forEach(x => {
    rows.push(Object.assign({ kind: 'ans' }, x));
  });
  (SES._X || []).forEach(x => {
    rows.push(Object.assign({ kind: 'exit' }, x));
  });
  rows.sort((a, b) => (a.kind === 'join' ? 0 : 1) - (b.kind === 'join' ? 0 : 1) || (a.ts || 0) - (b.ts || 0));
  const sc = SCR.score({
    rows,
    stages: SES.stages,
    plan: SES.plan,
    void: SES.void,
    kicked: SES.kicked,
    shown: m.shown,
    bonus: m.bonus,
    soya: m.soya,
    buys: m.buys,
    mvp: m.mvp,
    duel: m.duel,
    sec: id => (Q[id] || {}).sec || 60,
    only: all ? null : shownIds(),
    teams: (GR[SES.gr] || {}).teams || [],
    ind: (SES.meta || {}).ind ? 1 : 0,
  }); // 22.10: individual rejim — Swiss g'olibi to'g'ri soni bo'yicha
  SES._sc = SES._sc || {};
  SES._sc[key] = sc;
  return sc;
}
function persons() {
  return semScore(true).persons;
}
function activeStudents() {
  return persons().filter(p => p.ex < 3);
} // 3 marta chiqqan — javob bera olmaydi
function legendHTML() {
  return 'ℹ Har bosqich 20 ball: a’zolarning to‘g‘ri javob ulushi × 20 (+ tezlik bonusi ≤ 10%). Javob berilmagan savol — xato; kech qo‘shilganga faqat keyingi savollar. Seminar = 5 × bosqichlar o‘rtachasi (100 ballik). Jamoa = a’zolar o‘rtachasi. SOYA maslahati −2, dalil sotib olish −5 / sotuvchiga +5. DUEL chempioni — jamoaga +2. Eng yaxshi ishtirokchi — shaxsiy +3.';
}
function exitsBox(id) {
  const el = $(id);
  if (!el || !SES) return;
  const P = persons()
    .filter(p => p.ex > 0)
    .sort((a, b) => b.ex - a.ex);
  el.classList.toggle('hide', !P.length);
  el.innerHTML =
    '<div style="font-size:11px;letter-spacing:2px;color:var(--bad);font-weight:900;margin-bottom:6px">⚠ CHIQQANLAR (' +
    P.length +
    ')</div>' +
    P.map(
      p =>
        '<span class="ex">' + (p.ex >= 3 ? '⛔ ' : '') + esc(p.name) + ' · ' + esc(p.team) + ' · ' + p.ex + '</span>',
    ).join('') +
    '<div class="dim" style="font-size:11px;margin-top:6px">1 — ogohlantirish, 2 — savol 0 ball, 3 — javob berish yopildi</div>';
}
// v9: jonli ulanish bo'lsa — yangi qatorlar kelganda darhol (chg xabari), zaxira sifatida har 15 s; ulanish yo'q bo'lsa — har 2 s
function pollStart() {
  if (SES.poll) clearInterval(SES.poll);
  SES.pollN = 0;
  SES._polling = false;
  SES._last = 0;
  SES._S = [];
  SES._A = [];
  SES._X = [];
  SES._lp = 0;
  if (TWS.room !== SES.room) twsStart(SES.room);
  SES.poll = setInterval(() => {
    if (!SES || document.hidden) return;
    if (TWS.auth && Date.now() - (SES._lp || 0) < 15000) return;
    pollTick();
  }, 2000);
  pollTick();
}
async function pollTick() {
  if (!SES || SES._polling) return;
  SES.pollN = (SES.pollN || 0) + 1; // overlap-guard: oldingi so'rov tugamaguncha yangisi ketmaydi
  SES._polling = true;
  SES._lp = Date.now();
  let r;
  try {
    r = await admRoom({ a: 'ses.data', room: SES.room, since: SES._last || 0 }, true, 7000);
  } catch (e) {
    SES._polling = false;
    return;
  }
  SES._polling = false;
  if (!r || !r.ok) return;
  // F5 / boshqa qurilmadan tiklanganda: savol taymeri va holati serverdan olinadi (avval savol muddatidan oldin ochilib ketardi)
  if (SES._needSync && r.room) {
    SES._needSync = false;
    const x = r.room;
    if (SES.ph === 'q') {
      const left = x.pz ? x.pzLeft || 0 : Math.max(0, (x.dl || 0) - (x.sv || Date.now()));
      if (x.reveal) {
        SES.revealed = false;
        reveal(true);
        startAdvance();
      } else if (x.pz) {
        SES.paused = true;
        pauseRem = left;
        $('pauseBtn').textContent = '▶ Davom etish';
        $('qbig').style.opacity = '.35';
      } else {
        lEnds = Date.now() + left;
        startTick();
      }
    }
  }
  /* v7: server faqat yangi qatorlarni beradi (delta) — shu yerda yig'iladi */
  if (r.delta) {
    const ks = new Set((SES._S || []).map(x => x.sid)),
      ka = new Set((SES._A || []).map(x => x.sid + '|' + x.q));
    (r.students || []).forEach(x => {
      if (!ks.has(x.sid)) {
        ks.add(x.sid);
        SES._S.push(x);
      }
    });
    (r.answers || []).forEach(x => {
      const k = x.sid + '|' + x.q;
      if (!ka.has(k)) {
        ka.add(k);
        SES._A.push(x);
      }
    });
    SES._X = (SES._X || []).concat(r.exits || []);
  } else {
    SES._S = r.students || [];
    SES._A = r.answers || [];
    SES._X = r.exits || [];
  }
  // v15: qayta kirishda yangi ism/jamoa — eski yozuv almashtiriladi
  (r.ren || []).forEach(x => {
    const st = SES._S.find(y => y.sid === x.sid);
    if (st) {
      st.name = x.name;
      st.team = x.team;
    }
    SES._A.forEach(a => {
      if (a.sid === x.sid) {
        a.name = x.name;
        a.team = x.team;
      }
    });
  });
  if (r.room) {
    SES.meta = r.room;
    if (r.room.plan) SES.plan = r.room.plan;
    Object.entries(r.room.res || {}).forEach(([k, v]) => {
      if (v && v.t) SES.res[k] = v;
    });
  } // v15: bosqich natijasi — serverdan
  if (r.last) SES._last = r.last;
  if (Array.isArray(r.pend)) {
    SES.pend = r.pend.filter(p => !(SES._pdone || {})[p.sid]);
    renderReq();
  }
  SES.students = SES._S.filter(notKicked);
  SES.answers = SES._A.filter(notKicked);
  SES._sc = null;
  if (SES.ph === 'lobby') {
    const P = persons();
    $('lobN').textContent = P.length;
    $('lobList').innerHTML = P.map(
      s =>
        '<div class="tchip">' +
        esc(s.name) +
        ' <span class="dim">· ' +
        esc(s.team) +
        (s.sids.length > 1 ? ' · 📱×' + s.sids.length : '') +
        '</span>' +
        '<span style="cursor:pointer;color:var(--bad);font-weight:900;margin-left:4px" title="Chetlatish" data-sid="' +
        esc(s.sids.join(',')) +
        '" data-act="kick(this.dataset.sid)">✕</span></div>',
    ).join('');
    $('lobPend').innerHTML = kickedBox();
  }
  if (SES.ph === 'q') {
    renderLive();
    autoRevealCheck();
  }
  if (SES.ph === 'vote' || SES.ph === 've') renderVote();
  if (SES.ph === 'se') {
    if (
      r.room &&
      !((SES.res || {})[curStage()] || {}).wait &&
      $('seDoc').dataset.k !== JSON.stringify(SES.res[curStage()] || {})
    )
      renderStageEnd();
    else {
      teamGauge('gaugeSE', curStage(), true);
      renderTeamSide('teamSide2');
      exitsBox('exitBox2');
    }
  }
}
async function kick(sids) {
  if (!SES) return;
  const L = String(sids).split(',').filter(Boolean);
  const st = SES.students.find(x => x.sid === L[0]);
  if (!(await uiConfirm('Chetlatish', esc(st ? st.name : L[0]) + ' seminardan chetlatilsinmi?', 'Chetlatish'))) return;
  for (const sid of L) {
    SES.kicked.push(sid);
    if (st) {
      SES.knames = SES.knames || {};
      SES.knames[sid] = st.name;
    }
    admRoom({ a: 'ses.kick', room: SES.room, sid }).catch(() => {});
  }
  svSes();
  pollTick();
}
async function cancelSession() {
  if (!(await xConfirm('Seminarni bekor qilasizmi? Natijalar saqlanmaydi.'))) return;
  hardStop();
}
function hardStop() {
  stopAdvance();
  if (ltick) clearInterval(ltick);
  twsStop();
  if (SES) {
    if (GR[SES.gr]) GR[SES.gr].live = null;
    if (SES.poll) clearInterval(SES.poll);
    if (SES.room) adm({ a: 'ses.end', room: SES.room }).catch(() => {});
  }
  SES = null;
  svSes();
  renderReq();
  showOnly('none');
  $('setup').classList.remove('hide');
  initSetup();
}
function resetSes() {
  hardStop();
}

/* ---------- bosqich va savollar ---------- */
let ltick = null,
  lEnds = 0;
let autoAdv = true,
  advTick = null,
  advLeft = 0,
  advEnds = 0,
  pauseRem = 0;
// 06.10 (o'qituvchi): bosqichni o'qituvchi boshlaydi, ichidagi savollar doim avtomatik — javob ochilgach 6 s dan keyin keyingisi
function autoSecsFor(qq) {
  return 6;
}
function updAutoBtn() {
  const b = $('autoBtn');
  if (b) b.textContent = autoAdv ? '⏯ Avto: yoniq' : '⏯ Avto: o‘chiq';
}
function nextLabel() {
  const b = $('nextBtn2');
  if (b) b.textContent = advTick ? 'Keyingi ▶ (' + advLeft + ')' : 'Keyingi ▶';
}
function stopAdvance() {
  if (advTick) {
    clearInterval(advTick);
    advTick = null;
  }
  nextLabel();
}
function startAdvance() {
  if (!autoAdv || !SES || !SES.revealed || SES.paused) return;
  stopAdvance();
  advEnds = Date.now() + autoSecsFor(Q[curId()]) * 1000;
  advTick = setInterval(advStep, 250);
  advStep();
}
// soatga qarab (fon oynada taymerlar sekinlashsa ham kechikmaydi)
function advStep() {
  if (!advTick) return;
  advLeft = Math.max(0, Math.ceil((advEnds - Date.now()) / 1000));
  if (advLeft <= 0) {
    stopAdvance();
    nextLive();
  } else nextLabel();
}
// oyna qayta ko'ringanda / server xabari kelganda — o'tib ketgan muddatlarni darhol bajarish
function liveCatchUp() {
  if (!SES || SES.paused) return;
  if (ltick && !SES.revealed && Date.now() >= lEnds) {
    clearInterval(ltick);
    ltick = null;
    reveal();
  } else if (!SES.revealed) autoRevealCheck();
  else if (advTick) advStep();
}
document.addEventListener('visibilitychange', liveCatchUp);
window.addEventListener('focus', liveCatchUp);
function toggleAuto() {
  autoAdv = !autoAdv;
  sv('auto', autoAdv);
  updAutoBtn();
  if (!autoAdv) stopAdvance();
  else if (SES && SES.revealed) startAdvance();
}
const INTRO_MS = 6000; // v20: telefondagi bosqich ochilishi (2,8 s) + 3-2-1 sanoq
function startStage() {
  // o'qituvchi tugmasi: joriy bosqichni boshlash
  if (!SES) return;
  SES.ph = 'q';
  SES.idx = -1;
  showOnly('liveWrap');
  updAutoBtn();
  SES.paused = false;
  $('pauseBtn').textContent = '⏸ Pauza';
  $('qbig').style.opacity = '';
  gIntro(curStage(), () => {
    if (SES && SES.ph === 'q' && SES.idx < 0) nextLive();
  });
}
function nextLive() {
  stopAdvance();
  SES.idx++;
  if (SES.idx >= curList().length) return stageEnd();
  SES.revealed = false;
  const qq = Q[curId()];
  lEnds = Date.now() + Math.round((qq.sec || 60) * (qq.g ? 1000 : 800)) + (SES.idx === 0 ? INTRO_MS : 0); // v20: bosqichning 1-savoli — telefonda ochilish + 3-2-1 (6 s) vaqti qo'shiladi   // v15: anti-cheat — vaqt 20% qisqa; o'yin elementlari (tasnif 15 s, juftlash 60 s, duel 20 s) — qisqartirilmaydi
  SES.qStart = Date.now();
  pushState();
  renderQuestion();
  svSes();
  startTick();
}
function startTick() {
  if (ltick) clearInterval(ltick);
  ltick = setInterval(() => {
    const left = Math.max(0, Math.ceil((lEnds - Date.now()) / 1000));
    $('timerBig').textContent = left;
    $('timerBig').className = left <= 5 ? 'warn' : '';
    if (left <= 0) {
      clearInterval(ltick);
      ltick = null;
      if (!SES.revealed) reveal();
    }
  }, 250);
}
function autoRevealCheck() {
  // hamma javob berdi — vaqtni kutmasdan ochish
  if (!SES || SES.revealed || SES.paused || SES.ph !== 'q') return;
  const act = activeStudents().length;
  if (!act) return;
  if (ansForCur().length >= act && Date.now() - (SES.qStart || 0) > 4000) reveal();
}
function addTime() {
  if (!SES || SES.revealed || SES.paused) return;
  lEnds += 15000;
  if (!ltick) startTick();
  pushState();
}
function togglePause() {
  if (!SES || SES.ph !== 'q') return;
  if (!SES.paused) {
    SES.paused = true;
    pauseRem = Math.max(0, lEnds - Date.now());
    if (ltick) {
      clearInterval(ltick);
      ltick = null;
    }
    stopAdvance();
    $('pauseBtn').textContent = '▶ Davom etish';
    $('qbig').style.opacity = '.35';
  } else {
    SES.paused = false;
    if (!SES.revealed) {
      lEnds = Date.now() + (pauseRem || 0);
      startTick();
    } else startAdvance();
    $('pauseBtn').textContent = '⏸ Pauza';
    $('qbig').style.opacity = '';
  }
  pushState();
  svSes();
}
function toggleLock() {
  if (!SES) return;
  SES.locked = !SES.locked;
  const b = $('lockBtn');
  if (b) {
    b.textContent = SES.locked ? '🔊 Qulfni ochish' : '🔇 Ekranlarni qulflash';
    b.classList.toggle('on', SES.locked);
  }
  if (SES.locked) stopAdvance();
  else if (SES.revealed) startAdvance();
  pushState();
  svSes();
}
async function voidQ() {
  if (!SES || SES.ph !== 'q') return;
  const id = curId();
  if (!id) return;
  if ((SES.void || []).includes(id)) {
    SES.void = SES.void.filter(x => x !== id);
  } else {
    if (!(await xConfirm('Bu savol hisobdan chiqarilsinmi? Hech kimga ball berilmaydi.'))) return;
    SES.void = (SES.void || []).concat([id]);
  }
  const b = $('voidBtn');
  if (b) b.textContent = (SES.void || []).includes(id) ? '↩ Savolni tiklash' : '🚫 Savolni bekor qilish';
  svSes();
  renderLive();
}
function unkick(sid) {
  if (!SES) return;
  SES.kicked = (SES.kicked || []).filter(x => x !== sid);
  SES._last = 0;
  admRoom({ a: 'ses.unkick', room: SES.room, sid })
    .catch(() => {})
    .finally(() => {
      SES._last = 0;
      pollTick();
    });
  svSes();
}
/* 05.10: «ustoz tasdig'i» — ro'yxatda yo'q talaba QR orqali kirsa, shu yerda jamoa tanlanadi (ro'yxatga ham yoziladi) yoki rad etiladi */
function renderReq() {
  const el = $('reqBox');
  if (!el) return;
  const P = (SES && SES.pend) || [];
  if (!SES || !P.length) {
    el.classList.add('hide');
    el.innerHTML = '';
    el.dataset.k = '';
    return;
  }
  const teams = (GR[SES.gr] || {}).teams || (SES.meta || {}).teams || [];
  const k = JSON.stringify(P.map(p => [p.sid, p.name, p.team])) + teams.join();
  if (el.dataset.k === k && !el.classList.contains('hide')) return;
  el.dataset.k = k;
  el.innerHTML =
    '<div style="font-weight:900;font-size:16px">🙋 Kirish so‘rovlari (' +
    P.length +
    ')</div><div class="dim" style="font-size:12px;margin:4px 0 6px">Guruh ro‘yxatida yo‘q talabalar. Jamoani bosing — talaba ro‘yxatga qo‘shiladi va seminarga kiradi.</div>' +
    P.map(
      p =>
        '<div style="padding:8px 0;border-top:1px solid var(--line)"><div style="font-weight:800">' +
        esc(p.name) +
        (p.team
          ? ' <span class="dim" style="font-weight:600;font-size:12px">· o‘zi tanlagan: ' + esc(p.team) + '</span>'
          : '') +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' +
        teams
          .map(
            t =>
              '<button class="pill' +
              (t === p.team ? ' on' : '') +
              '" style="padding:6px 12px;font-size:13px" data-sid="' +
              esc(p.sid) +
              '" data-t="' +
              esc(t) +
              '" data-act="reqOk(this.dataset.sid,this.dataset.t)">' +
              esc(t) +
              '</button>',
          )
          .join('') +
        '<button class="pill" style="padding:6px 12px;font-size:13px;color:var(--bad)" data-sid="' +
        esc(p.sid) +
        '" data-act="reqNo(this.dataset.sid)">Rad etish</button></div></div>',
    ).join('');
  el.classList.remove('hide');
}
function reqDone(sid) {
  SES._pdone = SES._pdone || {};
  SES._pdone[sid] = 1;
  SES.pend = (SES.pend || []).filter(x => x.sid !== sid);
  renderReq();
}
async function reqOk(sid, team) {
  if (!SES) return;
  const room = SES.room,
    gr = SES.gr;
  reqDone(sid);
  let r = null;
  try {
    r = await admRoom({ a: 'ses.approve', room, sid, team, add: 1 });
  } catch (e) {}
  if (SES && SES._pdone) delete SES._pdone[sid];
  if (!r || !r.ok) {
    alert('Tasdiqlab bo‘lmadi: ' + ((r && r.err) || 'aloqa xatosi'));
  } else if (GR[gr]) {
    const G = GR[gr];
    G.rosterList = (G.rosterList || []).filter(x => x.name !== r.name).concat([{ name: r.name, team: r.team }]);
    if (r.text != null) G.rosterText = r.text;
  }
  pollTick();
}
async function reqNo(sid) {
  if (!SES) return;
  const p = (SES.pend || []).find(x => x.sid === sid);
  if (!(await uiConfirm('Rad etish', esc(p ? p.name : sid) + ' seminarga kiritilmasinmi?', 'Rad etish'))) return;
  reqDone(sid);
  let r = null;
  try {
    r = await admRoom({ a: 'ses.reject', room: SES.room, sid });
  } catch (e) {}
  if (SES && SES._pdone) delete SES._pdone[sid];
  if (!r || !r.ok) alert('Rad etib bo‘lmadi: ' + ((r && r.err) || 'aloqa xatosi'));
  pollTick();
}
function kickedBox() {
  const k = (SES && SES.kicked) || [];
  if (!k.length) return '';
  const N = SES.knames || {};
  return (
    '<div class="dim" style="font-size:12px;margin-top:10px">Chetlatilganlar: ' +
    k
      .map(c => {
        const st = N[c] ? { n: N[c] } : null;
        return (
          '<span class="tchip" style="opacity:.7">' +
          esc(st ? st.n : c) +
          ' <span style="cursor:pointer;color:var(--ok);font-weight:900" title="Qaytarish" data-sid="' +
          esc(c) +
          '" data-act="unkick(this.dataset.sid)">↩</span></span>'
        );
      })
      .join('') +
    '</div>'
  );
}
function toggleFs() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  } catch (e) {}
}
function stageHead() {
  const s = curStage(),
    m = KM(s);
  return m[1] + ' ' + m[0] + ' · ' + (SES.idx + 1) + ' / ' + curList().length;
}
function renderQuestion() {
  const qq = Q[curId()];
  $('qNum').textContent =
    stageHead() +
    ' · ' +
    (qq.g === 'T' ? 'TOIFANI TANLANG' : qq.g === 'D' ? 'TEZ SAVOL' : TYPN[qq.typ] || '') +
    ((SES.void || []).includes(qq.id) ? ' · 🚫 BEKOR' : '');
  {
    const vb = $('voidBtn');
    if (vb) vb.textContent = (SES.void || []).includes(qq.id) ? '↩ Savolni tiklash' : '🚫 Savolni bekor qilish';
    const lb = $('lockBtn');
    if (lb) {
      lb.textContent = SES.locked ? '🔊 Qulfni ochish' : '🔇 Ekranlarni qulflash';
    }
  }
  $('stBar').innerHTML = STAGES.map(
    (s, i) => '<span class="' + (i < SES.si ? 'done' : i === SES.si ? 'on' : '') + '">' + KM(s)[0] + '</span>',
  ).join('');
  if (qq.typ === 'err') {
    let k = 0;
    $('qbig').innerHTML = esc(qq.t).replace(
      /\[\[(.+?)\]\]/g,
      (m, x) =>
        '<span class="frag" data-f="' + k++ + '"><sup>' + String.fromCharCode(65 + k - 1) + '</sup>' + x + '</span>',
    );
  } else
    $('qbig').innerHTML =
      (qq.typ === 'sort' || qq.ttl
        ? '<div class="dim" style="font-size:.55em;letter-spacing:1px;margin-bottom:6px">' +
          esc(qq.ttl || '') +
          '</div>'
        : '') + esc(qq.t);
  if (qq.s)
    $('qbig').insertAdjacentHTML(
      'beforeend',
      '<div style="font-size:.42em;color:var(--gold);opacity:.85;margin-top:10px;font-weight:600">' +
        esc(qq.s) +
        '</div>',
    );
  $('izBig').classList.add('hide');
  $('fastest').classList.add('hide');
  $('revealBtn').classList.remove('hide');
  $('nextBtn2').classList.add('hide');
  let rows = [];
  if (qq.typ === 'num') rows = [];
  else if (qq.typ === 'err') rows = errFrags(qq.t).map((x, i) => String.fromCharCode(65 + i) + ') ' + x);
  else if (qq.typ === 'ev')
    rows = qq.o.map(id => {
      const d = evGet(id) || {};
      return (d.n || id) + ' · ' + (d.sarlavha || '');
    });
  else rows = qq.o || [];
  if (qq.typ === 'pair') {
    $('lopts').innerHTML =
      '<div class="pairG">' +
      (qq.l || [])
        .map(
          (l, i) =>
            '<div class="lopt"><div class="lt">' +
            (i + 1) +
            '</div><div>' +
            esc(l) +
            '</div></div><div class="lopt"><div class="lt">' +
            String.fromCharCode(65 + i) +
            '</div><div>' +
            esc(qq.o[i]) +
            '</div></div>',
        )
        .join('') +
      '</div><div id="pairAvg" class="dim" style="margin-top:8px;font-size:18px"></div>';
    renderLive();
    return;
  }
  $('lopts').innerHTML =
    qq.typ === 'num'
      ? '<div class="lopt" style="justify-content:center"><div class="dim">Talabalar raqam kiritmoqda · birlik: ' +
        esc(qq.u || '') +
        '</div></div><div id="numTop"></div>'
      : (qq.g === 'T' ? '<div class="tGrid">' : '') +
        rows
          .map(
            (o, i) =>
              '<div class="lopt" data-i="' +
              i +
              '"><div class="fill"></div><div>' +
              (qq.g === 'T' ? '<span class="lt">' + String.fromCharCode(65 + i) + '</span> ' : '') +
              esc(o) +
              '</div><div class="cnt">0</div></div>',
          )
          .join('') +
        (qq.g === 'T' ? '</div>' : '');
  renderLive();
}
function ansForCur() {
  const oid = curId();
  const by = semScore(true).bySid;
  const seen = {};
  const out = [];
  SES.answers.forEach(a => {
    if (a.q !== oid) return;
    const k = by[a.sid] ? by[a.sid].key : a.sid;
    if (seen[k]) return;
    seen[k] = 1;
    out.push(a);
  });
  return out;
}
function renderLive() {
  if (SES.ph !== 'q' || SES.idx < 0 || SES.idx >= curList().length) return;
  const qq = Q[curId()];
  const cur = ansForCur();
  {
    const act = activeStudents().length,
      left = Math.max(0, act - cur.length);
    $('ansCnt').textContent =
      cur.length + ' / ' + act + ' javob' + (left && !SES.revealed ? ' · ⏳ ' + left + ' ta javob bermagan' : '');
  } // v20: javob bermaganlar soni (ism emas)
  if (qq.typ === 'pair') {
    const avg = cur.length ? cur.reduce((x, a) => x + pairOk(qq, a.a), 0) / cur.length : 0;
    const el = $('pairAvg');
    if (el)
      el.textContent = SES.revealed && cur.length ? 'O‘rtacha: ' + Math.round(avg * 40) / 10 + ' / 4 juft to‘g‘ri' : '';
  } else if (qq.typ === 'num') {
    if (SES.revealed) {
      const m = {};
      cur.forEach(a => {
        const k = String(a.a).replace(',', '.');
        m[k] = (m[k] || 0) + 1;
      });
      const top = Object.entries(m)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
      $('numTop').innerHTML = top
        .map(
          ([v, n]) =>
            '<div class="lopt' +
            (isOk(qq, v) ? ' ok' : '') +
            '"><div>' +
            esc(v) +
            ' ' +
            esc(qq.u || '') +
            '</div><div class="cnt">' +
            n +
            '</div></div>',
        )
        .join('');
    }
  } else {
    const n = qq.typ === 'err' ? errFrags(qq.t).length : (qq.o || []).length;
    const cnt = Array(n).fill(0);
    cur.forEach(a => {
      if (qq.typ === 'multi')
        String(a.a)
          .split(',')
          .forEach(x => {
            const i = Number(x);
            if (i >= 0 && i < n) cnt[i]++;
          });
      else {
        const i = Number(a.a);
        if (i >= 0 && i < n) cnt[i]++;
      }
    });
    const mx = Math.max(1, ...cnt);
    document.querySelectorAll('#lopts .lopt').forEach((el, i) => {
      el.querySelector('.cnt').textContent = SES.revealed ? cnt[i] : '';
      el.querySelector('.fill').style.width = (SES.revealed ? (cnt[i] / mx) * 100 : 0) + '%';
    });
  }
  teamGauge('gaugeLive', curStage(), false);
  duelPaint();
  {
    const so = ((SES.meta || {}).soya || {})[curStage()] || {};
    const t = Object.keys(so).filter(k => so[k] && so[k].q === curId());
    const el = $('qNum');
    if (el && t.length && !/SOYA/.test(el.textContent)) el.textContent += ' · 🕶 SOYA: ' + t.join(', ');
  }
  renderTeamSide('teamSide');
  exitsBox('exitBox');
}
/* v15: har jamoaning shu bosqichdagi % (to‘g‘ri ÷ javob), chegara belgisi, 🔒/🔓; guruh % — kichik */
function teamGauge(id, s, fin) {
  const el = $(id);
  if (!el) return;
  const sc = semScore(!!fin),
    th = STAGE_EV[s] ? SCR.TH[s] : 0,
    res = (SES.res || {})[s] || {},
    evT = (SES.meta || {}).evT || {},
    ev = STAGE_EV[s] ? SES.mid + 'e' + STAGE_EV[s] : '';
  const teams = (GR[SES.gr] || {}).teams || [];
  el.innerHTML =
    '<div class="dim" style="font-size:11px;letter-spacing:2px;margin-bottom:4px">' +
    (th ? 'DALIL OCHILISHI · chegara ' + th + '% · ' + esc((evGet(ev) || {}).n || '') : 'JAMOALAR NATIJASI') +
    '</div>' +
    teams
      .map(t => {
        const x = (sc.T[t] || { st: {} }).st[s] || { pct: 0, a: 0 };
        const open = ev && (((res.t || {})[t] || {}).o || (evT[t] || []).includes(ev) || evOpenG().has(ev));
        return (
          '<div class="tg4"><span style="font-weight:800">' +
          esc(t) +
          '</span><div class="gauge"><i style="width:' +
          Math.min(100, x.pct) +
          '%"></i>' +
          (th ? '<div class="mk" style="left:' + th + '%"></div>' : '') +
          '</div><b style="color:' +
          (th && x.pct >= th ? 'var(--ok)' : 'var(--gold)') +
          '">' +
          (x.a ? x.pct + '%' : '—') +
          '</b><span>' +
          (th ? (open ? '🔓' : '🔒') : '') +
          '</span></div>'
        );
      })
      .join('') +
    '<div class="dim" style="font-size:11.5px;margin-top:4px">guruh: ' +
    ((sc.grp[s] || {}).pct || 0) +
    '% (to‘g‘ri ÷ javob)</div>';
}
function gauge(id, pct, hasEv) {
  const el = $(id);
  if (!el) return;
  el.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:baseline"><span class="dim" style="font-size:11px;letter-spacing:2px">' +
    (hasEv ? 'DALIL OCHILISHI' : 'GURUH NATIJASI') +
    '</span><b style="font-size:26px;color:' +
    (pct >= UNLOCK_PCT ? 'var(--ok)' : 'var(--gold)') +
    '">' +
    pct +
    '%</b></div>' +
    '<div class="gauge"><i style="width:' +
    Math.min(100, pct) +
    '%"></i><div class="mk" style="left:' +
    UNLOCK_PCT +
    '%"></div></div>' +
    '<div class="dim" style="font-size:11.5px">chegara ' +
    UNLOCK_PCT +
    '%' +
    (hasEv ? ' · keyingi dalil: ' + esc((evGet(SES.mid + 'e' + STAGE_EV[curStage()]) || {}).n || '') : '') +
    '</div>';
}
function reveal(silent) {
  if (!SES || SES.revealed) return;
  SES.revealed = true;
  if (ltick) clearInterval(ltick);
  $('timerBig').textContent = '✓';
  $('timerBig').className = '';
  pushState();
  const qq = Q[curId()];
  if (!qq) return; // 09.10: savol topilmasa (eski bank keshi) — yiqilmasin
  if (qq.typ === 'err') {
    document.querySelectorAll('#qbig .frag').forEach(f => {
      if (Number(f.dataset.f) === Number(qq.c)) f.classList.add('bad');
    });
  } else if (qq.typ === 'multi') {
    const c = new Set(qq.c.map(Number));
    document.querySelectorAll('#lopts .lopt').forEach((el, i) => {
      if (c.has(i)) el.classList.add('ok');
    });
  } else if (qq.typ !== 'num' && qq.typ !== 'pair')
    document.querySelectorAll('#lopts .lopt').forEach((el, i) => {
      if (i === Number(qq.c)) el.classList.add('ok');
    });
  if (qq.typ === 'err')
    document.querySelectorAll('#lopts .lopt').forEach((el, i) => {
      if (i === Number(qq.c)) el.classList.add('bad');
    });
  $('izBig').innerHTML =
    '<b>To‘g‘ri javob:</b> ' + esc(corrText(qq)) + '<div style="margin-top:8px">' + esc(qq.iz) + '</div>';
  $('izBig').classList.remove('hide');
  const right = ansForCur()
    .filter(a => ansOk(a))
    .sort((a, b) => Number(a.ms) - Number(b.ms));
  const tot = ansForCur().length;
  $('fastest').innerHTML =
    (curId() === (SES.meta || {}).bonus ? '<b style="color:var(--gold)">⭐ BONUS ×2 savol edi!</b> · ' : '') +
    (tot ? '✔ To‘g‘ri: ' + right.length + ' / ' + tot : 'Javob yo‘q') +
    (right.length ? ' · ⚡ eng tezkor: ' + esc(right[0].name) + ' (' + esc(right[0].team) + ')' : '');
  if (curId() === (SES.meta || {}).bonus) confetti(40);
  $('fastest').classList.remove('hide');
  $('revealBtn').classList.add('hide');
  $('nextBtn2').classList.remove('hide');
  renderLive();
  svSes();
  if (!silent) startAdvance();
}
// v15: {students, teams} — eski chaqiruvlar uchun shakl; all=false — faqat ochilgan savollar (jonli ekran)
function teamScores(all) {
  const sc = semScore(all !== false);
  const teams = {};
  sc.teams.forEach(t => {
    teams[t.name] = { name: t.name, auto: t.auto, st: t.st, adj: t.adj };
  });
  Object.keys(SES.adj || {}).forEach(t => {
    if (teams[t]) teams[t].auto = Math.round((teams[t].auto + SES.adj[t]) * 10) / 10;
  });
  return {
    teams,
    students: sc.persons.map(p => ({
      sid: p.sids[0],
      sids: p.sids,
      name: p.name,
      team: p.team,
      pts: p.p,
      ok: p.ok,
      n: p.n,
      ex: p.ex,
      mvp: p.mvp,
    })),
    sc,
  };
}
function renderTeamSide(id) {
  const el = $(id);
  if (!el) return;
  const G = GR[SES.gr] || { teams: [] };
  const t = teamScores(SES.ph !== 'q').teams,
    cap = (SES.meta || {}).cap || {};
  (G.teams || []).forEach(n => {
    if (!t[n]) t[n] = { name: n, auto: 0 };
  });
  const arr = Object.values(t)
    .filter(x => x.name !== '—')
    .sort((a, b) => b.auto - a.auto);
  const mx = Math.max(1, ...arr.map(x => x.auto));
  el.innerHTML = arr
    .map(
      (x, i) =>
        '<div class="tchip"><span style="min-width:74px">' +
        esc(x.name) +
        '</span><div class="bar"><i style="width:' +
        (Math.max(0, x.auto) / mx) * 100 +
        '%;background:' +
        TEAMCOL[i % TEAMCOL.length] +
        '"></i></div><b>' +
        x.auto +
        '</b></div>' +
        (cap[x.name]
          ? '<div class="dim" style="font-size:11.5px;margin:-4px 0 6px 6px">👑 sardor: ' + esc(cap[x.name]) + '</div>'
          : ''),
    )
    .join('');
  el.parentNode.querySelectorAll('.legend').forEach(l => {
    l.textContent = legendHTML();
  });
}

/* v15: DUEL — ikki jamoa yonma-yon: a'zolarning to'g'ri javob % va o'rtacha tezligi (joriy raund, ochilgan savollar) */
function duelName(d, k) {
  return d.seed && d.seed.length === 2 ? k + 1 + '-RAUND' : ['1-YARIM FINAL', '2-YARIM FINAL', 'FINAL'][k] || '';
}
function duelPaint() {
  const el = $('duelBox');
  if (!el) return;
  const s = curStage(),
    d = (SES.meta || {}).duel;
  if (stKind(SES.plan, s) !== 'D' || !d || d.s !== s || SES.idx < 0) {
    el.innerHTML = '';
    return;
  }
  const D = SCR.duelX(
      semScore(true),
      curList(),
      d.seed || [],
      SES.idx + (SES.revealed ? 1 : 0),
      (SES.meta || {}).ind ? 1 : 0,
    ),
    k = Math.floor(SES.idx / 3),
    R = D.r[k];
  if (!R) {
    el.innerHTML = '';
    return;
  }
  if (R.m) {
    el.innerHTML =
      '<div style="text-align:center;letter-spacing:3px;font-weight:900;color:var(--gold)">⚔️ ' +
      (R.ph === 'sw' ? 'SWISS · RAUND ' + (k + 1) + '/' + D.sw : R.ph === 'sf' ? 'YARIM FINAL' : 'FINAL') +
      ' · ' +
      ((SES.idx % 3) + 1) +
      '/3</div>' +
      R.m
        .slice(0, 12)
        .map(
          m =>
            '<div style="margin:3px 0">' +
            esc(m.a) +
            ' <b>' +
            m.x +
            ':' +
            m.y +
            '</b> ' +
            esc(m.b === '~' ? '👤 Soya' : m.b) +
            (m.w ? ' → 🏆 ' + esc(m.w === '~' ? 'Soya' : m.w) : '') +
            '</div>',
        )
        .join('');
    return;
  } // 22.10: Swiss
  const box = (x, w) =>
    '<div class="duelT' +
    (w ? ' win' : '') +
    '"><div style="font-weight:900;font-size:22px">' +
    esc(x.t) +
    '</div><div class="p">' +
    (x.a ? x.pct + '%' : '—') +
    '</div><div class="dim">⚡ ' +
    (x.a ? (x.ms / 1000).toFixed(1) + ' s' : '—') +
    ' · ' +
    x.a +
    ' javob</div></div>';
  el.innerHTML =
    '<div style="text-align:center;letter-spacing:3px;font-weight:900;color:var(--gold)">⚔️ ' +
    duelName(D, k) +
    ' · ' +
    ((SES.idx % 3) + 1) +
    '/3</div><div class="duelBox">' +
    box(R.a, R.w === R.a.t) +
    '<div style="font-size:34px;font-weight:900">VS</div>' +
    box(R.b, R.w === R.b.t) +
    '</div>' +
    (R.w
      ? '<div style="text-align:center;font-weight:900;font-size:20px;color:var(--ok)">🏆 ' +
        esc(R.w) +
        (k < 2 && D.seed.length > 2 ? ' finalga chiqdi!' : D.champ ? ' — chempion!' : ' raundni yutdi!') +
        '</div>'
      : '');
}
function duelHTML(d) {
  if (d && d.sw)
    return d.champ
      ? '<div class="lockbox" style="margin-top:12px;font-size:22px;font-weight:900">⚔️ Duel chempioni: ' +
          esc(d.champ) +
          '</div>'
      : ''; // 22.10: Swiss — faqat chempion
  if (!d || !d.r || !d.r.length) return '';
  return (
    '<div class="lockbox" style="text-align:left;margin-top:12px"><div style="font-weight:900;letter-spacing:2px;color:var(--gold);margin-bottom:6px">⚔️ DUEL NATIJASI</div>' +
    d.r
      .map(
        x =>
          '<div style="margin:4px 0">' +
          esc(duelName(d, x.k)) +
          ': <b>' +
          esc(x.a.t) +
          '</b> ' +
          x.a.pct +
          '% — ' +
          x.b.pct +
          '% <b>' +
          esc(x.b.t) +
          '</b>' +
          (x.w ? ' → 🏆 ' + esc(x.w) : '') +
          '</div>',
      )
      .join('') +
    (d.champ
      ? '<div style="font-size:26px;font-weight:900;margin-top:8px">🏆 Chempion: ' + esc(d.champ) + '</div>'
      : '') +
    '</div>'
  );
}

/* ---------- bosqich yakuni: jamoaviy dalillar (v15) ----------
   Server hisoblaydi (ses.push ph='se'): har jamoa % (to‘g‘ri ÷ javob) ≥ chegara (BLITS 50, BRIFING 60, EKSPERTIZA 70) — dalil shu jamoaga ochiladi.
   Ocha olmagan jamoa dalilni ochgan jamoadan «sotib oladi» (−5 / sotuvchiga +5); o‘qituvchi jamoaga majburan ochishi mumkin. Eng yaxshi ishtirokchi — +3. */
function stageEnd() {
  if (ltick) clearInterval(ltick);
  stopAdvance();
  const s = curStage();
  SES.ph = 'se';
  SES.revealed = false;
  SES.res[s] = Object.assign({}, SES.res[s] || {}, { wait: 1 });
  svSes();
  renderStageEnd();
  pushState().then(r => {
    if (!SES || SES.ph !== 'se') return;
    if (r && r.res) {
      SES.res[s] = r.res;
      svSes();
      pollTick();
    } else delete SES.res[s].wait;
    renderStageEnd();
    if (r && r.res && r.res.ne) confetti(70);
  });
}
function seApply(r, s) {
  if (r && r.ok) {
    SES.res[s] = r.res;
    if (SES.meta && r.buys) SES.meta.buys = r.buys;
    SES._sc = null;
    svSes();
    pollTick();
    renderStageEnd();
    confetti(40);
  } else uiInfo('Bajarilmadi', 'Server javobi: ' + esc((r && r.err) || 'aloqa'));
}
async function forceUnlock(team) {
  const s = curStage();
  const id = SES.mid + 'e' + STAGE_EV[s];
  if (
    !(await uiConfirm(
      'Majburan ochish',
      esc((evGet(id) || {}).n || '') +
        ' dalili <b>' +
        esc(team === '*' ? 'barcha jamoalar' : team) +
        '</b>ga natijadan qat’i nazar ochilsinmi?',
      'Ochish',
    ))
  )
    return;
  let r;
  try {
    r = await admRoom({ a: 'ses.unlock', room: SES.room, team, stg: s });
  } catch (e) {}
  seApply(r, s);
}
async function buyEv(team, from) {
  const s = curStage();
  if (
    !(await uiConfirm(
      'Dalil sotib olish',
      '<b>' +
        esc(team) +
        '</b> dalilni <b>' +
        esc(from) +
        '</b> jamoasidan sotib oladi: ' +
        esc(team) +
        ' −5 ball, ' +
        esc(from) +
        ' +5 ball.',
      'Sotib olish',
    ))
  )
    return;
  let r;
  try {
    r = await admRoom({ a: 'ses.buy', room: SES.room, team, from, stg: s });
  } catch (e) {}
  seApply(r, s);
}
function renderStageEnd() {
  showOnly('stageWrap');
  const s = curStage();
  const r = SES.res[s] || { pct: 0 };
  $('seTtl').textContent = KM(s)[1] + ' ' + KM(s)[0] + ' yakunlandi';
  teamGauge('gaugeSE', s, true);
  let h = '';
  const ev = STAGE_EV[s] ? SES.mid + 'e' + STAGE_EV[s] : '',
    T = r.t || {},
    teams = (GR[SES.gr] || {}).teams || [];
  if (r.wait) h = '<div class="lockbox"><div class="dim">⏳ Natija hisoblanmoqda…</div></div>';
  else if (ev) {
    const op = teams.filter(t => (T[t] || {}).o),
      cl = teams.filter(t => !(T[t] || {}).o);
    if (op.length) {
      const d = evGet(ev);
      h +=
        '<div class="dim" style="font-size:13px;letter-spacing:2px;color:var(--gold);margin-bottom:6px">🔓 DALIL OCHILDI: ' +
        esc(op.join(', ')) +
        '</div>' +
        docBig(d);
    } else
      h +=
        '<div class="lockbox"><div style="font-size:50px">🔒</div><div style="font-size:22px;font-weight:900">' +
        esc((evGet(ev) || {}).n) +
        ' hech bir jamoaga ochilmadi</div></div>';
    h +=
      '<table class="seT">' +
      teams
        .map(t => {
          const x = T[t] || { p: 0 };
          const sell = op.filter(o => o !== t && !(T[o] || {}).by); // sotib olingan dalil qayta sotilmaydi
          return (
            '<tr><td style="font-weight:900">' +
            esc(t) +
            '</td><td style="text-align:right;font-weight:900;color:' +
            ((x.p || 0) >= (r.th || 0) ? 'var(--ok)' : 'var(--gold)') +
            '">' +
            (x.p || 0) +
            '%</td><td>' +
            (x.o
              ? '🔓' +
                (x.by
                  ? ' <span class="dim">sotib oldi ← ' + esc(x.by) + '</span>'
                  : x.f
                    ? ' <span class="dim">o‘qituvchi ochdi</span>'
                    : '')
              : '🔒') +
            '</td><td style="text-align:right">' +
            (x.o
              ? ''
              : sell
                  .map(
                    o =>
                      '<button class="btn ghost" data-t="' +
                      esc(t) +
                      '" data-f="' +
                      esc(o) +
                      '" data-act="buyEv(this.dataset.t,this.dataset.f)">🛒 ← ' +
                      esc(o) +
                      '</button> ',
                  )
                  .join('') +
                '<button class="btn ghost" data-t="' +
                esc(t) +
                '" data-act="forceUnlock(this.dataset.t)">Majburan ochish</button>') +
            '</td></tr>'
          );
        })
        .join('') +
      '</table>' +
      '<div class="dim" style="font-size:12px;margin-top:6px">Chegara: ' +
      (r.th || 0) +
      '% (jamoaning shu bosqichdagi to‘g‘ri ÷ javob). Sotib olish: oluvchi −5, sotuvchi +5 ball.</div>';
  } else if ('TJD'.includes(stKind(SES.plan, s)))
    h =
      '<div class="lockbox"><div style="font-size:50px">' +
      KM(s)[1] +
      '</div><div style="font-size:22px;font-weight:900">' +
      esc(KM(s)[0]) +
      ' yakunlandi</div></div>';
  else
    h =
      '<div class="lockbox"><div style="font-size:50px">' +
      (s === 'z' ? '👁️' : '🗃️') +
      '</div><div style="font-size:22px;font-weight:900">' +
      (s === 'z' ? 'Verdikt chiqarildi' : 'Kartoteka yopildi') +
      '</div><div class="dim" style="margin-top:6px">' +
      (s === 'z'
        ? 'Endi har bir talaba «SOYA kim?» deb ovoz beradi.'
        : 'Oldinda — VERDIKT: bugungi ishning yakuniy kazusi.') +
      '</div></div>';
  h += duelHTML(r.duel);
  if (r.mvp)
    h +=
      '<div class="mvpBox">⭐ <b>Eng yaxshi ishtirokchi:</b> ' +
      esc(r.mvp.n) +
      ' <span class="dim">· ' +
      esc(r.mvp.tm) +
      ' · ' +
      r.mvp.pts +
      ' ball · shaxsiy ligaga +3</span></div>';
  $('seDoc').innerHTML = h;
  $('seDoc').dataset.k = JSON.stringify(r);
  const nx = STAGES[SES.si + 1];
  $('seNext').textContent = nx ? 'Keyingi bosqich: ' + KM(nx)[0] + ' ▶' : 'Gumon ovozini ochish ▶';
  renderTeamSide('teamSide2');
  exitsBox('exitBox2');
}
function seNext() {
  if (SES.si < STAGES.length - 1) {
    SES.si++;
    startStage();
  } else openVote();
}

/* ---------- gumon ovozi ---------- */
function openVote() {
  SES.ph = 'vote';
  SES.revealed = false;
  svSes();
  pushState();
  renderVote();
}
function voteCounts() {
  const oid = 'vote_' + SES.mid;
  const seen = {};
  const cnt = CASE.gumon.map(() => 0);
  let n = 0;
  SES.answers.forEach(a => {
    if (a.q !== oid || seen[a.sid]) return;
    seen[a.sid] = 1;
    const i = Number(a.a);
    if (i >= 0 && i < cnt.length) {
      cnt[i]++;
      n++;
    }
  });
  return { cnt, n };
}
function renderVote() {
  showOnly('voteWrap');
  const { cnt, n } = voteCounts();
  const closed = SES.ph === 've';
  const mx = Math.max(1, ...cnt);
  $('voteCnt').textContent = n + ' / ' + activeStudents().length + ' ovoz';
  $('voteList').innerHTML = CASE.gumon
    .map((id, i) => {
      const p = person(id);
      return (
        '<div class="lopt"><div class="fill" style="width:' +
        (closed ? (cnt[i] / mx) * 100 : 0) +
        '%"></div><div class="lt">' +
        esc(p.q) +
        '</div><div><div style="font-weight:800">' +
        esc(p.ism) +
        '</div><div class="dim" style="font-size:.7em">' +
        esc(p.rol) +
        '</div></div><div class="cnt">' +
        (closed ? cnt[i] : '') +
        '</div></div>'
      );
    })
    .join('');
  $('voteBtn').textContent = closed ? 'Seminarni yakunlash 🏁' : 'Ovozni yopish va natijani ko‘rsatish';
}
function voteBtn() {
  if (SES.ph === 'vote') {
    SES.ph = 've';
    svSes();
    pushState();
    renderVote();
    confetti(30);
  } else endSession();
}

/* ---------- dalillar taxtasi (proyektor) ---------- */
function docBig(d) {
  if (!d) return '';
  return (
    '<div class="doc big"><div class="dh"><span>' +
    esc(d.n) +
    ' · ' +
    esc(String(d.tur).toUpperCase()) +
    '</span><span>' +
    esc(d.sana) +
    '</span></div><div class="ds">' +
    esc(d.sarlavha) +
    '</div><div class="dm">' +
    esc(d.matn) +
    '</div></div>'
  );
}
function showDoc(id) {
  const d = evGet(id);
  if (!d) return;
  $('raceIn').innerHTML =
    docBig(d) + '<div class="dim" style="text-align:center;margin-top:12px">Yopish uchun bosing</div>';
  $('race').classList.add('on');
  stopAdvance();
}
function showBoard() {
  const g = SES ? SES.gr : selGr;
  const E = evOpenFrom((GR[g] || {}).open);
  let h =
    '<h2 style="text-align:center;font-size:30px;margin-bottom:6px">📁 Tergov taxtasi · ' +
    g +
    '</h2><div class="dim" style="text-align:center;margin-bottom:16px">' +
    esc(CASE.nom) +
    ' · ochilgan dalillar: ' +
    E.size +
    '</div><div class="board">';
  MISSIONS.forEach(m => {
    (CASE.m[m.id] || { ev: [] }).ev.forEach(e => {
      if (!E.has(e.id)) return;
      const d = evGet(e.id);
      h +=
        '<div class="bcard" data-act="docOpenS(event,\'' +
        e.id +
        '\')"><div class="bn">' +
        esc(d.n) +
        '</div><div class="bt">' +
        esc(d.sarlavha) +
        '</div><div class="dim" style="font-size:12px">' +
        esc(d.tur) +
        '</div></div>';
    });
  });
  h +=
    '</div><div class="board" style="margin-top:14px">' +
    CASE.shaxslar
      .map(
        p =>
          '<div class="bcard person"><div class="bn">' +
          esc(p.q) +
          '</div><div class="bt">' +
          esc(p.ism) +
          '</div><div class="dim" style="font-size:12px">' +
          esc(p.rol) +
          '</div></div>',
      )
      .join('') +
    '</div><div class="dim" style="text-align:center;margin-top:14px">Yopish uchun bosing</div>';
  $('raceIn').innerHTML = h;
  $('race').classList.add('on');
  stopAdvance();
}
function showRace() {
  const G = GR[SES.gr] || { teams: [] };
  const t = teamScores().teams;
  (G.teams || []).forEach(n => {
    if (!t[n]) t[n] = { name: n, auto: 0 };
  });
  const arr = Object.values(t)
    .filter(x => x.name !== '—')
    .sort((a, b) => b.auto - a.auto);
  const mx = Math.max(1, ...arr.map(x => x.auto));
  $('raceIn').innerHTML =
    '<h2 style="text-align:center;font-size:34px;margin-bottom:20px">🏁 POYGA</h2>' +
    arr
      .map(
        (x, i) =>
          '<div class="rrow"><div class="nm">' +
          esc(x.name) +
          '</div><div class="rb"><i data-w="' +
          (x.auto / mx) * 100 +
          '" style="background:' +
          TEAMCOL[i % TEAMCOL.length] +
          '"></i></div><b>' +
          x.auto +
          '</b></div>',
      )
      .join('') +
    '<div class="dim" style="text-align:center;margin-top:16px">Yopish uchun bosing</div>';
  $('race').classList.add('on');
  stopAdvance();
  setTimeout(() => {
    document.querySelectorAll('#raceIn .rb i').forEach(el => {
      el.style.width = el.dataset.w + '%';
    });
  }, 60);
}
function closeRace() {
  $('race').classList.remove('on');
  if (SES && SES.ph === 'q' && SES.revealed && !SES.paused) startAdvance();
}
function showQrBig() {
  if (!SES || !SES.url) return;
  $('raceIn').innerHTML =
    '<div style="text-align:center"><div style="font-size:clamp(44px,10vw,120px);font-weight:900;letter-spacing:10px;color:var(--gold);line-height:1">' +
    SES.room +
    '</div><div id="qrHuge" style="display:flex;justify-content:center;margin:22px 0"></div><div class="dim" style="font-size:17px">' +
    SES.url.replace(/^https?:\/\//, '') +
    '</div><div class="dim" style="margin-top:14px">Yopish uchun bosing</div></div>';
  try {
    if (window.QRCode) new QRCode($('qrHuge'), { text: SES.url, width: 380, height: 380 });
  } catch (e) {}
  $('race').classList.add('on');
}
function confetti(n) {
  const em = ['✨', '🎉', '⭐', '🟡'];
  for (let i = 0; i < (n || 60); i++) {
    const d = document.createElement('div');
    d.className = 'cf';
    d.textContent = em[i % 4];
    d.style.left = Math.random() * 100 + 'vw';
    d.style.animationDuration = 2.2 + Math.random() * 1.8 + 's';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 4400);
  }
}

/* ---------- yakun ---------- */
function allIds() {
  return STAGES.reduce((a, s) => a.concat(SES.stages[s] || []), []);
}
function endSession() {
  if (ltick) clearInterval(ltick);
  stopAdvance();
  if (GR[SES.gr]) GR[SES.gr].live = null;
  SES.ph = 'end';
  const room = SES.room;
  admRoom({ a: 'ses.end', room, void: SES.void || [] })
    .then(r => {
      if (r && r.rec) {
        if (SES) SES.recId = r.rec.id;
        svSes();
        archPut(r.rec);
      } else archSave(teamScores(), null, true);
    })
    .catch(() => archSave(teamScores(), null, true))
    .finally(() => {
      pollTick().finally(() => {
        if (SES && SES.poll) {
          clearInterval(SES.poll);
          SES.poll = null;
        }
        twsStop();
      });
    });
  {
    const G = GR[SES.gr];
    if (!G.open.includes(SES.mid)) setOpen(SES.gr, G.open.concat([SES.mid]));
  }
  endRender(true);
}
/* Yakun ekranini chizish (ball qo'lda tuzatilganda qayta chaqiriladi) */
function endRender(first) {
  showOnly('finalWrap');
  const sc = teamScores();
  const teams = Object.values(sc.teams)
    .filter(x => x.name !== '—')
    .sort((a, b) => b.auto - a.auto);
  if (teams.length) {
    $('winBox').innerHTML =
      '<div style="font-size:64px">🏆</div><div style="font-size:30px;font-weight:900;color:var(--gold)">' +
      esc(teams[0].name) +
      '</div><div class="dim">seminar g‘olibi</div>';
    if (first) confetti(80);
  }
  const mx = Math.max(1, ...teams.map(x => x.auto));
  $('finTeams').innerHTML =
    teams
      .map(
        (x, i) =>
          '<div class="tchip" style="padding:12px"><span style="width:26px;font-weight:900">' +
          (i + 1) +
          '</span><span style="min-width:90px;text-align:left;font-weight:900">' +
          esc(x.name) +
          '</span><div class="bar"><i style="width:' +
          (Math.max(0, x.auto) / mx) * 100 +
          '%;background:' +
          TEAMCOL[i % TEAMCOL.length] +
          '"></i></div><b>' +
          x.auto +
          '</b>' +
          (x.adj
            ? '<span class="dim" style="font-size:11px;margin-left:4px">(' + (x.adj > 0 ? '+' : '') + x.adj + ')</span>'
            : '') +
          '<div class="stepper" style="margin-left:8px"><button data-t="' +
          esc(x.name) +
          '" data-act="adjTeam(this.dataset.t,-0.5)">−</button><button data-t="' +
          esc(x.name) +
          '" data-act="adjTeam(this.dataset.t,0.5)">+</button></div></div>',
      )
      .join('') +
    '<div class="dim" style="font-size:11.5px;margin-top:6px">− / + bilan jamoa balliga qo‘lda tuzatish kiritishingiz mumkin (ligaga shu ball qo‘shiladi).</div><div class="dim" style="font-size:11.5px;margin-top:6px;line-height:1.4">' +
    esc(legendHTML()) +
    '</div>';
  const stu = sc.students.sort((a, b) => b.pts - a.pts);
  let fh =
    '<h3>Bosqichlar</h3><table>' +
    STAGES.map(s => {
      const r = SES.res[s] || {};
      const T = r.t || {},
        op = Object.keys(T).filter(t => T[t].o);
      return (
        '<tr><td>' +
        KM(s)[1] +
        ' ' +
        KM(s)[0] +
        '</td><td style="text-align:right;font-weight:900;color:var(--gold)">' +
        (r.pct || 0) +
        '%</td><td class="dim">' +
        (STAGE_EV[s]
          ? op.length
            ? '🔓 ' + esc((evGet(SES.mid + 'e' + STAGE_EV[s]) || {}).n || '') + ': ' + esc(op.join(', '))
            : '🔒'
          : '') +
        (r.mvp ? ' · ⭐ ' + esc(r.mvp.n) : '') +
        '</td></tr>'
      );
    }).join('') +
    '</table>';
  fh +=
    '<h3 style="margin-top:20px">Faol talabalar</h3><table>' +
    stu
      .slice(0, 40)
      .map(
        (s, i) =>
          '<tr><td style="width:30px">' +
          (i + 1) +
          '</td><td>' +
          esc(s.name) +
          (s.mvp ? ' ⭐' + (s.mvp > 1 ? '×' + s.mvp : '') : '') +
          (s.ex ? ' <span style="color:var(--bad)">⚠' + s.ex + '</span>' : '') +
          '</td><td class="dim">' +
          esc(s.team) +
          '</td><td class="dim">' +
          s.ok +
          ' / ' +
          allIds().length +
          '</td><td style="text-align:right;font-weight:900;color:var(--gold)">' +
          s.pts +
          '</td></tr>',
      )
      .join('') +
    '</table>';
  const qa = allIds()
    .filter(id => !(SES.void || []).includes(id))
    .map(id => {
      const qq = Q[id];
      const ans = SES.answers.filter(a => String(a.q) === id);
      if (!ans.length) return null;
      const okN = ans.filter(a => ansOk(a)).length;
      return { id, t: plainT(qq), wrong: Math.round((1 - okN / ans.length) * 100), n: ans.length };
    })
    .filter(Boolean)
    .sort((a, b) => b.wrong - a.wrong);
  if (qa.length)
    fh +=
      '<h3 style="margin-top:20px">Eng qiyin savollar (xato %)</h3><table>' +
      qa
        .slice(0, 8)
        .map(
          x =>
            '<tr><td style="font-size:13px">' +
            esc(x.t.slice(0, 110)) +
            (x.t.length > 110 ? '…' : '') +
            '</td><td style="text-align:right;width:70px;font-weight:900;color:' +
            (x.wrong >= 50 ? 'var(--bad)' : 'var(--gold)') +
            '">' +
            x.wrong +
            '%</td></tr>',
        )
        .join('') +
      '</table>';
  const vc = voteCounts();
  if (vc.n)
    fh +=
      '<h3 style="margin-top:20px">Gumon ovozi (' +
      vc.n +
      ')</h3><table>' +
      CASE.gumon
        .map(
          (id, i) =>
            '<tr><td>' +
            esc(person(id).ism) +
            '</td><td style="text-align:right;font-weight:900">' +
            vc.cnt[i] +
            '</td></tr>',
        )
        .join('') +
      '</table>';
  fh +=
    '<h3 style="margin-top:20px">Davomat (' +
    stu.length +
    ')</h3><div style="display:flex;flex-wrap:wrap;gap:6px">' +
    stu.map(s => '<span class="tchip" style="margin:0">' + esc(s.name) + '</span>').join('') +
    '</div>';
  fh += '<div style="margin-top:18px"><button class="btn ghost" data-act="csvOut()">⬇ CSV yuklab olish</button></div>';
  $('finStudents').innerHTML = fh;
  $('toLigaBtn').disabled = !!SES.added;
  $('toLigaBtn').textContent = SES.added ? '✅ Ligaga qo‘shildi' : 'Natijani ligaga qo‘shish';
  if (first) svSes(); // v10: arxivni server yozadi (ses.end javobi) — xato bo'lsa archSave zaxira sifatida
}

/* ---------- sessiyalar arxivi ---------- */
// v10: server yozgan arxiv yozuvini mahalliy ro'yxatga qo'yish (shu xonaning eski nusxasi almashtiriladi)
// v15: arxivda mavzu nomi — o‘quv dasturidagi «N-mavzu. …» (eski yozuvlarda boshqa nom bo‘lsa ham)
function mnomR(r) {
  const m = MISSIONS.find(x => x.id === r.mid);
  return m ? Number(m.n) + '-mavzu. ' + m.nom : r.mnom || r.mid || '';
}
function archPut(rec) {
  const A = ld('arch', []).filter(x => x.id !== rec.id && !(x.room === rec.room && !x.srv));
  A.unshift(rec);
  A.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  sv('arch', A.slice(0, 150));
}
function archSave(sc, qa, fallback) {
  if (!fallback) return;
  if (!qa)
    qa = allIds()
      .filter(id => !(SES.void || []).includes(id))
      .map(id => {
        const ans = SES.answers.filter(a => String(a.q) === id);
        if (!ans.length) return null;
        const okN = ans.filter(a => ansOk(a)).length;
        return { id, t: plainT(Q[id]), wrong: Math.round((1 - okN / ans.length) * 100), n: ans.length };
      })
      .filter(Boolean);
  try {
    const ids = allIds();
    const okFor = (s, id) => {
      if ((SES.void || []).includes(id)) return '-';
      const a = SES.answers.find(x => x.sid === s.sid && String(x.q) === id);
      if (!a) return '-';
      return ansOk(a) ? '1' : '0';
    };
    const vid = 'vote_' + SES.mid;
    const votes = {};
    SES.answers.forEach(a => {
      if (a.q === vid && votes[a.name] === undefined) votes[a.name] = Number(a.a);
    });
    const rec = {
      id: SES.room + '_' + Date.now(),
      d: new Date().toISOString().slice(0, 10),
      ts: Date.now(),
      v: 6,
      gr: SES.gr,
      mid: SES.mid,
      mnom: (m => (m ? Number(m.n) + '-mavzu. ' + m.nom : SES.mid))(MISSIONS.find(m => m.id === SES.mid)),
      room: SES.room,
      nQ: ids.length,
      teams: Object.values(sc.teams)
        .filter(t => t.name !== '—')
        .map(t => ({ name: t.name, auto: t.auto }))
        .sort((a, b) => b.auto - a.auto),
      studs: sc.students.map(s => ({ n: s.name, tm: s.team, p: s.pts, ok: ids.map(id => okFor(s, id)).join('') })),
      qs: ids.map(id => {
        const qq = Q[id];
        const f = qa.filter(x => x.id === id)[0];
        return { t: plainT(qq).slice(0, 120), w: f ? f.wrong : null, n: f ? f.n : 0 };
      }),
      res: SES.res,
      votes,
      void: SES.void || [],
      adj: SES.adj || {},
    };
    const A = ld('arch', []);
    A.unshift(rec);
    sv('arch', A.slice(0, 120));
    adm({ a: 'arch.add', rec }).catch(() => {});
  } catch (e) {}
}
/* Serverdagi arxivni tortib, mahalliy nusxa bilan birlashtirish */
/* Serverdagi arxivni tortib, mahalliy nusxa bilan birlashtirish; faqat mahalliyda borlarini serverga yuborish */
async function pullArch(pushLocal) {
  try {
    const r = await adm({ a: 'arch.list' });
    if (!r.ok) return false;
    const srv = {};
    r.list.forEach(x => {
      if (x && x.id) srv[x.id] = 1;
    });
    const loc = ld('arch', []);
    if (pushLocal)
      loc.forEach(x => {
        if (x && x.id && !srv[x.id]) adm({ a: 'arch.add', rec: x }).catch(() => {});
      });
    // v10: server yozuvi bor xonaning mahalliy (brauzer) nusxasi ko'rsatilmaydi
    const srvRooms = new Set(r.list.filter(x => x && x.srv).map(x => x.room));
    const seen = {},
      all = [];
    r.list.concat(loc.filter(x => !(x && !x.srv && srvRooms.has(x.room)))).forEach(x => {
      if (x && x.id && !seen[x.id]) {
        seen[x.id] = 1;
        all.push(x);
      }
    });
    all.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    sv('arch', all.slice(0, 150));
    return true;
  } catch (e) {
    return false;
  }
}
let archOpen = null;
function renderArch() {
  const el = $('arch');
  const A = ld('arch', []);
  if (archOpen !== null && A[archOpen]) return renderArchOne(A[archOpen]);
  let h = '<div class="glass card"><h2>📁 Sessiyalar arxivi</h2>';
  if (!A.length) {
    h +=
      '<div class="dim" style="font-size:14px">Hali saqlangan sessiya yo\'q. Har bir sessiya yakunlangach shu yerga tushadi.</div><div id="orphBox"></div></div>';
    el.innerHTML = h;
    renderOrphans();
    return;
  }
  h +=
    '<div class="dim" style="font-size:13px;margin-bottom:10px">' +
    A.length +
    ' ta sessiya saqlangan. Ochish uchun qatorni bosing.</div>';
  h +=
    "<table><tr><th>Sana</th><th>Guruh</th><th>Missiya</th><th>G'olib</th><th>Talaba</th><th></th></tr>" +
    A.map(
      (r, i) =>
        '<tr style="cursor:pointer" data-act="openArch(' +
        i +
        ')"><td>' +
        esc(r.d) +
        '</td><td style="font-weight:800">' +
        esc(r.gr) +
        '</td>' +
        '<td style="font-size:13px">' +
        esc(mnomR(r)) +
        '</td><td style="font-weight:800;color:var(--gold)">' +
        esc(((r.teams || [])[0] || {}).name || '—') +
        '</td>' +
        '<td>' +
        (r.studs || []).length +
        '</td><td class="dim">ochish ▸</td></tr>',
    ).join('') +
    '</table>';
  h +=
    '<div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--line)"><div class="dim" style="font-size:12px;letter-spacing:1px;margin-bottom:8px">SEMESTR JURNALI (EXCEL)</div><div style="display:flex;gap:10px;flex-wrap:wrap">' +
    GROUPS.map(
      g => '<button class="btn ghost" data-act="xlsxJournal(\'' + g + '\',this)">⬇ ' + g + ' jurnali (.xlsx)</button>',
    ).join('') +
    '</div></div>';
  h +=
    '<div id="orphBox"></div><div style="margin-top:14px"><button class="btn ghost" style="color:var(--bad)" data-act="archClear()">🗑 Arxivni tozalash</button></div></div>';
  el.innerHTML = h;
  renderOrphans();
}
function openArch(i) {
  archOpen = i;
  renderArch();
}
// v10: davomatni qo'lda tuzatish (serverda saqlanadi, jurnalga tushadi)
async function archAtt(name, v) {
  const A = ld('arch', []),
    r = A[archOpen];
  if (!r) return;
  try {
    const x = await adm({ a: 'arch.att', id: r.id, att: { [name]: v } });
    if (!x.ok) {
      uiInfo('Xato', 'Saqlanmadi: ' + esc(x.err || ''));
      return;
    }
    r.att = x.att;
    sv('arch', A);
    renderArch();
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
}
async function archAttAdd() {
  const v = await uiAsk({
    title: 'Darsda bo‘lgan talaba',
    text: 'Familiya va ism (jurnaldagi kabi).',
    ok: 'Qo‘shish',
    fields: [{ id: 'n', label: 'Familiya Ism', max: 40 }],
    check: v => (v.n.trim().split(/\s+/).length < 2 ? 'Familiya va ismni yozing' : ''),
  });
  if (v) archAtt(v.n.trim().replace(/\s+/g, ' '), 1);
}
// v10: log da bor, lekin arxivga tushmagan seminarlar (masalan, xona yozuvi o'chib ketgan)
async function renderOrphans() {
  const box = $('orphBox');
  if (!box) return;
  let r;
  try {
    r = await adm({ a: 'arch.orphans' });
  } catch (e) {
    return;
  }
  if (!r || !r.ok || !r.list.length) {
    box.innerHTML = '';
    return;
  }
  box.innerHTML =
    '<div style="margin-top:18px;padding:14px;border:1px solid var(--gold);border-radius:12px"><div style="font-weight:900;color:var(--gold);margin-bottom:6px">⚠ Arxivga tushmagan seminarlar (' +
    r.list.length +
    ')</div><div class="dim" style="font-size:12.5px;margin-bottom:8px">Javoblar serverda bor, lekin natija arxivlanmagan. Guruhni tanlab tiklang.</div><table>' +
    r.list
      .map(
        x =>
          '<tr><td style="font-weight:800">' +
          esc(x.room) +
          '</td><td>' +
          esc(new Date(x.t0 + 5 * 3600e3).toISOString().slice(0, 10)) +
          '</td><td>' +
          esc(x.mid || '?') +
          '</td><td class="dim">' +
          x.n +
          ' talaba · ' +
          x.a +
          ' javob</td><td>' +
          (x.gr
            ? '<button class="pill" data-act="archRescue(\'' +
              x.room +
              "','" +
              esc(x.gr) +
              '\')">' +
              esc(x.gr) +
              ' — tiklash</button>'
            : GROUPS.map(
                g => '<button class="pill" data-act="archRescue(\'' + x.room + "','" + g + '\')">' + g + '</button>',
              ).join(' ')) +
          '</td></tr>',
      )
      .join('') +
    '</table></div>';
}
async function archRescue(room, gr) {
  if (
    !(await uiConfirm(
      'Seminarni tiklash',
      'Xona <b>' + esc(room) + '</b> natijasi <b>' + esc(gr) + '</b> guruhi arxiviga yoziladi.',
      'Tiklash',
    ))
  )
    return;
  try {
    const r = await adm({ a: 'arch.rescue', room, gr });
    if (!r.ok) {
      uiInfo('Xato', 'Tiklab bo‘lmadi: ' + esc(r.err || ''));
      return;
    }
    archPut(r.rec);
    renderArch();
    if (
      !r.rec.liga &&
      (await uiConfirm('Ligaga qo‘shish', 'Natija arxivga yozildi. Jamoa ballari ligaga ham qo‘shilsinmi?', 'Qo‘shish'))
    ) {
      const x = await adm({ a: 'ses.liga', id: r.rec.id });
      if (x.ok) {
        if (x.rec) archPut(x.rec);
        const c = await adm({ a: 'cfg' });
        if (c.ok) applyCfg(c.groups);
        renderArch();
      }
    }
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
}
function archBack() {
  archOpen = null;
  renderArch();
}
async function archClear() {
  if (
    !(await uiConfirm(
      'Arxivni tozalash',
      'Butun sessiyalar arxivi serverdan ham o‘chiriladi. Avval <b>to‘liq zaxira fayli</b> kompyuteringizga yuklab olinadi.',
      'Zaxirani olib, davom etish',
    ))
  )
    return;
  const m = document.createElement('div');
  m.id = 'bkMsg';
  if (!$('bkMsg')) document.body.appendChild(m);
  const ok = await bkDownload(null);
  if (m.parentNode) m.remove();
  if (!ok) {
    uiInfo('To‘xtatildi', 'Zaxira olinmadi — arxiv o‘chirilmadi.');
    return;
  }
  const v = await uiAsk({
    title: 'Oxirgi tasdiq',
    text: 'Zaxira yuklab olindi. O‘chirish uchun <b>TOZALASH</b> deb yozing.',
    ok: 'O‘chirish',
    fields: [{ id: 'w', label: 'Tasdiq so‘zi', max: 10 }],
    check: v => (v.w.trim().toUpperCase() !== 'TOZALASH' ? '«TOZALASH» deb yozing' : ''),
  });
  if (!v) return;
  try {
    const r = await adm({ a: 'arch.clear', confirm: 'TOZALASH' });
    if (!r.ok) {
      uiInfo('Xato', 'O‘chirib bo‘lmadi: ' + esc(r.err || ''));
      return;
    }
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
    return;
  }
  sv('arch', []);
  archOpen = null;
  renderArch();
}
function renderArchOne(r) {
  const mx = Math.max(1, ...r.teams.map(x => x.auto));
  let h =
    '<div class="glass card"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
    '<button class="pill" data-act="archBack()">◂ Orqaga</button>' +
    '<h2 style="margin:0">' +
    esc(r.d) +
    ' · ' +
    esc(r.gr) +
    ' · ' +
    esc(mnomR(r)) +
    '</h2>' +
    '<div class="sp" style="flex:1"></div><span class="dim" style="font-size:13px">xona ' +
    esc(r.room) +
    ' · ' +
    Number(r.nQ) +
    ' savol</span></div>';
  h +=
    '<h3 style="margin-top:18px">Jamoalar</h3>' +
    r.teams
      .map(
        (x, i) =>
          '<div class="tchip" style="padding:12px"><span style="width:26px;font-weight:900">' +
          (i + 1) +
          '</span>' +
          '<span style="min-width:90px;text-align:left;font-weight:900">' +
          esc(x.name) +
          '</span><div class="bar"><i style="width:' +
          (Math.max(0, x.auto) / mx) * 100 +
          '%;background:' +
          TEAMCOL[i % TEAMCOL.length] +
          '"></i></div><b>' +
          x.auto +
          '</b></div>',
      )
      .join('') +
    (r.sc === 100
      ? '<div class="dim" style="font-size:11.5px">100 ballik shkala (v15) · ⭐ eng yaxshi ishtirokchi · ⚠ ilovadan chiqishlar</div>'
      : '');
  const stu = r.studs.slice().sort((a, b) => b.p - a.p),
    att = r.att || {};
  const extra = Object.keys(att).filter(n => att[n] === 1 && !r.studs.some(s => s.n === n));
  h +=
    '<h3 style="margin-top:20px">Talabalar (' +
    stu.length +
    ')' +
    (r.liga
      ? ' <span class="dim" style="font-size:12px">· ligaga qo‘shilgan' +
        (r.liga === 'auto' ? ' (avtomatik)' : '') +
        '</span>'
      : '') +
    '</h3><table><tr><th>#</th><th>Ism</th><th>Jamoa</th><th>To\'g\'ri</th><th style="text-align:right">Ball</th><th>Davomat</th></tr>' +
    stu
      .map((s, i) => {
        const c = (s.ok.match(/1/g) || []).length,
          here = att[s.n] !== 0;
        return (
          '<tr><td style="width:30px">' +
          (i + 1) +
          '</td><td>' +
          esc(s.n) +
          (s.mvp ? ' ⭐' + (s.mvp > 1 ? '×' + s.mvp : '') : '') +
          (s.ex ? ' <span style="color:var(--bad)" title="ilovadan chiqishlar">⚠' + Number(s.ex) + '</span>' : '') +
          '</td><td class="dim">' +
          esc(s.tm) +
          '</td>' +
          '<td class="dim">' +
          c +
          ' / ' +
          r.nQ +
          '</td><td style="text-align:right;font-weight:900;color:var(--gold)">' +
          s.p +
          '</td>' +
          (r.srv
            ? '<td><button class="pill" data-n="' +
              esc(s.n) +
              '" data-act="archAtt(this.dataset.n,' +
              (here ? 0 : 1) +
              ')">' +
              (here ? '✅ keldi' : '❌ kelmadi') +
              '</button></td>'
            : '<td class="dim">✅</td>') +
          '</tr>'
        );
      })
      .join('') +
    extra
      .map(
        n =>
          '<tr><td></td><td>' +
          esc(n) +
          '</td><td class="dim">—</td><td class="dim">qo‘lda</td><td></td><td><button class="pill" data-n="' +
          esc(n) +
          '" data-act="archAtt(this.dataset.n,null)">✅ keldi ✕</button></td></tr>',
      )
      .join('') +
    '</table>' +
    (r.srv
      ? '<div style="margin-top:8px"><button class="pill" data-act="archAttAdd()">+ Seminarga qo‘shilmagan, lekin darsda bo‘lgan talaba</button></div>'
      : '');
  const qs = r.qs
    .filter(x => x.w !== null)
    .slice()
    .sort((a, b) => b.w - a.w);
  if (qs.length)
    h +=
      '<h3 style="margin-top:20px">Savollar tahlili (xato %)</h3><table>' +
      qs
        .map(
          x =>
            '<tr><td style="font-size:13px">' +
            esc(x.t) +
            '</td>' +
            '<td style="text-align:right;width:70px;font-weight:900;color:' +
            (x.w >= 50 ? 'var(--bad)' : 'var(--gold)') +
            '">' +
            x.w +
            '%</td></tr>',
        )
        .join('') +
      '</table>';
  h +=
    '<div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">' +
    '<button class="btn ghost" data-act="archCsv(' +
    archOpen +
    ')">⬇ CSV</button>' +
    '<button class="btn ghost" data-act="archDiploma(' +
    archOpen +
    ')">🏅 Diplom</button></div></div>';
  $('arch').innerHTML = h;
}
function archCsv(i) {
  const r = ld('arch', [])[i];
  if (!r) return;
  const head = ['Ism', 'Jamoa', 'Ball'].concat(Array.from({ length: r.nQ }, (_, k) => 'S' + (k + 1)));
  const rows = r.studs
    .slice()
    .sort((a, b) => b.p - a.p)
    .map(s => [s.n, s.tm, s.p].concat(s.ok.split('').map(c => (c === '-' ? '' : c))));
  dlCsv([head].concat(rows), 'DOYSE_' + r.gr + '_' + r.d + '_' + r.room + '.csv');
}
function dlCsv(rows, name) {
  const csv = rows.map(rr => rr.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(';')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
}
function csvOut() {
  const sc = teamScores();
  const ids = allIds();
  const head = ['Ism', 'Jamoa', 'Ball', 'Eng yaxshi ishtirokchi', 'Chiqish'].concat(ids.map(id => id.slice(3)));
  const P = {};
  sc.sc.persons.forEach(p => {
    P[p.key] = p;
  });
  const rows = sc.sc.persons
    .slice()
    .sort((a, b) => b.p - a.p)
    .map(p =>
      [p.name, p.team, p.p, p.mvp || '', p.ex || ''].concat(
        ids.map(id => {
          const a = p.ans[id];
          if (!a) return '';
          return a.ok ? '1' : '0';
        }),
      ),
    );
  dlCsv([head].concat(rows), 'DOYSE_' + SES.gr + '_' + SES.mid + '_' + SES.room + '.csv');
}
/* ---------- S15: muhrlangan konvert ---------- */
async function openEnvelope() {
  const g = ligaG;
  const A = ld('arch', []).filter(r => r.gr === g && r.votes);
  if (!A.length) {
    alert(g + ' guruhida hali gumon ovozlari saqlanmagan.');
    return;
  }
  const list = CASE.gumon.map((id, i) => i + 1 + ') ' + person(id).ism).join('\n');
  const v = await xPrompt('Konvertni oching va unda yozilgan shaxs raqamini kiriting:\n\n' + list);
  if (v === null) return;
  const k = Number(v) - 1;
  if (!(k >= 0 && k < CASE.gumon.length)) {
    alert('Noto‘g‘ri raqam');
    return;
  }
  const last = A.slice().sort((a, b) => b.ts - a.ts)[0];
  const per = {};
  A.forEach(r => {
    Object.keys(r.votes).forEach(n => {
      const key = normNm(n);
      per[key] = per[key] || { n, ok: 0, tot: 0, team: '' };
      per[key].tot++;
      if (r.votes[n] === k) per[key].ok++;
      const st = (r.studs || []).find(x => normNm(x.n) === key);
      if (st) per[key].team = st.tm;
    });
  });
  const fin = Object.keys(last.votes).filter(n => last.votes[n] === k);
  const rows = Object.values(per).sort((a, b) => b.ok - a.ok);
  const h =
    '<div style="text-align:center"><div style="font-size:60px">🔏</div><h2 style="font-size:34px">SOYA — ' +
    esc(person(CASE.gumon[k]).ism) +
    '</h2>' +
    '<div class="dim" style="margin:6px 0 16px">Oxirgi ovozda (' +
    esc(last.mnom) +
    ', ' +
    last.d +
    ') to‘g‘ri topganlar: <b style="color:var(--gold)">' +
    fin.length +
    '</b></div></div>' +
    '<table><tr><th>Talaba</th><th>Jamoa</th><th>To‘g‘ri ovoz / jami</th></tr>' +
    rows
      .slice(0, 40)
      .map(
        r =>
          '<tr><td>' +
          esc(r.n) +
          '</td><td class="dim">' +
          esc(r.team) +
          '</td><td style="font-weight:900;color:var(--gold)">' +
          r.ok +
          ' / ' +
          r.tot +
          '</td></tr>',
      )
      .join('') +
    '</table>' +
    '<div style="text-align:center;margin-top:16px"><button class="btn" data-act="envBonusS(event,' +
    k +
    ')">Oxirgi ovozda to‘g‘ri topganlar jamoasiga +1 ball (har biri uchun)</button></div>';
  $('raceIn').innerHTML = h;
  $('race').classList.add('on');
  confetti(60);
}
function envBonus(k) {
  const g = ligaG;
  const A = ld('arch', [])
    .filter(r => r.gr === g && r.votes)
    .sort((a, b) => b.ts - a.ts);
  const last = A[0];
  if (!last) return;
  if (GR[g].envDone === last.id) {
    alert('Bonus bu ovoz uchun allaqachon berilgan.');
    return;
  }
  let n = 0;
  const delta = {};
  Object.keys(last.votes).forEach(nm => {
    if (last.votes[nm] !== k) return;
    const st = (last.studs || []).find(x => normNm(x.n) === normNm(nm));
    if (st && st.tm) {
      delta[st.tm] = (delta[st.tm] || 0) + 1;
      n++;
    }
  });
  ligaAdd(g, delta).then(ok => {
    if (!ok) return;
    GR[g].envDone = last.id;
    sv('env_' + g, last.id);
    closeRace();
    renderLiga(true);
    uiInfo('✅ Bonus', '✅ ' + n + ' ta to‘g‘ri ovoz uchun jamoalarga ball qo‘shildi.');
  });
}
function adjTeam(t, d) {
  if (!SES || SES.added) return;
  SES.adj = SES.adj || {};
  SES.adj[t] = Math.round(((SES.adj[t] || 0) + d) * 10) / 10;
  svSes();
  endRender();
}
// v10: ball serverda hisoblanadi (ses.liga), qo'lda tuzatish (adj) bilan; takroriy qo'shilmaydi
async function ligaFromServer() {
  try {
    const r = await adm({ a: 'ses.liga', id: SES.recId || '', room: SES.room, adj: SES.adj || {} });
    if (r && r.ok) {
      if (r.cum) {
        GR[SES.gr].cum = r.cum;
        GR[SES.gr].hist = r.hist;
        GR[SES.gr].seq = r.seq;
      }
      if (r.rec) archPut(r.rec);
      return true;
    }
  } catch (e) {}
  uiInfo('⚠ Liga saqlanmadi', 'Server bilan aloqa yo‘q. Qayta urinib ko‘ring.');
  return false;
}
function addToLiga() {
  if (!SES || SES.added) return;
  $('toLigaBtn').disabled = true;
  $('toLigaBtn').textContent = '⏳ Saqlanmoqda…';
  ligaFromServer().then(ok => {
    if (!ok) {
      $('toLigaBtn').disabled = false;
      $('toLigaBtn').textContent = 'Natijani ligaga qo‘shish';
      return;
    }
    SES.added = true;
    svSes();
    $('toLigaBtn').textContent = "✅ Ligaga qo'shildi";
    confetti(40);
  });
}

/* ---------- semestr jurnali (.xlsx) ---------- */
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(true);
  if (window._xlsxP) return window._xlsxP;
  window._xlsxP = new Promise(res => {
    var s = document.createElement('script');
    s.src = 'lib/xlsx.mini.min.js?v=10';
    s.onload = () => {
      res(!!window.XLSX);
    };
    s.onerror = () => {
      res(false);
    };
    document.head.appendChild(s);
  });
  return window._xlsxP;
}
async function xlsxJournal(g, btn) {
  if (!window.XLSX) {
    if (btn) {
      var ot = btn.textContent;
      btn.textContent = '⏳ Tayyorlanmoqda…';
      btn.disabled = true;
    }
    var ok = await loadXLSX();
    if (btn) {
      btn.textContent = ot;
      btn.disabled = false;
    }
    if (!ok) {
      alert("Excel moduli yuklanmadi. Sahifani yangilab qayta urinib ko'ring.");
      return;
    }
  }
  const A = ld('arch', [])
    .filter(r => r.gr === g)
    .slice()
    .sort((a, b) => a.ts - b.ts);
  if (!A.length) {
    alert(g + " guruhi bo'yicha saqlangan sessiya yo'q.");
    return;
  }
  const map = {};
  A.forEach(r => {
    r.studs.forEach(st => {
      const k = normNm(st.n);
      if (!map[k]) map[k] = { name: st.n, team: st.tm, p: {}, ok: {}, n: {}, at: {} };
      map[k].team = st.tm;
      map[k].p[r.id] = st.p;
      map[k].ok[r.id] = (st.ok.match(/1/g) || []).length;
      map[k].n[r.id] = r.nQ;
    });
  });
  // v10: davomat — seminarga qo'shilgan = keldi; shtabda qo'lda tuzatilgani ustun (r.att)
  A.forEach(r => {
    Object.keys(r.att || {}).forEach(n => {
      const k = normNm(n);
      if (!map[k]) map[k] = { name: n, team: '', p: {}, ok: {}, n: {}, at: {} };
      map[k].at[r.id] = r.att[n];
    });
  });
  const came = (st, r) => (st.at[r.id] != null ? st.at[r.id] === 1 : st.p[r.id] != null);
  const L = Object.keys(map)
    .map(k => map[k])
    .sort((a, b) => a.name.localeCompare(b.name, 'uz'));
  const tot = s => A.reduce((t, r) => t + (s.p[r.id] || 0), 0);
  const maxTot = Math.max(1, ...L.map(tot));
  const wb = XLSX.utils.book_new();

  // 1) Jurnal
  const cols = A.map(r => r.d + ' · ' + mnomR(r));
  const head = ['#', 'Ism familiya', 'Jamoa']
    .concat(cols)
    .concat(['Jami ball', 'Darsda qatnashdi', 'Davomat %', 'Faollik %']);
  const rows = L.map((st, i) => {
    const per = A.map(r => (st.p[r.id] != null ? Math.round(st.p[r.id] * 10) / 10 : ''));
    const T = Math.round(tot(st) * 10) / 10;
    const att = A.filter(r => came(st, r)).length;
    return [i + 1, st.name, st.team]
      .concat(per)
      .concat([T, att + ' / ' + A.length, Math.round((att / A.length) * 100), Math.round((tot(st) / maxTot) * 100)]);
  });
  const note = [
    '',
    "Izoh: «Faollik %» — eng yuqori ball to'plagan talabaga nisbatan faollik ko'rsatkichi. Bu yakuniy baho emas, faqat ma'lumot uchun.",
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(
    [
      ['DOYSE — ' + g + ' semestr jurnali'],
      ['Yaratilgan: ' + new Date().toISOString().slice(0, 10) + ' · ' + A.length + ' ta sessiya'],
      [],
      head,
    ]
      .concat(rows)
      .concat([[], note]),
  );
  ws1['!cols'] = [{ wch: 4 }, { wch: 26 }, { wch: 11 }]
    .concat(cols.map(() => ({ wch: 15 })))
    .concat([{ wch: 11 }, { wch: 17 }, { wch: 11 }, { wch: 11 }]);
  ws1['!freeze'] = { xSplit: 3, ySplit: 4 };
  XLSX.utils.book_append_sheet(wb, ws1, 'Jurnal');

  // 2) Davomat
  const h2 = ['#', 'Ism familiya', 'Jamoa'].concat(cols).concat(['Jami']);
  const r2 = L.map((st, i) =>
    [i + 1, st.name, st.team].concat(A.map(r => (came(st, r) ? '+' : '−'))).concat([A.filter(r => came(st, r)).length]),
  );
  const ws2 = XLSX.utils.aoa_to_sheet([['DOYSE — ' + g + ' davomat'], [], h2].concat(r2));
  ws2['!cols'] = [{ wch: 4 }, { wch: 26 }, { wch: 11 }].concat(cols.map(() => ({ wch: 15 }))).concat([{ wch: 8 }]);
  XLSX.utils.book_append_sheet(wb, ws2, 'Davomat');

  // 3) To'g'ri javoblar (nechtadan)
  const h3 = ['#', 'Ism familiya'].concat(A.map(r => r.d)).concat(["Jami to'g'ri", 'Jami savol', 'Aniqlik %']);
  const r3 = L.map((st, i) => {
    const c = A.reduce((t, r) => t + (st.ok[r.id] || 0), 0),
      q = A.reduce((t, r) => t + (st.p[r.id] != null ? st.n[r.id] || 0 : 0), 0);
    return [i + 1, st.name]
      .concat(A.map(r => (st.p[r.id] != null ? st.ok[r.id] + ' / ' + st.n[r.id] : '')))
      .concat([c, q, q ? Math.round((c / q) * 100) : 0]);
  });
  const ws3 = XLSX.utils.aoa_to_sheet([['DOYSE — ' + g + " to'g'ri javoblar"], [], h3].concat(r3));
  ws3['!cols'] = [{ wch: 4 }, { wch: 26 }]
    .concat(A.map(() => ({ wch: 12 })))
    .concat([{ wch: 13 }, { wch: 12 }, { wch: 11 }]);
  XLSX.utils.book_append_sheet(wb, ws3, 'Javoblar');

  // 4) Sessiyalar
  const h4 = ['Sana', 'Missiya', 'Xona', 'Savol', 'Talaba', "G'olib jamoa", 'Ball'];
  const r4 = A.map(r => [
    r.d,
    mnomR(r),
    r.room,
    r.nQ,
    r.studs.length,
    ((r.teams || [])[0] || {}).name || '—',
    ((r.teams || [])[0] || {}).auto || 0,
  ]);
  const ws4 = XLSX.utils.aoa_to_sheet([['DOYSE — ' + g + ' sessiyalar'], [], h4].concat(r4));
  ws4['!cols'] = [{ wch: 12 }, { wch: 24 }, { wch: 9 }, { wch: 8 }, { wch: 9 }, { wch: 16 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(wb, ws4, 'Sessiyalar');

  // 5) Liga
  const G = GR[g] || { cum: {} };
  const lg = Object.keys(G.cum || {})
    .map(k => [k, G.cum[k]])
    .sort((a, b) => b[1] - a[1]);
  const ws5 = XLSX.utils.aoa_to_sheet(
    [['DOYSE — ' + g + ' mavsum ligasi'], [], ['#', 'Jamoa', 'Umumiy ball']].concat(
      lg.map((x, i) => [i + 1, x[0], x[1]]),
    ),
  );
  ws5['!cols'] = [{ wch: 4 }, { wch: 18 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, ws5, 'Liga');

  XLSX.writeFile(wb, 'DOYSE_' + g + '_jurnal_' + new Date().toISOString().slice(0, 10) + '.xlsx');
}

/* ---------- diplom (chop etishga tayyor) ---------- */
function dipHTML(title, sub, items, foot) {
  const cards = items
    .map((it, i) => {
      const medal = ['🥇', '🥈', '🥉'][i] || '🏅';
      const place = ["BIRINCHI O'RIN", "IKKINCHI O'RIN", "UCHINCHI O'RIN"][i] || i + 1 + "-O'RIN";
      return (
        '<div class="dip"><div class="brd">' +
        '<div class="hd">DOYSE</div>' +
        '<div class="ttl">FAXRIY YORLIQ</div>' +
        '<div class="med">' +
        medal +
        '</div>' +
        '<div class="pl">' +
        place +
        '</div>' +
        '<div class="tm">' +
        esc(it.name) +
        '</div>' +
        '<div class="sb">' +
        esc(sub) +
        '</div>' +
        '<div class="pts">' +
        it.auto +
        ' ball</div>' +
        '<div class="ft"><div><div class="ln"></div>O\'qituvchi imzosi</div><div><div class="ln"></div>' +
        foot +
        '</div></div>' +
        '</div></div>'
      );
    })
    .join('');
  return (
    '<!DOCTYPE html><html lang="uz"><head><meta charset="UTF-8"><title>' +
    esc(title) +
    '</title><style>' +
    '@page{size:A4 landscape;margin:0}' +
    '*{margin:0;padding:0;box-sizing:border-box}' +
    'body{font-family:Georgia,"Times New Roman",serif;background:#ededeb}' +
    '.dip{width:297mm;height:210mm;padding:12mm;page-break-after:always;background:#fff}' +
    '.brd{position:relative;height:100%;border:3px double #b8912f;border-radius:6mm;padding:20mm 18mm 30mm;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(60mm 40mm at 50% 0,#fdf6e3,#fff 70%)}' +
    '.hd{letter-spacing:11px;font-size:17pt;font-weight:bold;color:#b8912f}' +
    '.ttl{margin-top:5mm;font-size:34pt;letter-spacing:5px;color:#262521}' +
    '.med{font-size:44pt;margin:4mm 0 1mm}' +
    '.pl{font-size:15pt;letter-spacing:4px;color:#b8912f;font-weight:bold}' +
    '.tm{font-size:40pt;font-weight:bold;margin:4mm 0 2mm;color:#262521}' +
    '.sb{font-size:14pt;color:#58544d;max-width:200mm}' +
    '.pts{margin-top:4mm;font-size:16pt;color:#262521}' +
    '.ft{position:absolute;left:24mm;right:24mm;bottom:16mm;display:flex;justify-content:space-between;font-size:11pt;color:#58544d}' +
    '.ln{width:62mm;border-bottom:1px solid #979288;margin-bottom:2mm}' +
    '.bar{position:fixed;left:0;right:0;top:0;background:#262521;color:#fff;padding:10px;text-align:center;font-family:system-ui;font-size:14px}' +
    '.bar button{margin-left:10px;padding:7px 18px;border:0;border-radius:8px;background:#e8b84b;font-weight:bold;cursor:pointer}' +
    '@media print{.bar{display:none}body{background:#fff}}' +
    '</style></head><body>' +
    '<div class="bar">Chop etish uchun tayyor (A4, albom) <button data-act="printPage()">🖨 Chop etish / PDF</button></div>' +
    '<div style="height:44px"></div>' +
    cards +
    '</body></html>'
  );
}
function openDip(html) {
  const w = window.open('', '_blank');
  if (!w) {
    alert("Brauzer yangi oynani bloklab qo'ydi. Ruxsat bering va qaytadan urinib ko'ring.");
    return;
  }
  w.document.write(html);
  w.document.close();
}
function archDiploma(i) {
  const r = ld('arch', [])[i];
  if (!r) return;
  const top = (r.teams || []).slice(0, 3);
  if (!top.length) {
    alert("Bu sessiyada jamoa natijasi yo'q.");
    return;
  }
  openDip(dipHTML('DOYSE diplom · ' + r.gr, r.gr + ' guruhi · ' + mnomR(r) + ' · ' + r.d, top, r.d));
}
function ligaDiploma() {
  const G = GR[ligaG] || { cum: {} };
  const top = Object.keys(G.cum || {})
    .map(k => ({ name: k, auto: G.cum[k] }))
    .sort((a, b) => b.auto - a.auto)
    .slice(0, 3);
  if (!top.length) {
    alert("Ligada hali ball yo'q.");
    return;
  }
  openDip(
    dipHTML(
      'DOYSE liga diplomi · ' + ligaG,
      ligaG + " guruhi · mavsum ligasi g'oliblari",
      top,
      new Date().toISOString().slice(0, 10),
    ),
  );
}
async function ligaReset() {
  if (
    !(await xConfirm(
      ligaG +
        " guruhi ligasi butunlay tozalanadi — barcha ballar va tarix o'chadi.\n(Sessiyalar arxivi saqlanib qoladi.)\n\nDavom etamizmi?",
    ))
  )
    return;
  if (!(await xConfirm("Ishonchingiz komilmi? Bu amalni ortga qaytarib bo'lmaydi."))) return;
  GR[ligaG].cum = {};
  GR[ligaG].hist = [];
  ligaSetAll(ligaG).then(() => renderLiga(true));
}

/* ---------- LIGA ---------- */
let ligaG = GROUPS[0];
function renderLigaTabs() {
  $('ligaGr').innerHTML = '';
  GROUPS.forEach(g => {
    const b = document.createElement('div');
    b.className = 'pill' + (g === ligaG ? ' on' : '');
    b.textContent = g;
    b.onclick = () => {
      ligaG = g;
      renderLigaTabs();
      renderLiga();
    };
    $('ligaGr').appendChild(b);
  });
  $('wkLbl').textContent = weekISO();
}
async function renderLiga(noPull) {
  if (!noPull) await pullLiga(ligaG);
  const g = GR[ligaG];
  const rows = g.teams.map(t => ({ t, p: g.cum[t] || 0 })).sort((a, b) => b.p - a.p);
  $('ligaTbl').innerHTML =
    '<tr><th>#</th><th>Jamoa</th><th>Ball</th><th></th></tr>' +
    rows
      .map(
        (r, i) =>
          '<tr><td style="font-weight:900">' +
          (i + 1) +
          '</td><td style="font-weight:800">' +
          esc(r.t) +
          '</td><td style="font-weight:900;color:var(--gold)">' +
          r.p +
          '</td>' +
          '<td><div class="stepper"><button data-t="' +
          esc(r.t) +
          '" data-act="bump(this.dataset.t,-1)">−</button><button data-t="' +
          esc(r.t) +
          '" data-act="bump(this.dataset.t,1)">+</button></div></td></tr>',
      )
      .join('');
  renderWeekly();
}
async function bump(t, d) {
  const g = GR[ligaG];
  if (!g.teams.includes(t)) return;
  if (await ligaAdd(ligaG, { [t]: d })) renderLiga(true);
}
let WKCACHE = null;
/* Haftalik chempionat: shu ISO-haftadagi jonli seminarlar (server hisoblagan ballar) bo'yicha talabalar reytingi */
function renderWeekly() {
  const wk = weekISO();
  const per = {};
  ld('arch', [])
    .filter(r => r.gr === ligaG && weekISO(r.ts) === wk)
    .forEach(r => {
      (r.studs || []).forEach(s => {
        const k = normNm(s.n);
        if (!per[k]) per[k] = { n: s.n, team: s.tm, xp: 0, ses: 0 };
        per[k].xp = Math.round((per[k].xp + s.p) * 10) / 10;
        per[k].ses++;
        per[k].team = s.tm;
      });
    });
  const arr = Object.values(per).sort((a, b) => b.xp - a.xp);
  WKCACHE = arr;
  $('wkList').innerHTML = arr.length
    ? '<table>' +
      arr
        .slice(0, 10)
        .map(
          (s, i) =>
            '<tr><td style="width:26px">' +
            (['🥇', '🥈', '🥉'][i] || i + 1) +
            '</td><td>' +
            esc(s.n) +
            '</td><td class="dim">' +
            esc(s.team) +
            '</td><td class="dim" style="font-size:12px">' +
            s.ses +
            ' sem.</td><td style="text-align:right;font-weight:900;color:var(--gold)">' +
            s.xp +
            '</td></tr>',
        )
        .join('') +
      '</table>'
    : '<div class="dim">Bu hafta ' + ligaG + " guruhida jonli seminar o'tkazilmagan.</div>";
}
function awardWeekly() {
  if (!WKCACHE || !WKCACHE.length) return alert("Hafta natijalari yo'q");
  const key = 'wkaw_' + ligaG + '_' + weekISO();
  if (ld(key, 0)) return alert('Bu hafta bonus allaqachon berilgan.');
  const g = GR[ligaG];
  const bon = [5, 3, 2];
  const delta = {};
  WKCACHE.slice(0, 3).forEach((s, i) => {
    if (s.team && g.teams.includes(s.team)) delta[s.team] = (delta[s.team] || 0) + bon[i];
  });
  ligaAdd(ligaG, delta).then(ok => {
    if (!ok) return;
    sv(key, 1);
    renderLiga(true);
    confetti(30);
  });
}
/* ---------- GURUHLAR (jamoalar va ochiq missiyalar) ---------- */
function renderGr() {
  const el = $('gr');
  el.innerHTML = '';
  GROUPS.forEach(g => {
    const G = GR[g];
    const d = document.createElement('div');
    d.className = 'glass card';
    let h =
      '<h2>' + g + '</h2><div class="dim" style="font-size:12px;letter-spacing:1px;margin-bottom:6px">JAMOALAR</div>';
    h += G.teams
      .map(
        (t, i) =>
          '<div style="display:flex;gap:6px;margin:5px 0"><input value="' +
          esc(t) +
          '" maxlength="20" style="flex:1" id="tm_' +
          g +
          '_' +
          i +
          '" data-act-in="teamDirty(\'' +
          g +
          '\')" data-act-ch="saveTeams(\'' +
          g +
          '\')" data-act-enter="blurEl(this)"><button class="pill" data-act="delTeam(\'' +
          g +
          "'," +
          i +
          ')">✕</button></div>',
      )
      .join('');
    h +=
      '<div style="display:flex;gap:6px;margin-top:6px"><button class="pill" data-act="addTeam(\'' +
      g +
      '\')">+ jamoa</button><button class="pill" id="tsv_' +
      g +
      '" data-act="saveTeams(\'' +
      g +
      '\')">Jamoalarni saqlash</button></div><div id="tst_' +
      g +
      '" class="dim" style="font-size:12px;margin-top:4px">Nom o‘zgartirilgach avtomatik saqlanadi (Enter yoki boshqa joyni bosing).</div>';
    // v15: guruh ro'yxati — jamoalar qat'iy biriktiriladi (format: «Tergovchilar: A, B; Prokurorlar: C, D»)
    h +=
      '<div class="dim" style="font-size:12px;letter-spacing:1px;margin:14px 0 6px">RO‘YXAT (talaba jamoasi qat\'iy)</div><textarea id="rs_' +
      g +
      '" rows="4" style="width:100%;box-sizing:border-box;font-size:13px" placeholder="Tergovchilar: Karimov Aziz, Aliyeva Malika;\nProkurorlar: ...">' +
      esc(G.rosterText || '') +
      '</textarea>' +
      rosterChips(g) +
      '<button class="pill" data-act="saveRoster(\'' +
      g +
      '\')">Ro‘yxatni saqlash</button><span id="rss_' +
      g +
      '" class="dim" style="font-size:12px;margin-left:8px">' +
      (G.rosterList && G.rosterList.length
        ? G.rosterList.length + ' talaba biriktirilgan'
        : 'Ro‘yxat yo‘q — talaba jamoani o‘zi tanlaydi') +
      '</span>' +
      (g === '105'
        ? '<div style="margin-top:6px"><button class="pill" data-act="run105(this)">📋 105: ro‘yxat bo‘yicha tartiblash (birlashtirish, MEHMON, PIN)</button></div>'
        : '');
    const nev = G.open.filter(x => String(x).startsWith('ev:')).length;
    h +=
      '<div class="dim" style="font-size:12px;letter-spacing:1px;margin:14px 0 6px">OCHIQ MISSIYALAR (yakka rejim) · ochilgan dalillar: ' +
      nev +
      '</div><div>';
    MISSIONS.forEach(m => {
      const on = G.open.includes(m.id);
      h +=
        '<div class="mtog' +
        (on ? ' on' : '') +
        '" data-act="togM(\'' +
        g +
        "','" +
        m.id +
        '\')">' +
        (on ? '🔓' : '🔒') +
        ' ' +
        m.n +
        '</div>';
    });
    h +=
      '</div><div class="dim" style="font-size:11.5px;margin-top:6px">Ochilgan missiyaning savollari va javoblari talabalar telefoniga yuklanadi. Seminari o\'tilgach oching.</div>';
    h +=
      '<div style="margin-top:14px"><button class="pill" data-act="studOpen(\'' +
      g +
      '\')">👥 Talabalar ro‘yxati</button></div>';
    // v31: ustozning maxfiy guruh havolasi (j_<kod>) — bosgan talaba guruhga qo'shiladi va jamoa tanlaydi (yangilash — Panel → Guruhim)
    const inv = G.jtok
      ? 'https://t.me/doyse_uz_bot?startapp=j_' + G.jtok
      : '(havola yo‘q — Panel → Guruhim → «Havola · QR»)';
    h +=
      '<div class="dim" style="font-size:12px;letter-spacing:1px;margin:14px 0 6px">🔗 TAKLIF HAVOLASI</div><div style="display:flex;gap:6px"><input readonly value="' +
      esc(inv) +
      '" style="flex:1;font-size:12.5px" data-act="selEl(this)"><button class="pill" data-act="copyBtn(this,\'' +
      inv +
      '\')">Nusxalash</button></div><div id="qrInv_' +
      esc(g) +
      '" style="margin-top:8px;display:flex;justify-content:center"></div><div class="dim" style="font-size:11.5px;margin-top:4px;text-align:center">Guruh chatiga yuboring yoki QR ni sinfda ko‘rsating</div>';
    d.innerHTML = h;
    el.appendChild(d);
    try {
      if (window.QRCode) new QRCode($('qrInv_' + g), { text: inv, width: 140, height: 140 });
    } catch (e) {}
  });
  if (ROLE === 't') {
    const sb = document.createElement('div');
    sb.id = 'studBox';
    sb.className = 'glass card hide';
    sb.style.gridColumn = '1/-1';
    el.appendChild(sb);
    if (STUD.g) studRender();
    return;
  }
  // v10: guruhlar ro'yxatini boshqarish + talabalar paneli
  const m = document.createElement('div');
  m.className = 'glass card';
  m.style.gridColumn = '1/-1';
  m.innerHTML =
    '<h2>Guruhlar ro‘yxati</h2><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
    GROUPS.map(
      g =>
        '<span class="tchip" style="margin:0">' +
        esc(g) +
        (GROUPS.length > 1
          ? ' <button class="pill" style="padding:2px 8px" data-act="grDel(\'' + g + '\')">✕</button>'
          : '') +
        '</span>',
    ).join('') +
    '<button class="pill" data-act="grAdd()">+ guruh qo‘shish</button></div><div class="dim" style="font-size:12px;margin-top:6px">Ro‘yxatdan olingan guruhning liga, arxiv va progress ma’lumotlari o‘chmaydi — qayta qo‘shsangiz tiklanadi.</div>';
  el.appendChild(m);
  const tc = document.createElement('div');
  tc.className = 'glass card';
  tc.style.gridColumn = '1/-1';
  tc.id = 'tchBox';
  el.appendChild(tc);
  tchRender();
  const sb = document.createElement('div');
  sb.id = 'studBox';
  sb.className = 'glass card hide';
  sb.style.gridColumn = '1/-1';
  el.appendChild(sb);
  if (STUD.g) studRender();
}
/* v20: seminarchi ustozlar — admin yaratadi: ism, guruhlar, parol (ustoz shtabga o'z paroli bilan kiradi va faqat o'z guruhlarini ko'radi) */
let TCH = [];
async function tchRender() {
  const el = $('tchBox');
  if (!el) return;
  try {
    const r = await adm({ a: 'tch.list' });
    if (r.ok) TCH = r.list;
  } catch (e) {}
  el.innerHTML =
    '<h2>🧑‍🏫 Ustozlar</h2><div class="dim" style="font-size:12.5px;margin-bottom:8px">Seminarchi ustoz o‘z paroli bilan kiradi va faqat biriktirilgan guruhlarni ko‘radi: seminar, jamoa/ro‘yxat, kirish tasdig‘i, jurnal, davomat, uyga vazifa, liga tuzatish va arxiv. To‘lov, ommaviy xabar, server va parollar — faqat sizda.</div>' +
    (TCH.length
      ? TCH.map(
          t =>
            '<div class="rowline" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid var(--line)"><b style="min-width:150px">' +
            esc(t.name) +
            '</b><span class="dim">' +
            esc((t.groups || []).join(', ')) +
            '</span><span class="dim">' +
            (t.on === 0 ? '⏸ o‘chirilgan' : '✅ faol') +
            '</span><span style="flex:1"></span>' +
            '<button class="pill" data-act="tchEdit(\'' +
            t.id +
            '\')">✏️ Tahrirlash</button><button class="pill" data-act="tchBot(\'' +
            t.id +
            '\')">🤖 Botga ulash</button><button class="pill" data-act="tchToggle(\'' +
            t.id +
            '\')">' +
            (t.on === 0 ? '▶ Yoqish' : '⏸ O‘chirish') +
            '</button><button class="pill" data-act="tchDel(\'' +
            t.id +
            '\')">🗑</button></div>',
        ).join('')
      : '<div class="dim">Hali ustoz yo‘q.</div>') +
    '<button class="pill" style="margin-top:10px" data-act="tchEdit()">+ Ustoz qo‘shish</button>';
}
async function tchEdit(id) {
  const t = TCH.find(x => x.id === id) || { name: '', groups: ['101', '102'].filter(g => GROUPS.includes(g)) }; // 06.10: yangi ustoz — standart 101 va 102
  const v = await uiAsk({
    title: id ? 'Ustozni tahrirlash' : 'Yangi ustoz',
    text:
      'Guruhlar: ' +
      GROUPS.join(', ') +
      ' (vergul bilan). Parol kamida 8 belgi' +
      (id ? '; o‘zgartirmasangiz bo‘sh qoldiring.' : '.'),
    ok: 'Saqlash',
    fields: [
      { id: 'n', label: 'Ism familiya', max: 60, val: t.name },
      { id: 'g', label: 'Guruhlar', max: 80, val: (t.groups || []).join(', ') },
      { id: 'p', label: 'Parol', max: 64, type: 'password' },
    ],
    check: v =>
      !v.n.trim()
        ? 'Ism kerak'
        : !v.g
              .split(/[ ,;]+/)
              .filter(Boolean)
              .every(x => GROUPS.includes(x))
          ? 'Guruh noto‘g‘ri'
          : (!id && v.p.length < 8) || (v.p && v.p.length < 8)
            ? 'Parol kamida 8 belgi'
            : '',
  });
  if (!v) return;
  try {
    const r = await adm({
      a: 'tch.set',
      id: id || undefined,
      name: v.n.trim(),
      groups: v.g.split(/[ ,;]+/).filter(Boolean),
      pw: v.p || undefined,
      on: t.on === 0 ? 0 : 1,
    });
    if (!r.ok) return uiInfo('Saqlanmadi', r.err === 'same' ? 'Bu parol band — boshqasini tanlang.' : esc(r.err || ''));
    tchRender();
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
}
async function tchToggle(id) {
  const t = TCH.find(x => x.id === id);
  if (!t) return;
  try {
    await adm({ a: 'tch.set', id, name: t.name, groups: t.groups, on: t.on === 0 ? 1 : 0 });
    tchRender();
  } catch (e) {}
}
async function tchDel(id) {
  const t = TCH.find(x => x.id === id);
  if (!t || !(await uiConfirm('Ustozni o‘chirish', '<b>' + esc(t.name) + '</b> shtabga kira olmaydi.', 'O‘chirish')))
    return;
  try {
    await adm({ a: 'tch.del', id });
    tchRender();
  } catch (e) {}
}
async function tchBot(id) {
  try {
    const r = await adm({ a: 'tg.code', tid: id });
    if (r.ok)
      uiInfo(
        'Botga ulash',
        'Ustoz shu havolani 10 daqiqa ichida ochsin:<br><b style="word-break:break-all">' +
          esc(r.link || 'kod: ' + r.code) +
          '</b><br><span class="dim">Ulangach unga faqat o‘z guruhlari bo‘yicha seminar hisoboti, kunlik hisobot, kirish so‘rovlari va halollik ogohlantirishlari keladi.</span>',
      );
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
}
async function grSave(list) {
  try {
    const r = await adm({ a: 'groups.set', list });
    if (!r.ok) {
      uiInfo('Xato', 'Saqlanmadi: ' + esc(r.err || ''));
      return;
    }
    const c = await adm({ a: 'cfg' });
    if (c.ok) applyCfg(c.groups);
    initSetup();
    renderGr();
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
}
async function grAdd() {
  const v = await uiAsk({
    title: 'Yangi guruh',
    text: 'Guruh raqami yoki nomi (lotin harf, raqam, chiziqcha; 12 belgigacha). Masalan: 106 yoki 201-A.',
    ok: 'Qo‘shish',
    fields: [{ id: 'g', label: 'Guruh', max: 12 }],
    check: v =>
      !/^[0-9A-Za-z-]{1,12}$/.test(v.g.trim())
        ? 'Faqat lotin harf, raqam va chiziqcha'
        : GROUPS.includes(v.g.trim())
          ? 'Bu guruh bor'
          : '',
  });
  if (v) grSave(GROUPS.concat([v.g.trim()]));
}
async function grDel(g) {
  if (
    await uiConfirm(
      'Guruhni olib tashlash',
      '<b>' + esc(g) + '</b> ro‘yxatdan olinadi (ma’lumotlari saqlanadi).',
      'Olib tashlash',
    )
  )
    grSave(GROUPS.filter(x => x !== g));
}

/* v10: talabalar — takrorlar, kirill yozuv, birlashtirish / qayta nomlash */
const STUD = { g: '', list: [] };
const SFLAG = { cyr: 'kirill', one: 'bitta so‘z', fmt: 'yozilishi', sim: 'o‘xshash ism' };
async function studOpen(g) {
  STUD.g = g;
  STUD.list = null;
  STUD.tg = {};
  studRender();
  try {
    const [r, t] = await Promise.all([
      adm({ a: 'stud.list', gr: g }),
      adm({ a: 'tg.linked', gr: g }).catch(() => null),
    ]);
    STUD.list = r.ok ? r.list : [];
    if (t && t.ok)
      t.list.forEach(x => {
        STUD.tg[String(x.n).toLowerCase()] = x;
      });
    // botda bor, lekin hali hech qanday yozuvi yo'q talabalar ham ko'rinsin
    if (t && t.ok)
      t.list.forEach(x => {
        if (!STUD.list.some(y => (y.sem ? y.name : y.canon).toLowerCase() === String(x.n).toLowerCase()))
          STUD.list.push({ name: x.n, canon: x.n, flags: [], sem: 0, prog: null });
      });
  } catch (e) {
    STUD.list = [];
  }
  studRender();
  $('studBox').scrollIntoView({ behavior: 'smooth' });
}
async function studUnlink(i) {
  const x = STUD.list[i],
    nm = x.sem ? x.name : x.canon;
  if (
    !(await uiConfirm(
      'Telegramdan uzish',
      '<b>' +
        esc(nm) +
        '</b> ning Telegram bog‘lanishi uziladi. Natijalari saqlanadi; talaba botda qaytadan ism kiritib ulanadi (masalan, yangi akkauntdan).',
      'Uzish',
    ))
  )
    return;
  try {
    const r = await adm({ a: 'tg.unlink', gr: STUD.g, name: nm });
    if (!r.ok) {
      uiInfo('Xato', esc(r.err || ''));
      return;
    }
    studOpen(STUD.g);
  } catch (e) {}
}
function studClose() {
  STUD.g = '';
  $('studBox').classList.add('hide');
}
function studRender() {
  const b = $('studBox');
  if (!b) return;
  b.classList.remove('hide');
  const L = STUD.list;
  let h =
    '<div style="display:flex;align-items:center;gap:10px"><h2 style="margin:0">👥 ' +
    esc(STUD.g) +
    ' talabalari</h2><div style="flex:1"></div><button class="pill" data-act="studClose()">Yopish</button></div>';
  if (!L) {
    b.innerHTML = h + '<div class="dim">Yuklanmoqda…</div>';
    return;
  }
  const bad = L.filter(x => x.flags.length).length;
  h +=
    '<div class="dim" style="font-size:12.5px;margin:6px 0 10px">' +
    L.length +
    ' ta yozuv · tekshirish kerak: ' +
    bad +
    '. «Birlashtirish» — ikki yozuv bitta talabaniki bo‘lsa (XP qo‘shiladi, seminar natijalari birlashadi, PIN saqlanadi).</div>';
  h +=
    '<table><tr><th>Ism</th><th>Yakka mashq</th><th>Seminar</th><th>Belgi</th><th></th></tr>' +
    L.map((x, i) => {
      const nm = x.sem ? x.name : x.canon,
        tg = (STUD.tg || {})[nm.toLowerCase()];
      return (
        '<tr' +
        (x.flags.length ? ' style="background:rgba(232,184,75,.08)"' : '') +
        '><td style="font-weight:700">' +
        esc(nm) +
        (tg
          ? ' <span title="Telegram ' + esc(tg.ph) + '" style="font-size:12px">📱' + (tg.b ? '🚫' : '') + '</span>'
          : '') +
        '</td><td class="dim">' +
        (x.prog ? x.prog.xp + ' XP' + (x.prog.pin ? ' · PIN' : '') : '—') +
        '</td><td class="dim">' +
        (x.sem ? x.sem + ' ta · ' + x.pts + ' ball' : '—') +
        '</td>' +
        '<td style="font-size:12px">' +
        x.flags
          .map(f => '<span class="tchip" style="margin:0 4px 0 0;padding:2px 8px">' + SFLAG[f] + '</span>')
          .join('') +
        (x.sim ? '<div class="dim">↔ ' + x.sim.map(esc).join(', ') + '</div>' : '') +
        '</td>' +
        '<td style="white-space:nowrap">' +
        (x.sim ? '<button class="pill" data-act="studMerge(' + i + ')">Birlashtirish</button> ' : '') +
        '<button class="pill" data-act="studRename(' +
        i +
        ')">Nomini tuzatish</button>' +
        (tg ? ' <button class="pill" data-act="studUnlink(' + i + ')">📱 uzish</button>' : '') +
        '</td></tr>'
      );
    }).join('') +
    '</table><div class="dim" style="font-size:12px;margin-top:8px">📱 — Telegram botga ulangan · 🚫 — botni bloklagan</div>';
  b.innerHTML = h;
}
async function studDo(from, to) {
  try {
    const r = await adm({ a: 'stud.merge', gr: STUD.g, from, to });
    if (!r.ok) {
      uiInfo('Xato', r.err === 'name' ? 'Familiya va ismni to‘liq yozing.' : 'Saqlanmadi: ' + esc(r.err || ''));
      return;
    }
    await pullArch();
    studOpen(STUD.g);
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
}
async function studRename(i) {
  const x = STUD.list[i];
  const v = await uiAsk({
    title: 'Ismni tuzatish',
    text:
      'Hozir: <b>' +
      esc(x.sem ? x.name : x.canon) +
      '</b>. Kirill yozuv avtomatik lotinga o‘giriladi. Bu nom bor bo‘lsa — yozuvlar birlashadi.',
    ok: 'Saqlash',
    fields: [{ id: 'n', label: 'Familiya Ism', max: 40, val: x.canon }],
    check: v => (v.n.trim().split(/\s+/).length < 2 ? 'Familiya va ismni yozing' : ''),
  });
  if (v) studDo(x.name, v.n.trim());
}
async function studMerge(i) {
  const x = STUD.list[i];
  const opts = x.sim;
  const v = await uiAsk({
    title: 'Birlashtirish',
    text:
      '<b>' +
      esc(x.sem ? x.name : x.canon) +
      '</b> yozuvi qaysi nomga qo‘shilsin? O‘xshashlari: ' +
      opts.map(o => '<b>' + esc(o) + '</b>').join(', ') +
      '. Asosiy (to‘g‘ri) nomni yozing.',
    ok: 'Birlashtirish',
    fields: [{ id: 'n', label: 'Asosiy nom', max: 40, val: opts[0] }],
    check: v => (v.n.trim().split(/\s+/).length < 2 ? 'Familiya va ismni yozing' : ''),
  });
  if (v) studDo(x.name, v.n.trim());
}
/* v6.5b: jamoa nomlari — avto-saqlash, aniq holat, xatoda ogohlantirish, serverdan qayta o'qib tasdiqlash.
   Avval: aloqa xatosi jim yutilardi va «+ jamoa»/✕ yozilgan (saqlanmagan) nomlarni o'chirib yuborardi. */
const TDIRTY = {},
  TSAVING = {},
  TPEND = {};
function teamStat(g, txt, col) {
  const el = $('tst_' + g);
  if (el) {
    el.textContent = txt;
    el.style.color = col || '';
  }
}
function teamDirty(g) {
  TDIRTY[g] = 1;
  teamStat(g, '✎ O‘zgarish bor — saqlash uchun Enter bosing yoki boshqa joyni bosing', 'var(--gold)');
}
function syncTeamInputs(g) {
  const G = GR[g];
  G.teams = G.teams.map((t, i) => {
    const el = $('tm_' + g + '_' + i);
    return el ? el.value : t;
  });
}
/* v9: har input o'zining serverdagi asl nomini (orig) biladi — nom o'zgarsa server ballarni yangi nomga ko'chiradi
   va talabalar telefonidagi eski nomni yangisiga moslaydi. Avval: nom o'zgarganda liga ballari o'chib ketardi. */
async function run105(btn) {
  if (
    !(await xConfirm(
      '105 ro‘yxati bo‘yicha tartiblansinmi?\nTakroriy profillar birlashadi, ro‘yxatda yo‘qlar MEHMON ga o‘tadi, 20 talabaga botda yangi PIN so‘raladi. Bir marta bajariladi.',
    ))
  )
    return;
  btn.disabled = true;
  btn.textContent = 'Bajarilmoqda…';
  let r;
  try {
    r = await adm({ a: 'roster.run105' }, false, 90000);
  } catch (e) {
    btn.disabled = false;
    btn.textContent = '⚠ Aloqa yo‘q — qayta bosing';
    return;
  }
  if (r && r.err === 'done') {
    btn.textContent = '✓ Allaqachon bajarilgan';
    return;
  }
  btn.textContent =
    r && r.ok
      ? '✓ Bajarildi: ' +
        (r.merged || []).length +
        ' birlashtirildi, ' +
        (r.moved || []).length +
        ' MEHMON ga, ' +
        r.asked +
        ' ta PIN so‘rovi'
      : '⚠ Xatolik';
}
/* 05.10: ro'yxat — talabalar ro'yxati (✕ — olib tashlash) va bitta talaba qo'shish (roster.addOne / roster.del) */
function rosterChips(g) {
  const G = GR[g] || {},
    L = (G.rosterList || []).slice().sort((a, b) => (a.team + a.name).localeCompare(b.team + b.name));
  return (
    '<div id="rsl_' +
    g +
    '" style="margin:6px 0">' +
    (L.length
      ? '<details><summary class="dim" style="cursor:pointer;font-size:12.5px">Talabalar (' +
        L.length +
        ') — ✕ ro‘yxatdan chiqarish</summary><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">' +
        L.map(
          x =>
            '<span class="tchip" style="margin:0;padding:4px 10px;font-size:12.5px">' +
            esc(x.name) +
            ' <span class="dim">· ' +
            esc(x.team) +
            '</span><span style="cursor:pointer;color:var(--bad);font-weight:900" title="Ro‘yxatdan chiqarish" data-n="' +
            esc(x.name) +
            '" data-act="rosterDelUi(\'' +
            g +
            '\',this.dataset.n)">✕</span></span>',
        ).join('') +
        '</div></details>'
      : '') +
    '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><input id="rsn_' +
    g +
    '" placeholder="Familiya Ism" maxlength="60" style="flex:1;min-width:150px"><select id="rst_' +
    g +
    '">' +
    (G.teams || []).map(t => '<option>' + esc(t) + '</option>').join('') +
    '</select><button class="pill" data-act="rosterAddUi(\'' +
    g +
    '\')">+ talaba</button></div></div>'
  );
}
function rosterApplyUi(g, r) {
  const G = GR[g];
  if (!G || !r || !r.ok) return;
  if (r.text != null) {
    G.rosterText = r.text;
    const t = $('rs_' + g);
    if (t) t.value = r.text;
  }
  adm({ a: 'roster.get', gr: g })
    .then(x => {
      if (x && x.ok) {
        G.rosterList = x.list || [];
        const el = $('rsl_' + g);
        if (el) el.outerHTML = rosterChips(g);
        const s = $('rss_' + g);
        if (s) s.textContent = G.rosterList.length + ' talaba biriktirilgan';
      }
    })
    .catch(() => {});
}
async function rosterAddUi(g) {
  const n = ($('rsn_' + g) || {}).value || '',
    t = ($('rst_' + g) || {}).value || '';
  const s = $('rss_' + g);
  let r;
  try {
    r = await adm({ a: 'roster.addOne', gr: g, name: n, team: t });
  } catch (e) {
    if (s) s.textContent = '⚠ Aloqa yo‘q';
    return;
  }
  if (!r || !r.ok) {
    if (s)
      s.textContent =
        '⚠ ' +
        (r && r.err === 'name'
          ? 'Familiya va ismni to‘liq yozing'
          : r && r.err === 'team'
            ? 'Jamoa topilmadi'
            : 'Xatolik');
    return;
  }
  if (s) s.textContent = '✓ ' + r.name + ' → ' + r.team;
  rosterApplyUi(g, r);
}
async function rosterDelUi(g, n) {
  if (
    !(await uiConfirm(
      'Ro‘yxatdan chiqarish',
      esc(n) +
        ' guruh ro‘yxatidan chiqarilsinmi? (Natijalari o‘chmaydi; keyingi seminarga kirishda o‘qituvchi tasdig‘i so‘raladi.)',
      'Chiqarish',
    ))
  )
    return;
  let r;
  try {
    r = await adm({ a: 'roster.del', gr: g, name: n });
  } catch (e) {
    return;
  }
  if (!r || !r.ok) {
    alert('Xatolik: ' + ((r && r.err) || ''));
    return;
  }
  rosterApplyUi(g, r);
}
async function saveRoster(g) {
  const el = $('rss_' + g);
  el.textContent = 'Saqlanmoqda…';
  let r;
  try {
    r = await adm({ a: 'roster.set', gr: g, text: $('rs_' + g).value }, false, 30000);
  } catch (e) {
    el.textContent = '⚠ Aloqa yo‘q';
    return;
  }
  if (!r || !r.ok) {
    el.textContent =
      '⚠ ' + (r && r.err === 'empty' ? 'Ro‘yxat o‘qilmadi: ' + esc((r.bad || []).join(', ')) : 'Xatolik');
    return;
  }
  el.textContent =
    '✓ ' + r.n + ' talaba biriktirildi' + (r.bad && r.bad.length ? ' · tanilmadi: ' + r.bad.join(', ') : '');
  if (GR[g]) {
    GR[g].rosterText = $('rs_' + g).value;
    rosterApplyUi(g, { ok: 1 });
  }
}
async function saveTeams(g) {
  if (TSAVING[g]) {
    syncTeamInputs(g);
    TPEND[g] = { t: GR[g].teams.slice(), o: (GR[g].orig || []).slice() };
    return;
  }
  TSAVING[g] = 1;
  syncTeamInputs(g);
  const G = GR[g];
  const t = G.teams.slice(),
    orig = (G.orig || []).slice();
  const btn = $('tsv_' + g);
  const clean = x =>
    String(x || '')
      .toUpperCase()
      .trim();
  const ren = {};
  t.forEach((nm, i) => {
    const o = orig[i];
    if (o && clean(nm) && clean(nm) !== o && !t.map(clean).includes(o)) ren[o] = nm;
  });
  if (btn) btn.disabled = true;
  teamStat(g, '⏳ Saqlanmoqda…', 'var(--cyan)');
  let r = null;
  try {
    r = await adm({ a: 'teams.set', gr: g, teams: t, ren }, false, 30000);
  } catch (e) {
    TSAVING[g] = 0;
    if (btn) btn.disabled = false;
    if (e.message === 'auth') return;
    teamStat(g, '⚠ SAQLANMADI — server bilan aloqa yo‘q. «Jamoalarni saqlash»ni qayta bosing.', 'var(--bad)');
    return;
  }
  if (!r || !r.ok) {
    TSAVING[g] = 0;
    if (btn) btn.disabled = false;
    teamStat(
      g,
      '⚠ Saqlanmadi: ' +
        (r && r.err === 'teams'
          ? 'kamida 1 ta jamoa nomi kerak (bir-biridan farqli).'
          : 'server xatosi (' + esc((r && r.err) || '?') + '). Qayta bosing.'),
      'var(--bad)',
    );
    return;
  }
  G.teams = r.teams.slice();
  G.orig = r.teams.slice();
  G.ren = r.ren || {};
  if (r.cum) G.cum = r.cum;
  if (r.seq) G.seq = r.seq;
  const pend = TPEND[g];
  delete TPEND[g];
  TSAVING[g] = 0;
  TDIRTY[g] = 0;
  if (pend) {
    G.teams = pend.t;
    renderGr();
    TDIRTY[g] = 1;
    saveTeams(g);
    return;
  }
  renderGr();
  const rn = Object.keys(ren)
    .filter(o => r.teams.includes(ren[o]))
    .map(o => o + ' → ' + ren[o]);
  teamStat(
    g,
    '✅ Saqlandi: ' +
      r.teams.join(', ') +
      (rn.length ? ' · nomi o‘zgardi: ' + rn.join(', ') + ' (liga ballari ko‘chirildi)' : ''),
    'var(--ok,#3ddc97)',
  );
}
function addTeam(g) {
  syncTeamInputs(g);
  const G = GR[g];
  if (G.teams.length >= 8) return;
  G.teams.push('JAMOA' + (G.teams.length + 1));
  G.orig = (G.orig || []).concat(['']);
  renderGr();
  saveTeams(g);
}
async function delTeam(g, i) {
  syncTeamInputs(g);
  const G = GR[g];
  if (G.teams.length <= 2) return;
  if (
    !(await uiConfirm(
      'Jamoani o‘chirish',
      '<b>' +
        esc(G.teams[i]) +
        '</b> jamoasi o‘chirilsinmi? Uning liga ballari ham o‘chadi, a’zolari keyingi kirishda yangi jamoa tanlaydi.',
      'O‘chirish',
    ))
  )
    return;
  G.teams.splice(i, 1);
  (G.orig || []).splice(i, 1);
  renderGr();
  saveTeams(g);
}
try {
  window.addEventListener('beforeunload', e => {
    if (Object.values(TDIRTY).some(Boolean) || Object.values(TSAVING).some(Boolean)) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
} catch (e) {}
async function togM(g, mid) {
  const G = GR[g];
  const o = G.open.slice();
  const i = o.indexOf(mid);
  if (i >= 0) o.splice(i, 1);
  else o.push(mid);
  try {
    const r = await adm({ a: 'open.set', gr: g, open: o });
    if (r.ok) {
      G.open = r.open;
      renderGr();
      openWarn();
    }
  } catch (e) {}
}

/* ---------- v9: xavfsiz oyna (prompt/alert o'rniga — parol proyektorda ko'rinmaydi) ---------- */
function uiAsk(o) {
  return new Promise(res => {
    const f = (o.fields || [])
      .map(
        x =>
          '<label class="dim" for="ua_' +
          x.id +
          '" style="display:block;font-size:12.5px;text-align:left;margin:12px 0 5px">' +
          esc(x.label) +
          '</label><input id="ua_' +
          x.id +
          '" type="' +
          (x.type || 'text') +
          '" autocomplete="' +
          (x.ac || 'off') +
          '" maxlength="' +
          (x.max || 64) +
          '" value="' +
          esc(x.val || '') +
          '" style="width:100%">',
      )
      .join('');
    $('uiBox').innerHTML =
      '<h3 style="margin:0 0 6px">' +
      esc(o.title || '') +
      '</h3>' +
      (o.text ? '<div class="dim" style="font-size:13.5px;line-height:1.5">' + o.text + '</div>' : '') +
      f +
      '<div id="uaErr" role="alert" style="color:var(--bad);font-size:13px;min-height:18px;margin-top:10px"></div><div style="display:flex;gap:10px;justify-content:flex-end;margin-top:6px">' +
      (o.cancel === false ? '' : '<button class="btn ghost" id="uaNo">' + esc(o.no || 'Bekor qilish') + '</button>') +
      '<button class="btn" id="uaOk">' +
      esc(o.ok || 'OK') +
      '</button></div>';
    $('uiWrap').classList.add('on');
    const done = v => {
      $('uiWrap').classList.remove('on');
      $('uiBox').innerHTML = '';
      document.removeEventListener('keydown', kd);
      res(v);
    };
    const val = () => {
      const v = {};
      (o.fields || []).forEach(x => {
        v[x.id] = $('ua_' + x.id).value;
      });
      return v;
    };
    const ok = async () => {
      const v = val();
      const e = o.check ? o.check(v) : '';
      if (e) {
        $('uaErr').textContent = e;
        return;
      }
      done(o.fields ? v : true);
    };
    const kd = e => {
      if (e.key === 'Escape' && o.cancel !== false) done(null);
      if (e.key === 'Enter') ok();
    };
    document.addEventListener('keydown', kd);
    $('uaOk').onclick = ok;
    if ($('uaNo')) $('uaNo').onclick = () => done(null);
    setTimeout(() => {
      const i = $('uiBox').querySelector('input');
      if (i) i.focus();
      else $('uaOk').focus();
    }, 30);
  });
}
const uiInfo = (title, html) => uiAsk({ title, text: html, ok: 'Tushunarli', cancel: false });
const uiConfirm = (title, html, ok) => uiAsk({ title, text: html, ok: ok || 'Ha, davom etish' });

/* ---------- v9: shtab WebSocket (xona markaziga) — yangi javob/qo'shilish haqida darhol xabar ---------- */
const TWS = { ws: null, room: '', open: false, auth: false, seq: 0, pend: {}, retry: 0, timer: null, ping: null };
function twsUrl(room) {
  const base = /^https?:/.test(API)
    ? API.replace(/^http/, 'ws')
    : (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + API;
  return base + '/ws?role=t&room=' + encodeURIComponent(room);
}
function twsStart(room) {
  twsStop();
  TWS.room = room;
  TWS.retry = 0;
  if ('WebSocket' in window) twsConnect();
}
function twsStop() {
  TWS.room = '';
  clearTimeout(TWS.timer);
  clearInterval(TWS.ping);
  const w = TWS.ws;
  TWS.ws = null;
  TWS.open = TWS.auth = false;
  if (w) {
    try {
      w.onclose = null;
      w.close();
    } catch (e) {}
  }
  Object.values(TWS.pend).forEach(p => {
    clearTimeout(p.t);
    p.rej(new Error('stop'));
  });
  TWS.pend = {};
  liveNet();
}
function twsConnect() {
  if (!TWS.room || TWS.ws) return;
  let ws;
  try {
    ws = new WebSocket(twsUrl(TWS.room));
  } catch (e) {
    return twsRetry();
  }
  TWS.ws = ws;
  ws.onopen = async () => {
    TWS.open = true;
    TWS.retry = 0;
    clearInterval(TWS.ping);
    TWS.ping = setInterval(() => {
      try {
        ws.send('ping');
      } catch (e) {}
    }, 25000);
    try {
      const r = await twsRpc({ a: 'auth', tok: TOK }, true);
      TWS.auth = !!(r && r.ok);
    } catch (e) {
      TWS.auth = false;
    }
    liveNet();
    if (TWS.auth) pollTick();
  };
  ws.onmessage = e => {
    liveCatchUp();
    if (e.data === 'pong') return;
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (x) {
      return;
    }
    if (m.t === 'rc') {
      if (DKM) dkCmd(m.c, m.x);
      return;
    }
    if (m.t === 'chg') {
      clearTimeout(TWS.chgT);
      TWS.chgT = setTimeout(pollTick, 120);
      return;
    }
    if (m.id != null && TWS.pend[m.id]) {
      const p = TWS.pend[m.id];
      delete TWS.pend[m.id];
      clearTimeout(p.t);
      p.res(m.r);
    }
  };
  ws.onclose = () => {
    TWS.open = TWS.auth = false;
    if (TWS.ws === ws) TWS.ws = null;
    clearInterval(TWS.ping);
    Object.values(TWS.pend).forEach(p => {
      clearTimeout(p.t);
      p.rej(new Error('ws'));
    });
    TWS.pend = {};
    liveNet();
    if (TWS.room) twsRetry();
  };
  ws.onerror = () => {};
}
function twsRetry() {
  clearTimeout(TWS.timer);
  if (!TWS.room) return;
  TWS.timer = setTimeout(twsConnect, [1000, 2000, 4000, 8000, 15000][Math.min(TWS.retry++, 4)]);
}
function twsRpc(o, raw) {
  return new Promise((res, rej) => {
    if (!TWS.ws || !TWS.open || (!raw && !TWS.auth)) return rej(new Error('closed'));
    const id = ++TWS.seq;
    const t = setTimeout(() => {
      delete TWS.pend[id];
      rej(new Error('timeout'));
    }, 8000);
    TWS.pend[id] = { res, rej, t };
    try {
      TWS.ws.send(JSON.stringify(Object.assign({ id }, o)));
    } catch (e) {
      clearTimeout(t);
      delete TWS.pend[id];
      rej(e);
    }
  });
}
// Xona amallari: WebSocket orqali (tez va arzon), bo'lmasa HTTP
async function admRoom(o, noRetry, ms) {
  if (TWS.auth && o.room === TWS.room) {
    try {
      const r = await twsRpc(o);
      if (r && r.err === 'auth') {
        TWS.auth = false;
      } else return r;
    } catch (e) {}
  }
  return adm(o, noRetry, ms);
}
function liveNet() {
  const el = $('netLive');
  if (!el) return;
  el.textContent = TWS.auth ? '● jonli ulanish' : '○ zaxira rejim (so‘rov)';
  el.style.color = TWS.auth ? 'var(--ok)' : 'var(--gold)';
}

/* ---------- v9: SERVER tabi — holat, zaxira, snapshotlar ---------- */
function fmtN(n) {
  return Number(n || 0).toLocaleString('ru-RU');
}
function kpi(label, val, lim, sub) {
  const pct = lim ? Math.min(100, Math.round((val / lim) * 100)) : null;
  return (
    '<div class="glass card" style="padding:14px"><div class="dim" style="font-size:11.5px;letter-spacing:1.5px">' +
    label +
    '</div><div style="font-size:26px;font-weight:900;margin-top:4px">' +
    fmtN(val) +
    (lim ? '<span class="dim" style="font-size:13px;font-weight:700"> / ' + fmtN(lim) + '</span>' : '') +
    '</div>' +
    (pct != null
      ? '<div class="gauge" style="margin:8px 0 2px"><i style="width:' +
        pct +
        '%;background:' +
        (pct >= 80 ? 'var(--bad)' : pct >= 50 ? 'var(--gold)' : 'var(--ok)') +
        '"></i></div>'
      : '') +
    (sub ? '<div class="dim" style="font-size:12px">' + sub + '</div>' : '') +
    '</div>'
  );
}
async function renderSrv() {
  const el = $('srv');
  if (!el) return;
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML =
      '<div class="glass card"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">🖥 Server holati</h2><div style="flex:1"></div><button class="pill" data-act="renderSrv()">↻ Yangilash</button></div><div id="srvBody" class="dim" style="margin-top:12px">Yuklanmoqda…</div></div>' +
      '<div class="grid" style="grid-template-columns:1fr 1fr;align-items:start;margin-top:14px"><div class="glass card"><h2>💾 Zaxira</h2><div class="dim" style="font-size:13px;line-height:1.5;margin-bottom:12px">Barcha sozlamalar (jamoalar, ochiq missiyalar), liga, arxiv va talabalar progressi bitta JSON faylga yoziladi. Parol va tokenlar faylga kirmaydi.</div>' +
      '<button class="btn" data-act="bkDownload(this)">⬇ To‘liq zaxirani yuklab olish</button><div style="margin-top:12px"><label class="btn ghost" style="display:inline-block">⬆ Fayldan tiklash<input type="file" accept=".json,application/json" style="display:none" data-act-ch="bkUpload(this)"></label></div><div id="bkMsg" class="dim" style="font-size:13px;margin-top:10px;min-height:18px"></div></div>' +
      '<div class="glass card"><h2>🗓 Kunlik snapshotlar</h2><div class="dim" style="font-size:13px;line-height:1.5;margin-bottom:10px">Server har kuni 00:00 da (Toshkent) avtomatik snapshot oladi, oxirgi 14 kun saqlanadi. Tiklashdan oldin joriy holat ham avtomatik saqlanadi.</div><button class="pill" data-act="snapNow(this)">📸 Hozir snapshot olish</button><div id="snapList" style="margin-top:10px"></div></div></div>';
  }
  let r;
  try {
    r = await adm({ a: 'srv.stat' }, false, 20000);
  } catch (e) {
    if ($('srvBody')) $('srvBody').textContent = 'Server bilan aloqa yo‘q.';
    return;
  }
  if (!r || !r.ok) {
    $('srvBody').textContent = 'Holatni olib bo‘lmadi: ' + esc((r && r.err) || '');
    return;
  }
  const T = r.today || {},
    Y = r.yday || {};
  const doReq = Math.round((T.ws || 0) + (T.wsm || 0) / 20 + (T.ntf || 0));
  let h =
    '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">' +
    kpi(
      'BUGUNGI API SO‘ROVLARI',
      T.req || 0,
      r.limits.req,
      'kecha: ' + fmtN(Y.req || 0) + ' · bepul tarif limiti — kuniga',
    ) +
    kpi(
      'DURABLE OBJECT (taxminiy)',
      doReq,
      r.limits.doreq,
      'WebSocket xabarlari: ' + fmtN(T.wsm || 0) + ' (20 tasi = 1 so‘rov)',
    ) +
    kpi('JONLI ULANISHLAR BUGUN', T.wsc || 0, 0, 'holat yuborildi: ' + fmtN(T.wsb || 0) + ' marta') +
    kpi('D1 JAVOB VAQTI', r.d1ms, 0, 'ms · xatolar bugun: ' + fmtN(T.err || 0)) +
    '</div>';
  h +=
    '<div class="dim" style="font-size:12px;margin-top:8px">Hisoblagichlar taxminiy (server xotirasida yig‘ilib, daqiqasiga bir yoziladi). Aniq raqamlar — Cloudflare panelida. Limit 05:00 da (Toshkent) yangilanadi.</div>';
  const c = r.counts || {};
  h +=
    '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:12px;font-size:14px"><span>🗂 Arxiv: <b>' +
    fmtN(c.a) +
    '</b></span><span>🎓 Progress: <b>' +
    fmtN(c.p) +
    '</b></span><span>🧾 Javoblar jurnali: <b>' +
    fmtN(c.l) +
    '</b></span><span>📸 Oxirgi snapshot: <b>' +
    esc(c.s || '—') +
    '</b></span></div>';
  h +=
    '<h3 style="margin-top:18px">Ochiq xonalar</h3>' +
    (r.rooms.length
      ? '<table><tr><th>Guruh</th><th>Xona</th><th>Missiya</th><th>Bosqich</th><th>Qo‘shilgan</th><th>Ulangan telefon</th><th>Shtab</th><th>Harakatsiz</th></tr>' +
        r.rooms
          .map(
            x =>
              '<tr><td><b>' +
              esc(x.gr) +
              '</b></td><td>' +
              esc(x.room) +
              '</td><td>' +
              esc(x.mid) +
              '</td><td>' +
              esc(x.ph) +
              '</td><td>' +
              x.joined +
              '</td><td>' +
              (x.ws ? x.ws.s : '—') +
              '</td><td>' +
              (x.ws ? x.ws.t : '—') +
              '</td><td>' +
              Math.round(x.idle / 60000) +
              ' daq</td></tr>',
          )
          .join('') +
        '</table>'
      : '<div class="dim">Hozir ochiq xona yo‘q.</div>');
  h +=
    '<h3 style="margin-top:18px">Oxirgi server xatolari</h3>' +
    (r.errs.length
      ? '<table>' +
        r.errs
          .slice(0, 10)
          .map(
            e =>
              '<tr><td class="dim" style="white-space:nowrap">' +
              new Date(e.t).toLocaleString('ru-RU') +
              '</td><td><b>' +
              esc(e.w) +
              '</b></td><td style="font-size:13px">' +
              esc(e.m) +
              '</td></tr>',
          )
          .join('') +
        '</table><button class="pill" style="margin-top:8px" data-act="errClear()">Ro‘yxatni tozalash</button>'
      : '<div class="dim">Xato qayd etilmagan ✓</div>');
  $('srvBody').innerHTML = h;
  $('srvBody').classList.remove('dim');
  renderSnaps();
  renderTg();
  renderPrem();
}
/* v10: Premium (freemium) paneli */
async function renderPrem() {
  let box = $('premBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'premBox';
    box.className = 'glass card';
    box.style.marginTop = '14px';
    $('srv').appendChild(box);
  }
  let r, pl, sb;
  try {
    [r, pl, sb] = await Promise.all([adm({ a: 'plan.get' }), adm({ a: 'pay.list' }), adm({ a: 'sub.list' })]);
  } catch (e) {
    box.innerHTML = '<h2>💳 Premium</h2><div class="dim">Server bilan aloqa yo‘q.</div>';
    return;
  }
  if (!r.ok) {
    box.innerHTML = '<h2>💳 Premium</h2><div class="dim">' + esc(r.err || '') + '</div>';
    return;
  }
  const P = r.plan,
    st = r.stat || {},
    pv = r.prov || {};
  const cb = (k, l, on, dis) =>
    '<label style="display:inline-flex;gap:6px;align-items:center;margin:4px 12px 4px 0;' +
    (dis ? 'opacity:.5' : '') +
    '"><input type="checkbox" id="pl_' +
    k +
    '" ' +
    (on ? 'checked' : '') +
    (dis ? ' disabled' : '') +
    '> ' +
    l +
    '</label>';
  let h =
    '<h2 style="margin:0">💳 Premium (talaba obunasi)</h2><div class="dim" style="font-size:13px;margin:4px 0 10px">Premium: yakka mashq (ochilgan missiyalarning barcha bosqichlari), xatolar jildi va shaxsiy tahlil. Jonli seminar, dalillar va liga — hammaga bepul («faqat premium» guruhdan tashqari).</div>';
  h +=
    '<div style="display:flex;gap:18px;flex-wrap:wrap;font-size:14px"><span>⭐ Faol obunalar: <b>' +
    fmtN(st.act || 0) +
    '</b> (sinovda: ' +
    fmtN(st.tri || 0) +
    ')</span><span>💰 Tushum: <b>' +
    fmtN(st.sum || 0) +
    '</b> so‘m</span><span>✨ Stars: <b>' +
    fmtN(st.stars || 0) +
    '</b></span></div>';
  h +=
    '<h3 style="margin-top:14px">Guruhlar</h3><div class="dim" style="font-size:12.5px;margin-bottom:6px">Belgilangan guruhda premium hamma talabaga bepul. Standart — pullik: talabaga faqat jonli seminar bepul, yakka mashq, xatolar jildi va tahlil — obuna bilan.</div>' +
    GROUPS.map(g => {
      const x = GR[g] || {};
      return (
        '<div style="display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;margin:4px 0"><b style="min-width:70px">' +
        esc(g) +
        '</b><label style="display:inline-flex;gap:6px;align-items:center;' +
        (x.ponly ? 'opacity:.5' : '') +
        '"><input type="checkbox" id="pf_' +
        g +
        '" ' +
        (x.free === true && !x.ponly ? 'checked' : '') +
        (x.ponly ? ' disabled' : '') +
        ' data-act-ch="premFree(\'' +
        g +
        '\',this)"> bepul</label><label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" ' +
        (x.ponly ? 'checked' : '') +
        ' data-act-ch="premOnly(\'' +
        g +
        '\',this)"> 🔒 faqat premium (jonli seminar ham)</label><label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" ' +
        (x.masof ? 'checked' : '') +
        ' data-act-ch="grpMasof(\'' +
        g +
        '\',this)"' +
        (x.masof ? '' : ' disabled') +
        '> 🌐 masofaviy (faqat yangi guruh — panel: Seminar → ➕)</label></div>'
      );
    }).join('') +
    '<div class="dim" style="font-size:12px;margin-top:2px">«Faqat premium» — masalan, mehmonlar guruhi: obunasiz talaba jonli seminarga ham kira olmaydi (sinov muddati ham obuna hisoblanadi).</div>';
  h +=
    '<h3 style="margin-top:14px">Tarif</h3><div class="grid" style="grid-template-columns:repeat(4,1fr);gap:8px">' +
    [
      ['price', 'Narx (so‘m)', P.price],
      ['days', 'Muddat (kun)', P.days],
      ['stars', 'Telegram Stars', P.stars],
      ['trial', 'Sinov (kun)', P.trial],
      ['yr_price', 'Yillik narx (so‘m)', P.yr_price],
      ['yr_days', 'Yillik muddat (kun)', P.yr_days],
    ]
      .map(
        ([k, l, v]) =>
          '<label class="dim" style="font-size:12px">' +
          l +
          '<input id="pl_' +
          k +
          '" type="number" value="' +
          v +
          '" style="width:100%;box-sizing:border-box"></label>',
      )
      .join('') +
    '</div>';
  h +=
    '<div style="margin-top:8px">' +
    cb(
      'payme',
      'Payme — asosiy usul' + (pv.payme ? (pv.test ? ' (sinov kassasi)' : '') : ' (sozlanmagan)'),
      P.payme,
      !pv.payme,
    ) +
    cb('click', 'Click' + (pv.click ? '' : ' (sozlanmagan)'), P.click, !pv.click) +
    cb('stars_on', 'Telegram Stars', P.stars_on, !pv.stars) +
    cb('manual_on', 'Qo‘lda to‘lov', P.manual_on) +
    cb('yr_on', 'Yillik tarif', P.yr_on) +
    '</div>';
  h +=
    '<label class="dim" style="font-size:12px;display:block;margin-top:6px">Qo‘lda to‘lov yo‘riqnomasi (karta raqami, egasi, izohga nima yozish)<textarea id="pl_manual" maxlength="600" rows="2" style="width:100%;box-sizing:border-box">' +
    esc(P.manual || '') +
    '</textarea></label>';
  h += '<button class="pill" style="margin-top:6px" data-act="premSave(this)">💾 Tarifni saqlash</button>';
  const pend = (pl.list || []).filter(x => x.status === 'pending');
  h +=
    '<h3 style="margin-top:16px">Qo‘lda to‘lov so‘rovlari (' +
    pend.length +
    ')</h3>' +
    (pend.length
      ? '<table>' +
        pend
          .map(
            x =>
              '<tr><td><b>' +
              esc(x.name) +
              '</b> · ' +
              esc(x.gr) +
              '</td><td>' +
              fmtN(x.amount) +
              ' so‘m</td><td class="dim" style="font-size:12.5px">' +
              esc(x.note || '') +
              '</td><td class="dim">' +
              new Date(x.ts).toLocaleString('ru-RU') +
              '</td><td style="white-space:nowrap"><button class="pill" data-act="premApprove(\'' +
              x.id +
              '\',1)">✅ Tasdiqlash</button> <button class="pill" data-act="premApprove(\'' +
              x.id +
              '\',0)">✕</button></td></tr>',
          )
          .join('') +
        '</table>'
      : '<div class="dim">Yo‘q.</div>');
  const MN = { click: 'Click', payme: 'Payme', stars: 'Stars', manual: 'Qo‘lda', admin: 'Sovg‘a' },
    SN = {
      paid: '✅ to‘landi',
      pending: '⏳ kutilmoqda',
      new: 'yaratilgan',
      cancel: '✕ bekor',
      refund: '↩ qaytarildi',
    };
  const done = (pl.list || []).filter(x => x.status !== 'new').slice(0, 30);
  h +=
    '<h3 style="margin-top:16px">Oxirgi to‘lovlar</h3>' +
    (done.length
      ? '<table><tr><th>Sana</th><th>Talaba</th><th>Usul</th><th>Summa</th><th>Kun</th><th>Holat</th></tr>' +
        done
          .map(
            x =>
              '<tr><td class="dim">' +
              new Date(x.ts).toLocaleDateString('ru-RU') +
              '</td><td>' +
              esc(x.name) +
              ' · ' +
              esc(x.gr) +
              '</td><td>' +
              (MN[x.method] || x.method) +
              '</td><td>' +
              fmtN(x.amount) +
              (x.method === 'stars' ? ' ⭐' : '') +
              '</td><td>' +
              x.days +
              '</td><td>' +
              (SN[x.status] || x.status) +
              '</td></tr>',
          )
          .join('') +
        '</table>'
      : '<div class="dim">Yo‘q.</div>');
  const act = (sb.list || []).filter(x => x.on);
  h +=
    '<h3 style="margin-top:16px">Faol obunalar (' +
    act.length +
    ')</h3>' +
    (act.length
      ? '<table>' +
        act
          .slice(0, 100)
          .map(
            x =>
              '<tr><td>' +
              esc(x.name) +
              '</td><td>' +
              esc(x.gr) +
              '</td><td>' +
              new Date(x.until).toLocaleDateString('ru-RU') +
              ' gacha</td><td class="dim">' +
              (x.src === 'trial' ? 'sinov' : esc(x.src || '')) +
              '</td></tr>',
          )
          .join('') +
        '</table>'
      : '<div class="dim">Yo‘q.</div>');
  h +=
    '<div style="margin-top:10px"><button class="pill" data-act="premGrant()">🎁 Talabaga kun qo‘shish</button></div>';
  box.innerHTML = h;
}
async function grpMasof(g, cbx) {
  try {
    const r = await adm({ a: 'grp.masof', gr: g, on: cbx.checked ? 1 : 0 });
    if (r.ok) {
      if (GR[g]) GR[g].masof = !!r.masof;
    } else cbx.checked = !cbx.checked;
  } catch (e) {
    cbx.checked = !cbx.checked;
  }
}
async function premOnly(g, cbx) {
  try {
    const r = await adm({ a: 'plan.ponly', gr: g, on: cbx.checked ? 1 : 0 });
    if (r.ok) {
      if (GR[g]) {
        GR[g].ponly = r.ponly;
        GR[g].free = r.free;
      }
      const f = $('pf_' + g);
      if (f) {
        f.disabled = r.ponly;
        f.checked = r.free;
        f.parentNode.style.opacity = r.ponly ? '.5' : '';
      }
    } else cbx.checked = !cbx.checked;
  } catch (e) {
    cbx.checked = !cbx.checked;
  }
}
async function premFree(g, cbx) {
  try {
    const r = await adm({ a: 'plan.free', gr: g, free: cbx.checked ? 1 : 0 });
    if (r.ok) {
      if (GR[g]) GR[g].free = r.free;
    } else cbx.checked = !cbx.checked;
  } catch (e) {
    cbx.checked = !cbx.checked;
  }
}
async function premSave(b) {
  const v = k => $('pl_' + k),
    plan = {
      price: +v('price').value,
      days: +v('days').value,
      stars: +v('stars').value,
      trial: +v('trial').value,
      manual: v('manual').value,
      click: v('click').checked ? 1 : 0,
      payme: v('payme').checked ? 1 : 0,
      stars_on: v('stars_on').checked ? 1 : 0,
      manual_on: v('manual_on').checked ? 1 : 0,
      yr_price: +v('yr_price').value,
      yr_days: +v('yr_days').value,
      yr_on: v('yr_on').checked ? 1 : 0,
    };
  b.disabled = true;
  try {
    const r = await adm({ a: 'plan.set', plan });
    uiInfo(
      r.ok ? '✅ Saqlandi' : 'Xato',
      r.ok ? 'Yangi tarif darhol amal qiladi (faqat yangi to‘lovlarga).' : esc(r.err || ''),
    );
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
  b.disabled = false;
  renderPrem();
}
async function premApprove(id, ok) {
  if (
    !(await uiConfirm(
      ok ? 'To‘lovni tasdiqlash' : 'So‘rovni rad etish',
      ok ? 'Pul kelganini tekshirdingizmi? Talabaga premium muddati qo‘shiladi.' : 'So‘rov bekor qilinadi.',
      ok ? 'Tasdiqlash' : 'Rad etish',
    ))
  )
    return;
  try {
    const r = await adm({ a: 'pay.approve', id, ok });
    if (!r.ok) uiInfo('Xato', esc(r.err || ''));
  } catch (e) {}
  renderPrem();
}
async function premGrant() {
  const v = await uiAsk({
    title: 'Talabaga premium kun qo‘shish',
    text: 'Ism yakka mashqdagi kabi yozilsin. Manfiy son — kunni ayirish.',
    ok: 'Qo‘shish',
    fields: [
      { id: 'g', label: 'Guruh', max: 12, val: GROUPS[0] },
      { id: 'n', label: 'Familiya Ism', max: 40 },
      { id: 'd', label: 'Kun', max: 4, val: '30' },
      { id: 'note', label: 'Izoh', max: 200 },
    ],
    check: v =>
      !GROUPS.includes(v.g.trim())
        ? 'Guruh topilmadi'
        : v.n.trim().split(/\s+/).length < 2
          ? 'Familiya va ismni yozing'
          : !+v.d
            ? 'Kun sonini yozing'
            : '',
  });
  if (!v) return;
  try {
    const r = await adm({ a: 'sub.grant', gr: v.g.trim(), name: v.n.trim(), days: +v.d, note: v.note });
    uiInfo(
      r.ok ? '✅ Qo‘shildi' : 'Xato',
      r.ok ? 'Muddat: ' + new Date(r.until).toLocaleDateString('ru-RU') + ' gacha.' : esc(r.err || ''),
    );
  } catch (e) {}
  renderPrem();
}
/* v10: Telegram bot paneli */
async function renderTg() {
  let box = $('tgBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'tgBox';
    box.className = 'glass card';
    box.style.marginTop = '14px';
    $('srv').appendChild(box);
  }
  let r;
  try {
    r = await adm({ a: 'tg.status' }, false, 20000);
  } catch (e) {
    box.innerHTML = '<h2>📲 Telegram</h2><div class="dim">Server bilan aloqa yo‘q.</div>';
    return;
  }
  if (!r.ok) {
    box.innerHTML = '<h2>📲 Telegram</h2><div class="dim">' + esc(r.err || '') + '</div>';
    return;
  }
  let h =
    '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">📲 Telegram bot</h2><div style="flex:1"></div>' +
    (r.bot
      ? '<a class="pill" target="_blank" rel="noopener" href="https://t.me/' + esc(r.bot) + '">@' + esc(r.bot) + '</a>'
      : '') +
    '</div>';
  if (!r.token || !r.secret) {
    box.innerHTML =
      h +
      '<div class="dim" style="font-size:13.5px;line-height:1.6;margin-top:10px">Bot hali ulanmagan. Serverga <b>BOT_TOKEN</b> va <b>TG_SECRET</b> maxfiy qiymatlarini, <b>wrangler.toml</b> ga <b>BOT_USERNAME</b> ni qo‘ying (DEPLOY.md, «Telegram» bo‘limi), keyin shu yerda «Webhookni o‘rnatish» tugmasini bosing.</div>';
    return;
  }
  const u = r.users || {},
    wh = r.wh || {};
  h +=
    '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:12px;font-size:14px"><span>🎓 Talabalar: <b>' +
    fmtN(u.s || 0) +
    '</b></span><span>⏳ Ro‘yxatdan o‘tmoqda: <b>' +
    fmtN(u.p || 0) +
    '</b></span><span>🚫 Botni bloklagan: <b>' +
    fmtN(u.b || 0) +
    '</b></span><span>👨‍🏫 O‘qituvchi: <b>' +
    fmtN(u.t || 0) +
    '</b></span><span>📨 Navbatda: <b>' +
    (r.queue == null ? '—' : fmtN(r.queue)) +
    '</b></span></div>';
  h +=
    '<div class="dim" style="font-size:13px;margin-top:6px">Guruhlar bo‘yicha: ' +
    GROUPS.map(g => esc(g) + ' — <b>' + (r.byGr[g] || 0) + '</b>').join(' · ') +
    '</div>';
  h +=
    '<div style="font-size:13px;margin-top:6px">Webhook: ' +
    (wh.url
      ? '<span style="color:var(--ok)">✅ ' + esc(wh.url) + '</span>'
      : '<span style="color:var(--bad)">o‘rnatilmagan</span>') +
    (wh.err ? ' · <span style="color:var(--bad)">' + esc(wh.err) + '</span>' : '') +
    '</div>';
  h +=
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="pill" data-act="tgSetup(this)">⚙ Webhookni o‘rnatish</button><button class="pill" data-act="tgCode()">👨‍🏫 O‘qituvchi sifatida ulash</button><button class="pill" data-act="tgTest(this)">✉ Sinov xabari</button></div>';
  if ((r.teachers || []).length)
    h +=
      '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><b>Ulangan o‘qituvchilar</b><div class="dim" style="font-size:12.5px;margin:4px 0 8px">To‘lov cheklari va hisobotlar shularga boradi. Telefon yo‘qolsa yoki yordamchi ketsa — olib tashlang (parolni almashtirish ham Telegramdagi shtab kirishini bekor qiladi).</div>' +
      r.teachers
        .map(
          x =>
            '<div style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:13.5px"><span>👨‍🏫 ' +
            esc(String(x.tg)) +
            (x.ph ? ' · ' + esc(x.ph) : '') +
            '</span><span class="dim">' +
            (x.adm ? 'shtab ochiq' : 'shtab: parol so‘raladi') +
            (x.b ? ' · 🚫' : '') +
            '</span><div style="flex:1"></div><button class="pill" data-act="tgUnteach(' +
            Number(x.tg) +
            ',this)">✕ Olib tashlash</button></div>',
        )
        .join('') +
      '</div>';
  h +=
    '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><label style="display:flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" ' +
    (r.req ? 'checked' : '') +
    ' data-act-ch="tgReq(this)"> <b>Bot majburiy</b></label><div class="dim" style="font-size:12.5px;margin-top:4px">Yoqilsa, seminarga faqat Telegram (Mini App) orqali qo‘shiladi va ism botdagi ro‘yxatdan olinadi. Hamma talaba botdan o‘tgach yoqing.</div></div>';
  h +=
    '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><b>Guruh chatlari</b><div class="dim" style="font-size:12.5px;margin:4px 0 8px">Botni guruh chatiga qo‘shing va o‘sha chatda <code>/bind 105</code> deb yozing (siz o‘qituvchi sifatida ulangan bo‘lishingiz kerak).</div>' +
    (r.chats.length
      ? r.chats
          .map(
            c =>
              '<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><b style="min-width:60px">' +
              esc(c.gr) +
              '</b><span class="dim">' +
              esc(c.title || '') +
              '</span><div style="flex:1"></div><button class="pill" data-act="tgPost(\'' +
              esc(c.gr) +
              '\',\'liga\')">🏆 Ligani yuborish</button><button class="pill" data-act="tgPost(\'' +
              esc(c.gr) +
              "','text')\">✍ E’lon</button></div>",
          )
          .join('')
      : '<div class="dim">Hali bog‘langan chat yo‘q.</div>') +
    '</div>';
  box.innerHTML = h;
}
async function tgSetup(b) {
  b.disabled = true;
  try {
    const r = await adm({ a: 'tg.setup' }, false, 30000);
    uiInfo(
      r.ok ? '✅ Tayyor' : 'Xato',
      r.ok
        ? 'Webhook, buyruqlar va «DOYSE» menyu tugmasi o‘rnatildi.'
        : 'Telegram javobi: ' + esc(String(r.webhook || r.err || '')) + ' ' + esc(String(r.menu || '')),
    );
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
  b.disabled = false;
  renderTg();
}
async function tgCode() {
  try {
    const r = await adm({ a: 'tg.code' });
    if (!r.ok) return;
    uiInfo(
      'O‘qituvchi sifatida ulash',
      (r.link
        ? 'Telefoningizda shu havolani oching (10 daqiqa amal qiladi):<div style="margin:10px 0;word-break:break-all"><a href="' +
          esc(r.link) +
          '" target="_blank" rel="noopener" style="color:var(--gold);font-weight:800">' +
          esc(r.link) +
          '</a></div><div id="tgQr" style="display:flex;justify-content:center"></div>'
        : '') +
        'Yoki botga yozing: <b>/shtab ' +
        esc(r.code) +
        '</b>',
    );
    setTimeout(() => {
      try {
        if (r.link && window.QRCode && $('tgQr')) new QRCode($('tgQr'), { text: r.link, width: 180, height: 180 });
      } catch (e) {}
    }, 50);
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
}
async function tgTest(b) {
  b.disabled = true;
  try {
    const r = await adm({ a: 'tg.test' });
    uiInfo(
      'Sinov',
      r.n
        ? 'Xabar ' + r.n + ' ta o‘qituvchiga navbatga qo‘yildi.'
        : 'Hali ulangan o‘qituvchi yo‘q — «O‘qituvchi sifatida ulash» ni bosing.',
    );
  } catch (e) {}
  b.disabled = false;
}
async function tgUnteach(tg, b) {
  if (
    !(await uiConfirm(
      'O‘qituvchini olib tashlash',
      'Telegram ID <b>' +
        esc(String(tg)) +
        '</b>: to‘lov tugmalari, hisobotlar va Telegramdagi shtab kirishi bekor qilinadi.',
      'Olib tashlash',
    ))
  )
    return;
  b.disabled = true;
  try {
    const r = await adm({ a: 'tg.unteach', tg });
    if (!r.ok) uiInfo('Xato', esc(r.err || ''));
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
  renderTg();
}
async function tgReq(cb) {
  try {
    const r = await adm({ a: 'tg.req', on: cb.checked ? 1 : 0 });
    if (!r.ok) cb.checked = !cb.checked;
  } catch (e) {
    cb.checked = !cb.checked;
  }
}
async function tgPost(gr, kind) {
  let text = '';
  if (kind === 'text') {
    const v = await uiAsk({
      title: 'E’lon · ' + gr,
      text: 'Guruh chatiga yuboriladi.',
      ok: 'Yuborish',
      fields: [{ id: 't', label: 'Matn', max: 1000 }],
      check: v => (!v.t.trim() ? 'Matnni yozing' : ''),
    });
    if (!v) return;
    text = v.t;
  } else if (!(await uiConfirm('Ligani yuborish', gr + ' guruhi chatiga joriy liga jadvali yuboriladi.', 'Yuborish')))
    return;
  try {
    const r = await adm({ a: 'tg.post', gr, kind, text });
    uiInfo(r.ok ? '✅ Yuborildi' : 'Xato', r.ok ? 'Guruh chatiga yuborildi.' : esc(r.d || r.err || ''));
  } catch (e) {
    uiInfo('Aloqa xatosi', 'Server bilan aloqa yo‘q.');
  }
}
async function renderSnaps() {
  const el = $('snapList');
  if (!el) return;
  let r;
  try {
    r = await adm({ a: 'bk.snaps' });
  } catch (e) {
    return;
  }
  if (!r.ok || !r.list.length) {
    el.innerHTML = '<div class="dim">Hali snapshot yo‘q (birinchisi bugun tunda olinadi).</div>';
    return;
  }
  el.innerHTML =
    '<table><tr><th>Snapshot</th><th>Arxiv</th><th>Progress</th><th></th></tr>' +
    r.list
      .map(
        x =>
          '<tr><td>' +
          esc(x.day) +
          '</td><td>' +
          x.a +
          '</td><td>' +
          x.p +
          '</td><td><button class="pill" data-d="' +
          esc(x.day) +
          '" data-act="snapRestore(this.dataset.d)">↺ Tiklash</button></td></tr>',
      )
      .join('') +
    '</table>';
}
async function snapNow(b) {
  b.disabled = true;
  try {
    const r = await adm({ a: 'bk.snap', label: 'qolda' });
    if (r.ok) renderSnaps();
  } catch (e) {}
  b.disabled = false;
}
async function snapRestore(day) {
  if (
    !(await uiConfirm(
      'Snapshotdan tiklash',
      '<b>' +
        esc(day) +
        '</b> holatiga qaytariladi: jamoalar, ochiq missiyalar va liga. Arxiv va talabalar progressidan faqat yo‘qolgan yoki eskiroq yozuvlar tiklanadi — keyin ro‘yxatdan o‘tganlar, yangiroq natijalar va PINlar saqlanadi. Joriy holat avval alohida snapshot sifatida saqlanadi.',
      'Tiklash',
    ))
  )
    return;
  if (!(await uiConfirm('Tasdiqlang', 'Haqiqatan ham tiklaymizmi?', 'Ha, tiklash'))) return;
  try {
    const r = await adm({ a: 'bk.restore', day }, false, 60000);
    if (r.ok) {
      const c = await adm({ a: 'cfg' });
      if (c.ok) applyCfg(c.groups);
      sv('arch', []);
      await pullArch();
      uiInfo('✅ Tiklandi', 'Oldingi holat <b>' + esc(r.pre) + '</b> nomi bilan saqlandi.');
      renderSrv();
    } else uiInfo('Tiklab bo‘lmadi', esc(r.err || ''));
  } catch (e) {
    uiInfo('Xato', 'Server bilan aloqa yo‘q.');
  }
}
async function bkCollect(msg) {
  const out = { app: 'DOYSE', v: 14, ts: Date.now(), kv: [], arch: [], prog: [], sub: [], pay: [] };
  for (const part of ['kv', 'arch', 'prog', 'sub', 'pay']) {
    let off = 0;
    for (let guard = 0; guard < 500; guard++) {
      const r = await adm({ a: 'bk.export', part, off }, false, 60000);
      if (!r.ok) throw new Error(r.err || 'export');
      out[part] = out[part].concat(r.rows);
      if (msg) msg(part + ': ' + out[part].length);
      if (r.next == null) break;
      off = r.next;
    }
  }
  return out;
}
function dlJson(obj, name) {
  const blob = new Blob([JSON.stringify(obj)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 2000);
}
async function bkDownload(btn) {
  const m = $('bkMsg');
  if (btn) btn.disabled = true;
  try {
    const d = await bkCollect(t => {
      if (m) m.textContent = '⏳ ' + t;
    });
    dlJson(d, 'DOYSE_zaxira_' + new Date().toISOString().slice(0, 10) + '.json');
    if (m)
      m.textContent =
        '✅ Yuklab olindi: ' +
        d.arch.length +
        ' ta arxiv, ' +
        d.prog.length +
        ' ta progress, ' +
        d.sub.length +
        ' ta obuna, ' +
        d.pay.length +
        ' ta to‘lov.';
    return true;
  } catch (e) {
    if (m) m.textContent = '⚠ Zaxira olinmadi: ' + esc(e.message);
    return false;
  } finally {
    if (btn) btn.disabled = false;
  }
}
async function bkUpload(inp) {
  const f = inp.files && inp.files[0];
  inp.value = '';
  if (!f) return;
  const m = $('bkMsg');
  let d;
  try {
    d = JSON.parse(await f.text());
  } catch (e) {
    uiInfo('Fayl o‘qilmadi', 'Bu DOYSE zaxira fayli emas.');
    return;
  }
  if (!d || d.app !== 'DOYSE' || !Array.isArray(d.arch)) {
    uiInfo('Fayl mos emas', 'Bu DOYSE zaxira fayli emas.');
    return;
  }
  if (
    !(await uiConfirm(
      'Zaxiradan tiklash',
      esc(f.name) +
        ': ' +
        (d.kv || []).length +
        ' ta sozlama, ' +
        d.arch.length +
        ' ta arxiv, ' +
        (d.prog || []).length +
        ' ta progress' +
        (d.sub || d.pay
          ? ', ' + (d.sub || []).length + ' ta obuna, ' + (d.pay || []).length + ' ta to‘lov (mavjudlari saqlanadi)'
          : '') +
        '.<br>Mavjud yozuvlar fayldagilari bilan almashtiriladi (fayldan tashqaridagilar o‘chirilmaydi). Avval joriy holat snapshotga saqlanadi.',
      'Tiklash',
    ))
  )
    return;
  try {
    m.textContent = '⏳ Joriy holat saqlanmoqda…';
    const s = await adm({ a: 'bk.snap', label: 'import' }, false, 60000);
    if (!s.ok) throw new Error(s.err || 'snap');
    const send = async (part, rows, n) => {
      for (let i = 0; i < rows.length; i += n) {
        const r = await adm({ a: 'bk.import', part, rows: rows.slice(i, i + n) }, false, 60000);
        if (!r.ok) throw new Error(r.err || 'import');
        m.textContent = '⏳ ' + part + ': ' + Math.min(rows.length, i + n) + ' / ' + rows.length;
      }
    };
    await send('kv', d.kv || [], 50);
    await send('arch', d.arch, 20);
    await send('prog', d.prog || [], 100);
    if (Array.isArray(d.sub)) await send('sub', d.sub, 200);
    if (Array.isArray(d.pay)) await send('pay', d.pay, 200);
    const c = await adm({ a: 'cfg' });
    if (c.ok) applyCfg(c.groups);
    sv('arch', []);
    await pullArch();
    m.textContent = '✅ Tiklandi. Oldingi holat snapshoti: ' + s.day;
    renderSnaps();
  } catch (e) {
    m.textContent = '⚠ Tiklash to‘xtadi: ' + esc(e.message) + '. Snapshotdan qaytarishingiz mumkin.';
  }
}

/* ---------- boot ---------- */
pinInit();

/* 17.11 CSP: data-act uchun nomli funksiyalar (act.js) */
function toPanelSem() {
  try {
    sessionStorage.removeItem('dyWide');
  } catch (e) {}
  location.href = 'panel?t=sem';
}
function stageEndQ() {
  xConfirm('Bosqichni hozir yakunlaysizmi?', { ok: 'Yakunlash' }).then(y => {
    if (y) stageEnd();
  });
}
function copyBtn(el, t) {
  navigator.clipboard &&
    navigator.clipboard.writeText(t).then(() => {
      el.textContent = '✓ Nusxalandi';
    });
}
function docOpenS(e, id) {
  e.stopPropagation();
  showDoc(id);
}
function envBonusS(e, k) {
  e.stopPropagation();
  envBonus(k);
}
function printPage() {
  window.print();
}
function blurEl(el) {
  el.blur();
}
function selEl(el) {
  el.select();
}
function errClear() {
  adm({ a: 'srv.errclear' }).then(renderSrv);
}
