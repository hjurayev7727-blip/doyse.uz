/* ---------- 10.11 (28-poll, 13–15-savol): video ma'ruza sahifasi (mundarija + Ma'ruza xaritasi, tezlik, davom ettirish, boshi bepul)
   va konspekt sahifasi (qoida + manba, slaydlar, «imtihonda qanday so'raladi»). Ma'lumot: TP/TPK, /api?action=oyin, slides19 (v19). ---------- */
const VD3 = {
  'jh-m08': {
    src: '/video/jh-m08-boshi.mp4',
    full: 1,
    poster: '/video/jh-m08.jpg',
    dur: '16:58',
    sum: 'Ishtirokchilik tushunchasi, belgilari, 4 turi va shakllari, eksess, ixtiyoriy qaytish va daxldorlik — JK 27–31-moddalar.',
    ch: [
      [0, 'Kirish va reja'],
      [65, 'Tushuncha va mohiyat (JK 27-m.)'],
      [123, 'Obyektiv va subyektiv belgilar'],
      [206, 'Bajaruvchi'],
      [344, 'Tashkilotchi va dalolatchi'],
      [440, 'Yordamchi'],
      [497, '1-vaziyat: o‘ylash vaqti'],
      [537, 'Shakllari (JK 29-m.)'],
      [686, 'Javobgarlik va eksess (JK 30-m.)'],
      [775, '2-vaziyat: o‘ylash vaqti'],
      [816, 'Ixtiyoriy qaytish'],
      [866, 'Daxldorlik (JK 31-m.)'],
      [953, 'Xulosa va nazorat savollari'],
    ],
  },
};
const FREE3 = 180; // bepul fayl o'zi 3 daqiqalik; to'liq video — R2, faqat Premium/ustozga imzoli havola (web.vid.url)
const VFULL = {},
  vFullOk = () => prem3() || !!ME.staff;
function vFull(k) {
  if (!VD3[k]?.full || !vFullOk() || VFULL[k]) return;
  VFULL[k] = '…';
  api({ a: 'web.vid.url', token: SES, k }).then(r => {
    if (!r.ok) {
      VFULL[k] = '';
      return;
    }
    VFULL[k] = r.url;
    const v = document.getElementById('vd3');
    if (v && document.querySelector(`[data-vk="${k}"]`)) {
      const t = v.currentTime,
        p = !v.paused;
      v.src = r.url;
      v.currentTime = t;
      if (p) v.play().catch(() => {});
    }
  });
}
const fanN3 = id => (STATS.fans || []).find(f => f.id === id)?.n || 'Fan';
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const vKey = k => `dy_vpos_${k}`;
function vPos(k) {
  try {
    return +localStorage.getItem(vKey(k)) || 0;
  } catch {
    return 0;
  }
}
function vSave(k, t) {
  try {
    localStorage.setItem(vKey(k), String(Math.floor(t)));
  } catch {
    /* saqlash shart emas */
  }
}
const tLinks3 = (k, cur) => {
  const t = TPK[k],
    L = [
      [`#/fanlar/${t.fan}/${k}`, 'Mashq'],
      ...(hasV(k) ? [[`#/video/${k}`, 'Video']] : []),
      [`#/konspekt/${k}`, 'Konspekt'],
      ...Object.entries(KZ3)
        .filter(([, K]) => `${K.fan}-${K.t}` === k)
        .map(([id]) => [`#/kazus/${id}`, 'Kazus']),
    ];
  return t
    ? `<nav class="tl3" aria-label="Mavzu materiallari">${L.map(([u, n]) => `<a href="${u}"${n === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`
    : '';
};

/* VIDEO */
function vOutline(k) {
  const t = TPK[k];
  const L = fanTopics(t.fan);
  return `<aside class="vo3"><b>${esc(fanN3(t.fan))}</b><ol>${L.map((x, i) => [x, i])
    .filter(([x]) => hasV(x.k) || x.k === k)
    .map(([x, i]) => {
      const on = x.k === k,
        has = hasV(x.k),
        d = VD3[x.k]?.dur || 'Video';
      return `<li><${has ? `a href="#/video/${x.k}"` : 'span'} class="${on ? 'on' : ''}${has ? '' : ' soon'}"><i>${i + 1}</i><span>${esc(x.title)}</span>${has ? `<small>${d}</small>` : '<small>Video tayyorlanmoqda</small>'}</${has ? 'a' : 'span'}></li>`;
    })
    .join('')}</ol></aside>`;
}
/* DOYSE video qatlami (ustoz.js): Creator qo'shgan YouTube videolari va video ichidagi savollar — shu sahifada ham */
// 15.11: Creator videosi (guruhiga) — umumiydan ustun
const ytV = k => VIDM?.[k] || VID?.[k];
const hasV = k => !!(VD3[k] || ytV(k));
function vLoad() {
  if (SES && !VIDM) {
    VIDM = {};
    api({ a: 'web.vid.my', token: SES })
      .then(r => {
        VIDM = r.v || {};
        return api({ a: 'web.vid.mine', token: SES });
      })
      .then(m => {
        for (const v of m?.list || []) VIDM[v.key] = VIDM[v.key] || v;
        if (/^#\/video/.test(location.hash)) route();
      });
  }
  if (VID) return;
  VID = {};
  fetch('/api?action=video')
    .then(r => r.json())
    .then(x => {
      VID = x.v || {};
      if (/^#\/video/.test(location.hash)) route();
    })
    .catch(() => {});
}
function ytPage(k, t) {
  const y = ytV(k);
  setTimeout(() => vidInit(y, k), 0);
  return (
    `<div class="v3 vp3">${vOutline(k)}<div class="vm3"><nav class="bc3"><a href="#/video">Video ma’ruzalar</a><span>/</span><a href="#/fanlar/${t.fan}" data-df="${t.fan}">${esc(fanN3(t.fan))}</a></nav>` +
    `<div class="vw3"><div id="ytp"></div></div><div id="vq" class="vq" hidden></div><div class="vb3"><div><h1>${esc(t.title)}</h1><small>${y.qs?.length ? `${y.qs.length} ta savol video ichida` : ''}${y.by ? ` · ${esc(y.by)}` : ''}</small></div>${y.id && WHO?.creator ? `<button class="ghost" style="min-height:36px" data-vstat="${esc(y.id)}">Natijalar</button>` : ''}</div>${tLinks3(k, 'Video')}</div></div>`
  );
}
function vPage(k) {
  vLoad();
  const v = VD3[k],
    t = TPK[k];
  if (!v && t && ytV(k)) return ytPage(k, t);
  if (!v || !t) return `<div class="v3 kz3"><p>Video topilmadi. <a href="#/video">Ro‘yxatga qaytish</a></p></div>`;
  const lock = !vFullOk(),
    p = vPos(k);
  vFull(k);
  const src = VFULL[k] && VFULL[k] !== '…' ? VFULL[k] : v.src;
  return (
    `<div class="v3 vp3" data-vk="${k}">${vOutline(k)}<div class="vm3"><nav class="bc3"><a href="#/video">Video ma’ruzalar</a><span>/</span><a href="#/fanlar/${t.fan}" data-df="${t.fan}">${esc(fanN3(t.fan))}</a></nav>` +
    `<div class="vw3"><video id="vd3" controls playsinline preload="metadata" poster="${v.poster}" src="${src}"></video><div class="vl3" hidden>${ic2(I3.lock, 22)}<b>Bepul qism tugadi</b><p>To‘liq ma’ruza va butun video kutubxona — Premium’da.</p>${bt3('#/narx', 'Narxlarni ko‘rish')}</div></div>` +
    `<div class="vb3"><div><h1>${esc(t.title)}</h1><p>${esc(v.sum)}</p><small>${v.dur} · ${v.ch.length} bob${lock ? ` · bepul: dastlabki ${FREE3 / 60} daqiqa` : ''}</small></div>` +
    `<div class="sp3x" role="group" aria-label="Tezlik">${[0.75, 1, 1.25, 1.5, 2].map(s => `<button data-vs3="${s}" aria-pressed="${s === 1}">${s}×</button>`).join('')}</div></div>` +
    `${p > 15 ? `<button class="rs3x" data-vj3="${p}">${ic2(I3.go, 15)}Qolgan joydan davom etish — ${mmss(p)}</button>` : ''}${tLinks3(k, 'Video')}` +
    `<section class="mx3"><h2>Ma’ruza xaritasi</h2><ol>${v.ch.map(([s, n]) => `<li><button data-vj3="${s}"${lock && s >= FREE3 ? ' class="lk"' : ''}><time>${mmss(s)}</time><span>${esc(n)}</span>${lock && s >= FREE3 ? ic2(I3.lock, 13) : ''}</button></li>`).join('')}</ol></section></div></div>`
  );
}
function vList() {
  vLoad();
  const L = TP.filter(t => hasV(t.k));
  return `<div class="v3 kz3">${sh3('Video ma’ruzalar', 'Ma’ruza xaritasi bilan — kerakli bobga 1 bosishda', 'Har mavzuning boshi bepul. Qolgan joydan davom etasiz, tezlikni o‘zingiz tanlaysiz.')}<div class="kl3">${L.map(
    t => {
      const v = VD3[t.k] || {
        poster: `https://i.ytimg.com/vi/${ytV(t.k).yt}/hqdefault.jpg`,
        dur: 'Video',
        sum: ytV(t.k).by ? `Muallif: ${ytV(t.k).by}` : '',
        ch: [],
      };
      return `<a class="kc3 vc3" href="#/video/${t.k}"><img src="${v.poster}" alt="" loading="lazy"><div><small>${esc(fanN3(t.fan))} · ${v.dur}</small><b>${esc(t.title)}</b><p>${esc(v.sum)}</p>${v.ch.length ? `<span>${v.ch.length} bob</span>` : ''}</div></a>`;
    },
  ).join(
    '',
  )}</div><p class="nt3">Namuna: Jinoyat huquqi, 8-mavzu. Qolgan mavzular yozilgach shu yerga qo‘shiladi.</p></div>`;
}
V.video = a => (a?.[1] ? vPage(a[1]) : vList());
const vEl = () => document.getElementById('vd3');
function vTick() {
  const v = vEl(),
    w = document.querySelector('[data-vk]');
  if (!v || !w) return;
  const k = w.dataset.vk,
    t = v.currentTime;
  if (!vFullOk() && t >= FREE3) {
    v.pause();
    v.currentTime = FREE3;
    w.querySelector('.vl3').hidden = false;
    return;
  }
  vSave(k, t);
  const ch = VD3[k].ch;
  let i = 0;
  while (i + 1 < ch.length && ch[i + 1][0] <= t) i++;
  for (const [j, b] of [...w.querySelectorAll('.mx3 button')].entries()) b.classList.toggle('on', j === i);
}
document.addEventListener(
  'timeupdate',
  e => {
    if (e.target.id === 'vd3') vTick();
  },
  true,
);
document.addEventListener('click', e => {
  const j = e.target.closest('[data-vj3]'),
    s = e.target.closest('[data-vs3]'),
    v = vEl();
  if (!v || !(j || s)) return;
  if (s) {
    v.playbackRate = +s.dataset.vs3;
    for (const b of document.querySelectorAll('[data-vs3]')) b.setAttribute('aria-pressed', String(b === s));
    return;
  }
  const to = +j.dataset.vj3;
  if (!vFullOk() && to >= FREE3) {
    document.querySelector('.vl3').hidden = false;
    return;
  }
  v.currentTime = to;
  v.play().catch(() => {});
  j.classList.contains('rs3x') && j.remove();
});

/* KONSPEKT */
const KN3 = {};
function knLoad(k) {
  if (KN3[k]) return;
  KN3[k] = { l: 1 };
  const q = (TPK[k]?.games || []).find(g => g.type === 'quiz');
  if (!q) {
    KN3[k] = { it: [] };
    return;
  }
  fetch(`/api?action=oyin&id=${encodeURIComponent(q.id)}`)
    .then(r => r.json())
    .then(x => {
      KN3[k] = { it: x.items || [] };
      if (location.hash === `#/konspekt/${k}`) route();
    })
    .catch(() => {
      KN3[k] = { it: [] };
    });
}
function slReady() {
  if (SLX && Object.keys(SLX).length) return;
  fetch('/slides/index.json')
    .then(r => r.json())
    .then(x => {
      SLX = x;
      if (/^#\/konspekt\//.test(location.hash)) route();
    })
    .catch(() => {});
}
const knRules = it =>
  it
    .filter(y => y.e && y.e.length > 40 && !/^(Bu|U|Ular|Ushbu|Shu)\s/.test(y.e))
    .sort((a, b) => (b.s ? 1 : 0) - (a.s ? 1 : 0))
    .slice(0, 10);
const knAsk = it => it.filter(y => y.o && y.o.length >= 2 && y.o.length <= 4 && y.q.length <= 220).slice(0, 3);
const KO3 = {};
function knPage(k) {
  const t = TPK[k];
  if (!t) return `<div class="v3 kz3"><p>Mavzu topilmadi. <a href="#/konspekt">Ro‘yxatga qaytish</a></p></div>`;
  knLoad(k);
  slReady();
  const d = KN3[k];
  const rules = d.l
    ? '<p class="nt3">Yuklanmoqda…</p>'
    : `<ol class="kr3">${knRules(d.it)
        .map(y => `<li><p>${esc(y.e)}</p>${y.s ? `<cite>${esc(y.s)}</cite>` : ''}</li>`)
        .join('')}</ol>`;
  const ask = d.l
    ? ''
    : knAsk(d.it)
        .map((y, i) => {
          const id = `${k}:${i}`,
            op = KO3[id];
          return `<div class="cq3${op ? ' op' : ''}"><b>${i + 1}</b><p>${esc(y.q)}</p>${op ? `<div class="ca3">${XD('togri', 48)}<p><strong>${esc(y.o[y.c])}</strong>${y.e ? ` — ${esc(y.e)}` : ''}</p></div>` : `<button class="bn3 bg3 bs3" data-ko3="${id}">Javobni ko‘rsat</button>`}</div>`;
        })
        .join('');
  return (
    `<div class="v3 kz3 kn3" data-kn3="${k}"><nav class="bc3"><a href="#/konspekt">Konspektlar</a><span>/</span><a href="#/fanlar/${t.fan}" data-df="${t.fan}">${esc(fanN3(t.fan))}</a></nav>` +
    `<header class="kh3"><h1>${esc(t.title)}</h1><p>Qoidalar, manbalar va imtihon savollari · ${t.games.length} mashq</p></header>${tLinks3(k, 'Konspekt')}` +
    `<section class="ks3"><div class="kt3"><h2>Asosiy qoidalar</h2><small>${!d.l && knRules(d.it).some(y => y.s) ? 'Manba bilan' : 'Bank izohlaridan'}</small></div>${rules}</section>` +
    `${slides19(t)}${ask ? `<section class="cc3"><div class="kt3"><h2>Imtihonda qanday so‘raladi</h2><small>Bankdagi haqiqiy savollar</small></div>${ask}</section>` : ''}</div>`
  );
}
function knList() {
  const F = (STATS.fans || []).filter(f => OPENF.indexOf(f.id) >= 0);
  return `<div class="v3 kz3">${sh3('Konspektlar', 'Har mavzu — qoida, manba va imtihon savoli', 'Fan bo‘yicha mavzuni tanlang. Slaydlar va video bor joyda shu sahifada ochiladi.')}${F.map(
    f =>
      `<section class="kf3"><h2>${esc(f.n)}</h2><ol>${fanTopics(f.id)
        .map(
          (t, i) =>
            `<li><a href="#/konspekt/${t.k}"><i>${i + 1}</i><span>${esc(t.title)}</span>${hasV(t.k) ? `<em>${ic2(I3.vid, 14)}Video</em>` : ''}</a></li>`,
        )
        .join('')}</ol></section>`,
  ).join('')}</div>`;
}
V.konspekt = a => (a?.[1] ? knPage(a[1]) : knList());
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ko3]');
  if (!b) return;
  KO3[b.dataset.ko3] = 1;
  const w = document.querySelector('[data-kn3]');
  if (w) w.outerHTML = knPage(w.dataset.kn3);
});

/* mavzu (doyse) sahifasi tepasida — shu mavzuning hamma materiallari */
const _lp3 = lessonPage;
lessonPage = k => tLinks3(k, 'Mashq') + _lp3(k);
