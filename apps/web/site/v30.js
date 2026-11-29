/* Doyse v30 (10.10.2026, docs/QARORLAR-FAN-ALMASHTIRISH.md, namuna dizayn/fanlar/almashtirish.html) — talaba ilovasining oxirgi qatlami:
   • Bosh tepasida fan chipi «⚖ Jinoyat huquqi ▾» → pastdan fanlar ro'yxati, 1 bosishda o'tadi (#1); o'tishda fan rangidagi parda (#4)
   • Yozilmagan fan → A+ uslubidagi 2 sahifali tanishtiruv (#3, #14): emblema + raqamlar → bitta haqiqiy savol → «Fanga qo'shilish»
   • «Tez kunda» fan → «🔔 Ochilganda xabar ber» (#15); Talaba ko'zida hamma fan, sinovdagilari ham (#16)
   • Markazda Doyse imzo tugmasi (logo — sariq papka): yangiliklar karuseli, lenta + HAMKOR kartalari, TOP-10, do'st, Premium, kanal
   • Profil → «Fanlarim» kartochkalari; «Mehmon» talabaga guruh tanlash kartasi; Telegram tepa/pastki paneli fan rangida
   talaba.html dagi umumiy yordamchilar: $, esc, api, ME, KO, TGW, sv, ld, go, show, vib, closeSheet, premSheet, refOpen, normName. */
(() => {
  const st = document.createElement('style');
  st.textContent =
    ':root{--v3a:#F5B83D;--v3d:#C98300;--v3t:#2a1d00;--v3s:#FFF4DA}' +
    /* fan chipi */
    '#v3Top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 12px}' +
    '#v3Top .fch{display:inline-flex;align-items:center;gap:8px;background:#fff;border:2px solid var(--line);border-radius:99px;padding:6px 12px 6px 6px;font-weight:800;font-size:14.5px;cursor:pointer;box-shadow:0 3px 0 var(--line);max-width:72vw;color:var(--txt)}' +
    '#v3Top .fch:active{transform:translateY(2px);box-shadow:0 1px 0 var(--line)}#v3Top .fi{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--v3a);font-size:15px;flex:none}' +
    '#v3Top .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#v3Top .cv{color:var(--dim);font-size:12px}' +
    '#v3Top .stk{background:#fff;border:2px solid var(--line);border-radius:99px;padding:6px 12px;font-weight:900;font-size:14px;white-space:nowrap}' +
    '#center .hA .pillS,#dhnH .hA .pillS{display:none}' +
    /* Bugungi qadam */
    '.v3Hero .v3Row{display:flex;gap:14px;align-items:center}.v3Hero .ring{flex:none}.v3Lab{font-size:11.5px;letter-spacing:1.6px;font-weight:900;color:var(--gold);text-transform:uppercase}' +
    /* pastdan oyna */
    '#v3Dim{position:fixed;inset:0;background:rgba(24,23,21,.38);opacity:0;pointer-events:none;transition:opacity .2s;z-index:80}#v3Dim.on{opacity:1;pointer-events:auto}' +
    '#v3Sh{position:fixed;left:0;right:0;bottom:0;margin:0 auto;max-width:560px;background:#fff;border-radius:26px 26px 0 0;padding:10px 16px calc(24px + env(safe-area-inset-bottom));transform:translateY(105%);transition:transform .28s cubic-bezier(.2,.9,.3,1);z-index:81;max-height:84vh;overflow:auto;color:var(--txt)}' +
    '#v3Sh.on{transform:none}#v3Sh .gr{width:40px;height:5px;border-radius:5px;background:#DDDBD8;margin:0 auto 10px}' +
    '#v3Sh h5{font:800 12.5px Inter,system-ui;letter-spacing:1.5px;color:var(--dim);margin:16px 4px 8px;text-transform:uppercase}' +
    '.v3It{display:flex;align-items:center;gap:12px;padding:11px 10px;border-radius:16px;cursor:pointer}.v3It:active{background:#F4F5FA}.v3It.cur{background:var(--v3s)}' +
    '.v3It .ic{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;font-size:22px;flex:none;color:#fff}.v3It .tx{flex:1;min-width:0}.v3It .tx b{display:block;font-size:15.5px}.v3It .tx small{color:var(--dim);font-size:12.5px}' +
    '.v3It .rt{font-weight:800;font-size:13px;white-space:nowrap}.v3It.soon .ic{background:#ECEDF3!important;filter:grayscale(1)}.v3It.soon b{color:#999489}' +
    '.v3Pb{border:2px solid var(--line);background:#fff;border-radius:99px;padding:6px 11px;font-weight:800;font-size:12.5px;color:var(--txt);cursor:pointer;white-space:nowrap;font-family:inherit}.v3Pb.on{background:#EAF7EE;border-color:#BFE6CC;color:#127A3A}' +
    '.v3Cta{display:block;width:100%;border:0;border-radius:16px;padding:15px;margin-top:16px;font-weight:900;font-size:16px;letter-spacing:.4px;color:#fff;cursor:pointer;font-family:inherit}' +
    /* parda */
    '#v3Cur{position:fixed;inset:0;z-index:120;display:grid;place-items:center;color:#fff;clip-path:circle(0% at 30% 8%);transition:clip-path .38s cubic-bezier(.6,0,.2,1);pointer-events:none}' +
    '#v3Cur.on{clip-path:circle(150% at 30% 8%);pointer-events:auto}#v3Cur div{text-align:center}#v3Cur i{font-style:normal;font-size:56px;display:block}#v3Cur b{font-weight:900;font-size:22px;display:block;margin-top:8px}' +
    '#v3Toast{position:fixed;left:16px;right:16px;bottom:96px;max-width:520px;margin:0 auto;background:#22211E;color:#fff;border-radius:16px;padding:13px 16px;font-weight:700;font-size:14px;z-index:130;transform:translateY(20px);opacity:0;transition:.25s;pointer-events:none}#v3Toast.on{transform:none;opacity:1}' +
    /* tanishtiruv */
    '#v3On{position:fixed;inset:0;z-index:110;color:#F2F2F0;overflow:hidden;display:flex;flex-direction:column;padding:calc(18px + env(safe-area-inset-top)) 24px calc(22px + env(safe-area-inset-bottom));transform:translateY(100%);transition:transform .35s cubic-bezier(.2,.9,.3,1);background:#141311}' +
    '#v3On.on{transform:none}#v3On .mesh{position:absolute;inset:-30%;background:radial-gradient(40% 35% at 30% 30%,var(--o1),transparent 70%),radial-gradient(45% 40% at 75% 65%,var(--o2),transparent 70%),#141311;animation:v3mesh 14s ease-in-out infinite alternate;z-index:-1}' +
    '@keyframes v3mesh{to{transform:rotate(25deg) scale(1.15)}}#v3On>*{position:relative}#v3On .hd{display:flex;justify-content:space-between;align-items:center}' +
    '#v3On .x{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.12);border:0;color:#fff;font-size:18px;cursor:pointer}#v3On .pl{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.1);border-radius:99px;padding:5px 12px;font-size:12px;color:#DFDDDA}' +
    '#v3On .em{flex:1;display:grid;place-items:center;position:relative;min-height:180px}#v3On .glow{position:absolute;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,var(--o1),transparent 65%);opacity:.75;animation:v3pulse 3.2s ease-in-out infinite}' +
    '@keyframes v3pulse{50%{transform:scale(1.12);opacity:.5}}#v3On .rg{position:absolute;width:180px;height:180px;border-radius:50%;border:1.5px solid rgba(255,255,255,.22)}#v3On .rg.b{width:240px;height:240px;border-style:dashed;border-color:rgba(255,255,255,.1);animation:v3spin 40s linear infinite}' +
    '@keyframes v3spin{to{transform:rotate(360deg)}}#v3On .big{font-size:92px;position:relative;animation:v3drop .6s cubic-bezier(.2,1.6,.4,1) both;filter:drop-shadow(0 12px 24px rgba(0,0,0,.35))}@keyframes v3drop{from{transform:scale(1.6);opacity:0}}' +
    '#v3On .kick{font-size:11px;font-weight:800;letter-spacing:.16em;color:var(--o3);text-transform:uppercase}#v3On h1{font-weight:900;font-size:31px;line-height:1.06;margin:8px 0 0;color:#fff}' +
    '#v3On h1 em{font-style:normal;background:linear-gradient(90deg,var(--o3),#fff,var(--o3));-webkit-background-clip:text;background-clip:text;color:transparent;background-size:200%;animation:v3foil 4s linear infinite}@keyframes v3foil{to{background-position:200%}}' +
    '#v3On .lead{margin:10px 0 0;font-size:15px;line-height:1.5;color:#D5D3CF}#v3On .stats{display:flex;gap:8px;margin:16px 0 18px}#v3On .stats div{flex:1;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.13);border-radius:16px;padding:10px 6px;text-align:center}' +
    '#v3On .stats b{display:block;font-weight:900;font-size:21px;color:#fff}#v3On .stats small{font-size:11.5px;color:#C1BEB8}' +
    '#v3On .octa{display:block;width:100%;border:0;border-radius:18px;padding:17px;font-weight:900;font-size:17px;background:linear-gradient(180deg,var(--o3),var(--o4));color:#12110f;box-shadow:0 6px 0 rgba(0,0,0,.35);cursor:pointer;font-family:inherit}' +
    "#v3On .q{font:600 19px/1.38 'Source Serif 4',Georgia,serif;color:#fff;margin:12px 0 6px}#v3On .src{font-size:12px;color:#B2AFA7;margin-bottom:14px}" +
    '#v3On .op{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;background:rgba(255,255,255,.07);border:1.5px solid rgba(255,255,255,.14);color:#F2F2F0;border-radius:16px;padding:12px 14px;margin:0 0 9px;font:500 14.5px/1.4 Inter,system-ui;cursor:pointer}' +
    '#v3On .op .c{width:26px;height:26px;border-radius:8px;background:rgba(255,255,255,.12);display:grid;place-items:center;font-weight:800;font-size:13px;flex:none}' +
    '#v3On .op.ok{background:rgba(34,197,94,.22);border-color:#22C55E}#v3On .op.ok .c{background:#22C55E;color:#04210f}#v3On .op.no{background:rgba(229,72,77,.2);border-color:#E5484D}#v3On .op.no .c{background:#E5484D}' +
    '#v3On .rise{animation:v3rise .35s ease both}@keyframes v3rise{from{transform:translateY(16px);opacity:0}}#v3On .p2{flex:1;display:flex;flex-direction:column;overflow:auto;padding-bottom:6px}' +
    '#v3On .dots{display:flex;justify-content:center;gap:6px;margin-top:12px}#v3On .dots i{height:6px;width:6px;border-radius:6px;background:rgba(255,255,255,.25)}#v3On .dots i.on{width:20px;background:var(--o3)}' +
    '#v3On .gps{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}#v3On .gps span{border:1.5px solid rgba(255,255,255,.3);border-radius:99px;padding:8px 14px;font-weight:800;cursor:pointer}' +
    /* kartochkalar qatori */
    '.v3Rail{display:flex;gap:12px;overflow-x:auto;margin:0 -16px;padding:2px 16px 10px;scroll-snap-type:x mandatory;scroll-padding:0 16px;scrollbar-width:none}.v3Rail::-webkit-scrollbar{display:none}' +
    '.v3Fc{flex:none;width:128px;height:142px;border-radius:22px;padding:14px;color:#fff;scroll-snap-align:start;position:relative;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.16);display:flex;flex-direction:column;justify-content:space-between}' +
    '.v3Fc:active{transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.16)}.v3Fc .i{font-size:34px;line-height:1}.v3Fc .n{font-weight:900;font-size:15px;line-height:1.15}' +
    '.v3Fc.soon{background:#E9EAF2!important;color:#999489;box-shadow:0 5px 0 #DCDAD7}.v3Fc.soon .i{filter:grayscale(1);opacity:.55}.v3Fc.cur{outline:3px solid #22211E;outline-offset:2px}' +
    '.v3Fc .tg{position:absolute;right:10px;top:10px;font-size:11px;font-weight:800;background:rgba(255,255,255,.25);border-radius:99px;padding:3px 8px}.v3Fc.soon .tg{background:#fff;color:#999489}' +
    '.v3H{font-weight:800;font-size:12px;letter-spacing:1.5px;color:var(--dim);margin:20px 4px 8px;text-transform:uppercase;display:flex;justify-content:space-between}' +
    /* Profil ism kartasi */
    '.v3Id{background:linear-gradient(135deg,var(--v3a),var(--v3d));color:var(--v3t);border-radius:24px;padding:18px;box-shadow:0 5px 0 rgba(0,0,0,.15);margin-bottom:6px}' +
    '.v3Id .nm{font-weight:900;font-size:22px}.v3Id .sb{font-size:13.5px;font-weight:700;opacity:.88;margin-top:2px}.v3Id .kp{display:flex;gap:8px;margin-top:14px}' +
    '.v3Id .kp div{flex:1;background:rgba(255,255,255,.3);border-radius:14px;padding:8px 4px;text-align:center}.v3Id .kp b{display:block;font-weight:900;font-size:15px}.v3Id .kp small{font-size:11px;font-weight:700}' +
    '.v3Bar{height:6px;border-radius:6px;background:rgba(255,255,255,.35);margin-top:12px;overflow:hidden}.v3Bar i{display:block;height:100%;background:rgba(0,0,0,.35)}.v3Nx{font-size:11.5px;font-weight:700;opacity:.8;margin-top:5px}' +
    /* markaziy Doyse tugmasi */
    '#navIn .nbt.v3Dz{position:relative;overflow:visible}#navIn .v3Em{display:block;margin:-30px auto 2px;width:58px;height:58px;border-radius:50%;padding:3px;background:conic-gradient(var(--v3a),var(--v3d),var(--v3a));box-shadow:0 10px 22px -6px rgba(24,23,21,.55);position:relative}' +
    '#navIn .v3Em>span{width:100%;height:100%;border-radius:50%;background:#0B0B0A;display:grid;place-items:center}#navIn .v3Bd{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;border-radius:10px;background:#E5484D;color:#fff;font-weight:800;font-size:11px;display:grid;place-items:center;padding:0 5px;border:2px solid #fff}' +
    '#navIn .v3Em svg{width:34px!important;height:30px!important;stroke:none!important}#navIn .v3Em svg path{fill:#E8B84A!important;stroke:none!important}#navIn .v3Em svg rect{fill:#0B0B0A!important;stroke:none!important}' +
    /* eski tepa panel (logo + chiplar) — fan chipi va sahifa sarlavhalari uni almashtirdi */
    '#top{display:none!important}' +
    /* Doyse tabi */
    '#doy .v3Lg{display:flex;align-items:center;justify-content:space-between;margin:8px 2px 14px}#doy .v3Lg b{font-weight:900;font-size:25px;letter-spacing:5px}#doy .v3Lg small{color:var(--dim);font-weight:700;font-size:12.5px}' +
    '.v3Car{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px;margin:0 -16px;padding:0 16px 4px;scroll-padding:0 16px;scrollbar-width:none}.v3Car::-webkit-scrollbar{display:none}' +
    '.v3Ns{flex:none;width:100%;min-height:190px;border-radius:24px;padding:18px;color:#fff;scroll-snap-align:start;position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;box-shadow:0 6px 0 rgba(0,0,0,.18)}' +
    '.v3Ns .bg{position:absolute;right:-10px;top:-14px;font-size:120px;opacity:.22;transform:rotate(-10deg)}.v3Ns .tg{position:absolute;left:16px;top:16px;background:rgba(255,255,255,.22);font-weight:800;font-size:11px;letter-spacing:1px;padding:4px 10px;border-radius:99px;text-transform:uppercase}' +
    '.v3Ns h3{font-weight:900;font-size:21px;line-height:1.15;margin:30px 0 4px;position:relative}.v3Ns p{margin:0 0 10px;font-size:13px;opacity:.92;position:relative}' +
    '.v3Ns button{align-self:flex-start;border:0;border-radius:12px;padding:9px 14px;font-weight:800;font-size:13.5px;background:#fff;color:#22211E;position:relative;cursor:pointer;font-family:inherit}' +
    '.v3Cd{display:flex;justify-content:center;gap:5px;margin:10px 0 4px}.v3Cd i{width:6px;height:6px;border-radius:6px;background:#D2D0CC;transition:.3s}.v3Cd i.on{width:18px;background:var(--v3d)}' +
    '.v3Nw{display:flex;gap:12px;background:#fff;border:2px solid var(--line);border-radius:20px;padding:13px;margin-top:10px;box-shadow:0 4px 0 var(--line);cursor:pointer;position:relative}' +
    '.v3Nw .ni{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:22px;flex:none;background:var(--v3s)}.v3Nw b{display:block;font-size:14.5px;line-height:1.3}.v3Nw small{color:var(--dim);font-size:12.5px;line-height:1.4;display:block;margin-top:2px}' +
    '.v3Nw .nt{font-size:11px;color:#ADA8A0;font-weight:700;margin-top:4px;display:block}.v3Nw.new::after{content:"";position:absolute;right:12px;top:12px;width:8px;height:8px;border-radius:50%;background:#E5484D}' +
    '.v3Ad{display:flex;gap:12px;align-items:center;border-radius:20px;padding:14px;margin-top:10px;color:#fff;cursor:pointer;position:relative;box-shadow:0 5px 0 rgba(0,0,0,.18)}' +
    '.v3Ad .hk{position:absolute;right:12px;top:10px;font-weight:800;font-size:10px;letter-spacing:1px;background:rgba(255,255,255,.2);padding:3px 8px;border-radius:99px}.v3Ad .ai{width:50px;height:50px;border-radius:15px;background:rgba(255,255,255,.12);display:grid;place-items:center;flex:none;font-size:24px}' +
    '.v3Ad b{font-weight:900;font-size:16px;display:block}.v3Ad small{font-size:12.5px;opacity:.88}' +
    '.v3Top .r{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #F0F1F6;font-size:14px;font-weight:600}.v3Top .r:last-child{border:0}.v3Top .p{width:26px;text-align:center;font-weight:900}.v3Top .x{margin-left:auto;font-weight:900;font-size:13px;color:var(--v3d)}' +
    '.v3Top .r.me{background:var(--v3s);margin:0 -12px;padding:9px 12px;border-radius:10px}' +
    '.v3Prem{margin-top:12px;border-radius:22px;padding:16px;background:linear-gradient(135deg,#22211E,#3D3B35);color:#fff}.v3Prem b{font-weight:900;font-size:17px}.v3Prem p{margin:4px 0 0;font-size:13px;color:#CFCCC7}' +
    '.v3Soc{display:block;background:#fff;border:2px solid var(--line);border-radius:18px;padding:14px;text-align:center;font-weight:800;font-size:14px;box-shadow:0 4px 0 var(--line);cursor:pointer;margin-top:12px;color:var(--txt);text-decoration:none}';
  document.head.appendChild(st);
})();

const v3$ = id => document.getElementById(id); // talaba.html dagi $ bu fayldan keyin e'lon qilinadi
/* ---------- fanlar reestri ---------- */
// Arena guruhi → fan; JH guruhlari (101–105, MEHMON) — 'jh'. Ranglar src/fan.mjs FAN_DEF bilan bir xil (kesh yo'q paytda)
const V3G = { DHN: 'dhn', XOH: 'xoh', KH: 'kh', FH: 'fh', MOL: 'mol', MUL: 'mul', MH: 'mh' };
const V3D = {
  jh: { n: 'Jinoyat huquqi', ic: '⚖', c: ['#F5B83D', '#C98300'], t: '#2a1d00', s: '#FFF4DA' },
  dhn: {
    n: 'Davlat va huquq nazariyasi',
    sh: 'DHN',
    ic: '🏛',
    c: ['#1DB884', '#0F7654'],
    o: ['rgba(20,184,166,.55)', 'rgba(104,99,90,.55)', '#5EEAD4', '#1DB884'],
  },
  xoh: { n: 'Xalqaro ommaviy huquq', sh: 'XOH', ic: '🌐', c: ['#F5C451', '#726D63'] },
  kh: { n: 'Konstitutsiyaviy huquq', sh: 'Konstitutsiyaviy', ic: '🇺🇿', c: ['#F28B9C', '#BE185D'] },
  fh: { n: 'Fuqarolik huquqi', sh: 'Fuqarolik', ic: '📜', c: ['#D9D4CB', '#605C53'] },
  mol: { n: 'Moliya huquqi', sh: 'Moliya', ic: '💰', c: ['#10B981', '#047857'] },
  mul: { n: 'Mulk huquqi', sh: 'Mulk', ic: '🏠', c: ['#84CC16', '#3F6212'] },
  mh: { n: 'Mehnat huquqi', sh: 'Mehnat', ic: '👷', c: ['#F97316', '#C2410C'] },
};
const V3 = { L: null, ld: 0 };
const v3Fan = g => V3G[String(g || '')] || 'jh';
const v3Cur = () => (ME && ME.fan) || v3Fan(ME && ME.gr); // v31: ME.fan (server)
const v3Def = id =>
  Object.assign(
    {},
    V3D[id] || { n: id, ic: '📘', c: ['#787268', '#43403a'] },
    ((V3.L && V3.L.fans) || []).find(f => f.id === id) || {},
  );
const v3Bg = f => 'linear-gradient(140deg,' + f.c[0] + ',' + f.c[1] + ')';
const v3Gl = g => (!g || V3G[g] || g === 'MEHMON' ? '' : g + '-guruh'); // v31: faqat seminar guruhi ko'rinadi (umumiy kodlar — yo'q)
function v3FanLine() {
  const f = v3Def(v3Cur()),
    g = v3Gl((ME && ME.sgr) || '');
  return f.ic + ' ' + esc(f.n) + (g ? ' · ' + esc(g) : '');
}
function v3Toast(m) {
  let t = v3$('v3Toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'v3Toast';
    document.body.appendChild(t);
  }
  t.textContent = m;
  t.classList.add('on');
  clearTimeout(v3Toast.t);
  v3Toast.t = setTimeout(() => t.classList.remove('on'), 2400);
}
// v32: v3Theme va v3TopPaint — xt.js da (bu yerdagilari bosilib ketardi, olib tashlandi)
async function v3Load(force) {
  if (V3.ld || (V3.L && !force)) return V3.L;
  V3.ld = 1;
  try {
    const c = ld('v3fans', null);
    if (c && !V3.L) V3.L = c;
    const r = KO
      ? await api({ a: 'fan.reg' }, 10000, 0, true)
      : TGW && TGW.initData
        ? await api({ a: 'fan.list', init: TGW.initData }, 10000, 0, true)
        : null;
    if (r && r.ok) {
      if (KO) {
        r.my = [
          {
            fan: v3Cur(),
            gr: KO.gr,
            sgr: V3G[KO.gr] || KO.gr === 'MEHMON' ? '' : KO.gr,
            label: v3Gl(KO.gr),
            streak: 0,
          },
        ];
      }
      V3.L = r;
      sv('v3fans', r);
    }
  } catch (e) {}
  V3.ld = 0;
  return V3.L;
}

// Faol shaxsiy chegirma (modes.js MH.offer: lim −20%, ref30 do'st −30%, pay10 −10%, sinov/kampaniya) — Boshda jonli sanoq (poll «O'sish»)
// v32 (audit B3): Boshdagi YAGONA Premium kartasi — chegirma sanog'i, bo'lmasa Premium holati/taklifi (modes.js premHome)
function v3OfferPaint(after) {
  let c = v3$('v3Off');
  const o = typeof MH !== 'undefined' && MH && MH.offer,
    on = o && o.until > Date.now() && !(typeof PREM !== 'undefined' && PREM.on) && !KO;
  if (!on) {
    clearInterval(v3OfferPaint.t);
    let ph = '';
    try {
      ph = premHome();
    } catch (e) {}
    if (!ph) {
      if (c) c.remove();
      return;
    }
    if (!c) {
      c = document.createElement('div');
      c.id = 'v3Off';
      after.after(c);
    }
    c.innerHTML = '<div style="margin:0 0 12px">' + ph + '</div>';
    return;
  }
  if (!c) {
    c = document.createElement('div');
    c.id = 'v3Off';
    after.after(c);
  }
  const full = o.full || 19000,
    pct = Math.max(1, Math.round((1 - o.price / full) * 100)),
    T = { ref30: 'Do‘st taklifi: −30%', pay10: 'Faqat siz uchun: −10%', lim: '−20% faqat bugun' };
  c.innerHTML =
    '<div class="v3Ad" style="background:linear-gradient(135deg,#E5484D,#B91C1C);margin:0 0 12px" onclick="premSheet()"><span class="ai">⏳</span><span style="flex:1;min-width:0"><b>' +
    (T[o.k] || '−' + pct + '% chegirma') +
    '</b><small>Premium <s>' +
    full.toLocaleString('ru').replace(/,/g, ' ') +
    '</s> → ' +
    String(o.price).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') +
    ' so‘m</small></span><span id="v3OffT" style="font:800 15px monospace;background:rgba(0,0,0,.22);padding:6px 9px;border-radius:10px"></span></div>';
  const tick = () => {
    const e = v3$('v3OffT');
    if (!e) return clearInterval(v3OfferPaint.t);
    const l = Math.max(0, o.until - Date.now());
    if (!l) {
      clearInterval(v3OfferPaint.t);
      return v3OfferPaint(after);
    }
    const z = x => String(x).padStart(2, '0');
    e.textContent =
      z(Math.floor(l / 36e5)) + ':' + z(Math.floor((l % 36e5) / 6e4)) + ':' + z(Math.floor((l % 6e4) / 1e3));
  };
  clearInterval(v3OfferPaint.t);
  tick();
  v3OfferPaint.t = setInterval(tick, 1000);
}
function v3Sheet(h) {
  let d = v3$('v3Dim'),
    s = v3$('v3Sh');
  if (!d) {
    d = document.createElement('div');
    d.id = 'v3Dim';
    d.onclick = v3Close;
    document.body.appendChild(d);
    s = document.createElement('div');
    s.id = 'v3Sh';
    s.className = 'lg-s';
    document.body.appendChild(s);
    try {
      window.LG && LG.scan(document.body);
    } catch (e) {}
  }
  s.innerHTML = '<div class="gr"></div>' + h;
  clearTimeout(s._t);
  s._t = setTimeout(() => {
    d.classList.add('on');
    s.classList.add('on');
  }, 16);
}
function v3Close() {
  const d = v3$('v3Dim'),
    s = v3$('v3Sh');
  if (s) clearTimeout(s._t);
  if (d) d.classList.remove('on');
  if (s) s.classList.remove('on');
}
async function v3Fans() {
  vib(10);
  v3Sheet('<div class="dim" style="text-align:center;padding:20px">Yuklanmoqda…</div>');
  await v3Load(1);
  const L = V3.L;
  if (!L || !L.fans)
    return v3Sheet(
      '<div class="dim" style="text-align:center;padding:20px">Internet aloqasi yo‘q — keyinroq urining.</div>',
    );
  const cur = v3Cur(),
    mine = new Set((L.my || []).map(x => x.fan)),
    open = f => f.st === 'open' || (KO && f.st !== 'soon'),
    oth = L.fans.filter(f => !mine.has(f.id));
  let h =
    '<h5>Mening fanlarim</h5>' +
    (L.my || [])
      .map(x => {
        const f = v3Def(x.fan);
        return (
          '<div class="v3It' +
          (x.fan === cur ? ' cur' : '') +
          '" onclick="v3Switch(\'' +
          x.fan +
          '\')"><span class="ic" style="background:' +
          v3Bg(f) +
          '">' +
          f.ic +
          '</span><span class="tx"><b>' +
          esc(f.n) +
          '</b><small>' +
          esc(v3Gl(x.gr)) +
          ' · 🔥 ' +
          (x.streak || 0) +
          ' kun</small></span><span class="rt">' +
          (x.fan === cur ? '✓' : '›') +
          '</span></div>'
        );
      })
      .join('');
  const op = oth.filter(open),
    so = oth.filter(f => !open(f));
  if (op.length)
    h +=
      '<h5>Qo‘shilish mumkin</h5>' +
      op
        .map(f => {
          const d = v3Def(f.id);
          return (
            '<div class="v3It" onclick="v3Tap(\'' +
            f.id +
            '\')"><span class="ic" style="background:' +
            v3Bg(d) +
            '">' +
            d.ic +
            '</span><span class="tx"><b>' +
            esc(d.n) +
            '</b><small>' +
            (f.st === 'test'
              ? 'sinovda · faqat admin ko‘radi'
              : (f.q ? f.q + ' savol · ' : '') + (f.m ? f.m + ' mavzu' : '')) +
            '</small></span><span class="rt" style="color:' +
            d.c[1] +
            '">Tanishish ›</span></div>'
          );
        })
        .join('');
  if (so.length)
    h +=
      '<h5>Tez orada</h5>' +
      so
        .map(f => {
          const d = v3Def(f.id),
            on = ld('bell_' + f.id, 0);
          return (
            '<div class="v3It soon"><span class="ic">' +
            d.ic +
            '</span><span class="tx"><b>' +
            esc(d.n) +
            '</b><small>Tez orada · materiallar tayyorlanmoqda</small></span><button class="v3Pb' +
            (on ? ' on' : '') +
            '" onclick="event.stopPropagation();v3Bell(\'' +
            f.id +
            '\',this)">' +
            (on ? '✓ Xabar beramiz' : '🔔 Xabar ber') +
            '</button></div>'
          );
        })
        .join('');
  v3Sheet(h);
}
async function v3Bell(fid, el) {
  vib(10);
  sv('bell_' + fid, 1);
  if (el) {
    el.classList.add('on');
    el.textContent = '✓ Xabar beramiz';
  }
  v3Toast('🔔 «' + v3Def(fid).n + '» ochilganda botdan xabar keladi');
  try {
    if (TGW && TGW.initData) await api({ a: 'fan.bell', init: TGW.initData, fan: fid }, 8000, 0, true);
  } catch (e) {}
  try {
    renderStat();
  } catch (e) {}
}
function v3Tap(fid) {
  const L = V3.L || {},
    f = (L.fans || []).find(x => x.id === fid) || {};
  if ((L.my || []).some(x => x.fan === fid)) return v3Switch(fid);
  if (!(f.st === 'open' || (KO && f.st !== 'soon'))) {
    const d = v3Def(fid),
      on = ld('bell_' + fid, 0);
    return v3Sheet(
      '<div style="text-align:center;padding:8px 6px 0"><div style="font-size:54px">' +
        d.ic +
        '</div><div style="font-weight:900;font-size:21px;margin:8px 0 4px">' +
        esc(d.n) +
        '</div><div class="dim" style="font-size:14px;line-height:1.5">Materiallar tayyorlanmoqda. Fan ochilgan kuni sizga birinchilardan bo‘lib xabar beramiz.</div><button class="v3Cta" style="background:' +
        d.c[0] +
        ';box-shadow:0 5px 0 ' +
        d.c[1] +
        '" onclick="v3Bell(\'' +
        fid +
        '\');v3Close()">' +
        (on ? '✓ Xabar beramiz' : '🔔 Ochilganda xabar ber') +
        '</button></div>',
    );
  }
  v3Close();
  if (KO) return v3Switch(fid);
  v3Intro(fid);
}

/* ---------- fan almashtirish ---------- */
// Parda: ochilish taymeri yopilganda bekor qilinadi (requestAnimationFrame fon rejimida kechikib, pardani yopilmagan holda qoldirardi)
function v3CurtainOn(fid, now) {
  const f = v3Def(fid);
  let c = v3$('v3Cur');
  if (!c) {
    c = document.createElement('div');
    c.id = 'v3Cur';
    document.body.appendChild(c);
  }
  clearTimeout(c._t);
  c.style.background = v3Bg(f);
  c.innerHTML = '<div><i>' + f.ic + '</i><b>' + esc(f.n) + '</b></div>';
  if (now) {
    c.style.transition = 'none';
    c.classList.add('on');
    void c.offsetWidth;
    c.style.transition = '';
  } else c._t = setTimeout(() => c.classList.add('on'), 16);
}
function v3CurtainOff() {
  const c = v3$('v3Cur');
  if (c) {
    clearTimeout(c._t);
    c.classList.remove('on');
  }
}
// Yangi fan profiliga o'tish (v31: profil serverdan — meFrom), keyin sahifa qayta yuklanadi (fan kodi/ranglari to'liq yangilanadi)
function v3Go(r, fid) {
  try {
    sv('me', meFrom(r, KO ? null : ME));
    sessionStorage.setItem('dyFan', '1');
    sessionStorage.setItem('v3cur', fid || v3Fan(r.gr));
  } catch (e) {}
  v3CurtainOn(fid || v3Fan(r.gr));
  setTimeout(() => location.reload(), 380);
}
async function v3Switch(fid) {
  v3Close();
  if (fid === v3Cur()) return v3Toast('Siz allaqachon shu fandasiz');
  vib(15);
  if (KO) {
    const tok = (() => {
      try {
        const t = JSON.parse(localStorage.getItem('dyT_tok') || 'null');
        return t && t.exp > Date.now() ? t.t : '';
      } catch (e) {
        return '';
      }
    })();
    let jg = '';
    try {
      if (v3Cur() === 'jh') sessionStorage.setItem('v3koJh', KO.gr);
      jg = sessionStorage.getItem('v3koJh') || '';
    } catch (e) {} // asl JH guruhi (dyko_ kalitlari almashishda tozalanadi)
    const f = v3Def(fid),
      gr = fid === 'jh' ? jg || '103' : f.gr || Object.keys(V3G).find(k => V3G[k] === fid);
    if (!tok) return v3Toast('Panel sessiyasi tugagan — paneldan qayta kiring.');
    v3CurtainOn(fid);
    let r;
    try {
      r = await api({ a: 'ko.start', tok, gr, tier: KO.tier }, 10000, 0, true);
    } catch (e) {}
    if (!r || !r.ok) {
      v3CurtainOff();
      return v3Toast(r ? 'Nimadir ishlamadi — qayta urinib ko‘ring.' : 'Internet sekin — qayta urinib ko‘ring.');
    }
    try {
      sessionStorage.setItem(
        'dyKo',
        JSON.stringify({ stok: r.stok, gr: r.gr, tier: r.tier, exp: r.exp, back: KO.back || 'panel' }),
      );
      Object.keys(localStorage)
        .filter(k => k.startsWith('dyko_'))
        .forEach(k => {
          localStorage.removeItem(k);
        });
      sessionStorage.setItem('v3cur', fid);
    } catch (e) {}
    return setTimeout(() => location.reload(), 380);
  }
  const e = ((V3.L && V3.L.my) || []).find(x => x.fan === fid);
  if (!e) return v3Intro(fid);
  v3CurtainOn(fid);
  let r;
  try {
    r = await api({ a: 'fan.use', init: TGW.initData, fan: fid }, 10000, 0, true);
  } catch (x) {}
  if (!r || !r.ok) {
    v3CurtainOff();
    return v3Toast('Internet aloqasi yo‘q — qayta urining.');
  }
  v3Go(r, fid);
}
// Sahifa qayta yuklanganda parda o'sha rangda turib, bosh sahifa chizilgach ochiladi
(() => {
  let fid = '';
  try {
    fid = sessionStorage.getItem('v3cur') || '';
    sessionStorage.removeItem('v3cur');
  } catch (e) {}
  if (!fid) return;
  const go = () => {
    v3CurtainOn(fid, 1);
    setTimeout(v3CurtainOff, 650);
  };
  if (document.body) go();
  else document.addEventListener('DOMContentLoaded', go);
})();

/* ---------- tanishtiruv (A+ xush.tsx uslubi) ---------- */
async function v3Intro(fid) {
  const d = v3Def(fid),
    L = V3.L || {},
    f = (L.fans || []).find(x => x.id === fid) || {};
  let o = v3$('v3On');
  if (!o) {
    o = document.createElement('div');
    o.id = 'v3On';
    document.body.appendChild(o);
  }
  const col = d.o || [d.c[0] + '8C', d.c[1] + '8C', d.c[0], d.c[1]];
  ['o1', 'o2', 'o3', 'o4'].forEach((v, i) => {
    o.style.setProperty('--' + v, col[i]);
  });
  const nm = esc(d.n).replace(/ (\S+)$/, ' <em>$1</em>'),
    gl = null;
  o.innerHTML =
    '<div class="mesh"></div><div class="hd"><span class="pl">Yangi fan</span><button class="x" onclick="v3IntroX()">✕</button></div>' +
    '<div class="em"><div class="glow"></div><div class="rg b"></div><div class="rg"></div><div class="big">' +
    d.ic +
    '</div></div>' +
    '<div><div class="kick">Doyse · yangi fan</div><h1>' +
    nm +
    '</h1><p class="lead">Kuniga 10 daqiqa — imtihonda ishonch. Har savol tagida qonun moddasi.</p>' +
    '<div class="stats"><div><b>' +
    (f.m || '—') +
    '</b><small>mavzu</small></div><div><b>' +
    (f.q || '—') +
    '</b><small>savol</small></div><div><b>' +
    (f.k || '—') +
    '</b><small>karta</small></div></div>' +
    '<button class="octa" onclick="v3IntroQ(\'' +
    fid +
    '\')">Sinab ko‘rish · 1 savol</button></div><div class="dots"><i class="on"></i><i></i></div>';
  clearTimeout(o._t);
  o._t = setTimeout(() => o.classList.add('on'), 16);
  try {
    TGW && TGW.BackButton && (TGW.BackButton.show(), TGW.BackButton.onClick(v3IntroX));
  } catch (e) {}
}
function v3IntroX() {
  const o = v3$('v3On');
  if (o) {
    clearTimeout(o._t);
    o.classList.remove('on');
  }
  try {
    TGW && TGW.BackButton && (TGW.BackButton.offClick(v3IntroX), TGW.BackButton.hide());
  } catch (e) {}
}
async function v3IntroQ(fid) {
  vib(10);
  const o = v3$('v3On'),
    d = v3Def(fid);
  let q;
  try {
    q = await api({ a: 'fan.intro', fan: fid }, 8000, 0, true);
  } catch (e) {}
  if (!q || !q.ok) return v3IntroJoin(fid);
  let pk = null;
  const draw = () => {
    const ok = pk === q.c;
    o.querySelector('.mesh').style.animationDelay = '-6s';
    o.innerHTML =
      '<div class="mesh" style="animation-delay:-6s"></div><div class="hd"><span class="pl">Namuna savol · ' +
      q.n +
      '-mavzu</span><button class="x" onclick="v3IntroX()">✕</button></div><div class="p2"><div class="kick" style="margin-top:20px">Hoziroq sinab ko‘ring</div><div class="q">' +
      esc(q.q) +
      '</div>' +
      (q.s ? '<div class="src">📚 Manba: ' + esc(q.s) + '</div>' : '<div class="src">' + esc(q.tn) + '</div>') +
      q.o
        .map(
          (x, i) =>
            '<button class="op ' +
            (pk === null ? '' : i === q.c ? 'ok' : i === pk ? 'no' : '') +
            '" ' +
            (pk === null ? 'onclick="v3IntroPick(' + i + ')"' : '') +
            '><span class="c">' +
            'ABCD'[i] +
            '</span>' +
            esc(x) +
            '</button>',
        )
        .join('') +
      (pk === null
        ? ''
        : '<div class="rise"><div style="font-weight:800;font-size:16px;color:#fff;margin-top:6px">' +
          (ok ? 'To‘g‘ri! Yaxshi boshlanish 🎯' : 'Bu savolda ko‘pchilik adashadi.') +
          '</div><p style="margin:4px 0 14px;font-size:13px;line-height:1.5;color:#D5D3CF">' +
          esc(q.e) +
          '</p>' +
          v3JoinBtn(fid) +
          '<div style="text-align:center;font-size:12px;color:#B2AFA7;margin-top:10px">Bepul · Premium obunangiz bu fanda ham amal qiladi</div></div>') +
      '</div><div class="dots"><i></i><i class="on"></i></div>';
  };
  window.v3IntroPick = i => {
    pk = i;
    xHap(i === q.c ? 'success' : 'error');
    draw();
  };
  draw();
}
function v3JoinBtn(fid) {
  return '<button class="octa" onclick="v3Join(\'' + fid + '\',this)">Fanga qo‘shilish</button>';
} // v31: fan guruhsiz (seminar guruhi — ustoz havolasi)
function v3IntroJoin(fid) {
  const o = v3$('v3On');
  const p = o && o.querySelector('.octa');
  if (p) p.outerHTML = v3JoinBtn(fid);
}
async function v3Join(fid, el) {
  if (!TGW || !TGW.initData) return v3Toast('Telegram orqali oching.');
  if (el) {
    el.style.opacity = 0.6;
    el.style.pointerEvents = 'none';
  }
  let r;
  try {
    r = await api({ a: 'fan.join', init: TGW.initData, fan: fid }, 12000, 0, true);
  } catch (e) {}
  if (r && r.ok) {
    v3IntroX();
    try {
      confetti(30);
    } catch (e) {}
    return v3Go(r, fid);
  }
  if (el) {
    el.style.opacity = 1;
    el.style.pointerEvents = '';
  }
  v3Toast(
    { have: 'Siz bu fanga allaqachon yozilgansiz.', soon: 'Bu fan hali ochilmagan.' }[r && r.err] ||
      'Qo‘shilib bo‘lmadi — qayta urining.',
  );
}

/* ---------- Profil → Fanlarim kartochkalari ---------- */
function v3FanCards() {
  const L = V3.L;
  if (!L || !L.fans) {
    if (!V3.ld)
      v3Load().then(() => {
        const b = v3$('v3Fans');
        if (b) b.innerHTML = v3FanCards();
      });
    return '';
  }
  const cur = v3Cur(),
    my = (L.my || []).map(x => x.fan),
    open = f => f.st === 'open' || (KO && f.st !== 'soon');
  const rest = L.fans.filter(f => !my.includes(f.id)).sort((a, b) => open(b) - open(a));
  const card = (id, tag, soon) => {
    const f = v3Def(id);
    return (
      '<div class="v3Fc' +
      (soon ? ' soon' : '') +
      (id === cur ? ' cur' : '') +
      '" style="background:' +
      v3Bg(f) +
      '" onclick="v3Tap(\'' +
      id +
      '\')"><span class="tg">' +
      tag +
      '</span><span class="i">' +
      f.ic +
      '</span><span class="n">' +
      esc(f.n) +
      '</span></div>'
    );
  };
  return (
    '<div class="v3H">Fanlarim<span style="letter-spacing:0;text-transform:none">' +
    my.length +
    ' ta</span></div><div class="v3Rail">' +
    my
      .map(id =>
        card(id, id === cur ? '✓ joriy' : esc(v3Gl(((L.my || []).find(x => x.fan === id) || {}).sgr || '')) || '✓', 0),
      )
      .join('') +
    rest.map(f => card(f.id, open(f) ? '＋' : ld('bell_' + f.id, 0) ? '✓' : '🔔', !open(f))).join('') +
    '</div>'
  );
}

/* ---------- Profil → Profil ID + «Mening loyihalarim» (yagona tizim, 04.11 B varianti) ---------- */
// Ma'lumot: hub.me (A+ bazasidagi person_projects). Hub yo'q / xato — kartochka chiqmaydi
function v3HubCard() {
  if (V3.H === undefined) {
    if (!V3.hl) {
      V3.hl = 1;
      api({ a: 'hub.me', init: TGW.initData }, 6000, 0, true)
        .then(r => {
          V3.H = (r && r.hub) || null;
          const b = v3$('v3Hub');
          if (b) b.innerHTML = v3HubCard();
        })
        .catch(() => {
          V3.H = null;
        });
    }
    return '';
  }
  const H = V3.H;
  if (!H) return '';
  const by = {};
  (H.apps || []).forEach(a => {
    by[a.app] = a;
  });
  const fmt = d => {
    try {
      return new Date(d).toLocaleDateString('uz-UZ', { timeZone: 'Asia/Tashkent', day: 'numeric', month: 'long' });
    } catch (e) {
      return '';
    }
  };
  const pill = (t, bg, fg) =>
    '<span style="white-space:nowrap;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:800;background:' +
    bg +
    ';color:' +
    fg +
    '">' +
    t +
    '</span>';
  const row = (k, n, d, ic, c, st, u) =>
    '<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid rgba(255,255,255,.07)' +
    (u ? ';cursor:pointer" onclick="v3Pl(\'' + k + '\')"' : '"') +
    '><span style="width:36px;height:36px;border-radius:10px;display:grid;place-items:center;flex:none;background:linear-gradient(135deg,' +
    c[0] +
    ',' +
    c[1] +
    ')">' +
    ic +
    '</span><span style="flex:1;min-width:0"><b style="display:block;font-size:15px">' +
    n +
    '</b><small class="dim">' +
    d +
    '</small></span>' +
    st +
    '</div>';
  const me = PREM && PREM.on;
  let h = row(
    'doyse',
    'Doyse',
    me ? 'Premium' + (PREM.until ? ' ' + fmt(PREM.until) + 'gacha' : '') : 'Siz shu yerdasiz',
    V3LOGO.replace('width="34" height="30"', 'width="24" height="22"'),
    ['#24221f', '#0b0f14'],
    me ? pill('Premium', '#F6C163', '#3a2a00') : pill('Shu ilova', 'rgba(255,255,255,.1)', 'inherit'),
    0,
  );
  for (const k of ['aplus', 'ilmiy']) {
    const p = V3PL[k],
      m = by[k];
    const note =
      m && m.premium ? 'Premium' + (m.until ? ' ' + fmt(m.until) + 'gacha' : '') : m ? 'Ulangan' : 'Hali kirmagansiz';
    h += row(
      k,
      p.n,
      note,
      p.ic.replace(/font-size:2\dpx/, 'font-size:14px'),
      p.c,
      m && m.premium ? pill('Premium', '#F6C163', '#3a2a00') : pill('Ochish', '#E8B84A', '#0b0f14'),
      1,
    );
  }
  const code = H.profile_no != null ? 'HJ-' + String(H.profile_no).padStart(6, '0') : '';
  return (
    (code
      ? '<div class="card glass" style="display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer" onclick="v3CopyId(this,\'' +
        code +
        '\')"><span class="dim" style="font-size:14px;white-space:nowrap">Profil ID</span><span style="white-space:nowrap"><code style="font:700 14px ui-monospace,Menlo,monospace;letter-spacing:.06em;background:rgba(255,255,255,.08);padding:3px 8px;border-radius:6px">' +
        code +
        '</code> <small class="dim">nusxalash</small></span></div>'
      : '') +
    '<div class="v3H">Mening loyihalarim</div><div class="card glass" style="padding-top:4px;padding-bottom:4px">' +
    h.replace('border-top:1px solid rgba(255,255,255,.07)', '') +
    '</div>'
  );
}
function v3CopyId(el, code) {
  vib(10);
  const s = el.querySelector('small');
  try {
    navigator.clipboard.writeText(code).then(() => {
      if (s) {
        s.textContent = 'nusxalandi ✓';
        setTimeout(() => {
          s.textContent = 'nusxalash';
        }, 1500);
      }
    });
  } catch (e) {}
}

/* ---------- markaziy Doyse tabi ---------- */
const V3PL = {
  aplus: {
    n: 'A+ Huquq',
    d: 'Milliy sertifikatga tayyorlov',
    ic: '<b style="font-weight:900;font-size:24px;color:#F6C163">A+</b>',
    c: ['#373530', '#171614'],
    u: 'https://t.me/aplushuquq_bot?startapp=src_doyse',
  },
  ilmiy: {
    n: 'Ilmiy agent',
    d: 'Maqola, dissertatsiya, patent',
    ic: '<b style="font-weight:900;font-size:21px;color:#F6C163">IA</b>',
    c: ['#23211E', '#55514A'],
    u: 'https://t.me/ilmiyagentbot?startapp=src_doyse',
  },
};
const V3LOGO =
  '<svg viewBox="72 100 368 330" width="34" height="30" aria-label="Doyse"><path fill="#E8B84A" d="M92 160a28 28 0 0 1 28-28h118a28 28 0 0 1 28 24v6h126a28 28 0 0 1 28 28v182a28 28 0 0 1-28 28H120a28 28 0 0 1-28-28z"/><rect x="117" y="225" width="279" height="31" rx="12" fill="#0B0B0A"/></svg>';
let V3N = null;
// Boshqa platforma — botning asosiy Mini App'i to'g'ridan (chat emas), bosh sahifasi (startapp=src_doyse — manba yoziladi)
function v3Pl(k) {
  const p = V3PL[k];
  if (!p) return;
  vib(10);
  try {
    if (TGW && TGW.openTelegramLink) return TGW.openTelegramLink(p.u);
  } catch (e) {}
  location.href = p.u;
}
function v3Act(x) {
  x = String(x || '');
  if (x.startsWith('fan:')) return v3Tap(x.slice(4));
  if (x.startsWith('pl:')) return v3Pl(x.slice(3));
  if (x.startsWith('tab:')) return go(x.slice(4));
  if (x === 'prem') return premSheet();
  if (x === 'ref') return refOpen();
  if (x.startsWith('url:')) {
    const u = x.slice(4);
    try {
      return /^https:\/\/t\.me\//.test(u) ? TGW.openTelegramLink(u) : TGW.openLink(u);
    } catch (e) {
      location.href = u;
    }
  }
}
const v3Seen = () => ld('v3seen', []);
function v3Badge() {
  const b = v3$('v3Bd');
  if (!b) return;
  const s = new Set(v3Seen()),
    n = ((V3N && V3N.list) || []).filter(x => !s.has(x.id)).length;
  b.textContent = n;
  b.style.display = n ? '' : 'none';
}
async function v3News() {
  try {
    const r = await api(
      { a: 'news.list', fan: v3Cur(), prem: typeof PREM !== 'undefined' && PREM.on ? 1 : 0 },
      10000,
      0,
      true,
    );
    if (r && r.ok) {
      V3N = r;
      sv('v3news', r);
      v3Badge();
      if (v3$('doy') && !v3$('doy').classList.contains('hide')) v3Doy();
    }
  } catch (e) {}
}
function v3Doy() {
  const el = v3$('doy');
  if (!el) return;
  if (!V3N) V3N = ld('v3news', null);
  const L = (V3N && V3N.list) || [],
    seen = new Set(v3Seen());
  const now = new Date(Date.now() + 5 * 3600e3),
    OY = [
      'yanvar',
      'fevral',
      'mart',
      'aprel',
      'may',
      'iyun',
      'iyul',
      'avgust',
      'sentabr',
      'oktabr',
      'noyabr',
      'dekabr',
    ];
  const car = L.filter(x => x.car),
    feed = L.filter(x => !x.car);
  let h =
    '<div class="v3Lg"><span style="display:flex;align-items:center;gap:10px">' +
    V3LOGO +
    '<b>Doyse</b></span><small>' +
    now.getUTCDate() +
    '-' +
    OY[now.getUTCMonth()] +
    '</small></div>';
  if (car.length)
    h +=
      '<div class="v3Car" id="v3Car">' +
      car
        .map(
          n =>
            '<div class="v3Ns" style="background:linear-gradient(140deg,' +
            esc((n.c || [])[0] || '#7E796E') +
            ',' +
            esc((n.c || [])[1] || '#D9D4CB') +
            ')"><span class="bg">' +
            esc(n.ic || '') +
            '</span><span class="tg">' +
            esc(n.tag || 'Yangilik') +
            '</span><h3>' +
            esc(n.t) +
            '</h3>' +
            (n.d ? '<p>' + esc(n.d) + '</p>' : '') +
            (n.go ? '<button onclick="v3Act(\'' + esc(n.go) + '\')">' + esc(n.b || 'Ochish') + ' ›</button>' : '') +
            '</div>',
        )
        .join('') +
      '</div>' +
      (car.length > 1
        ? '<div class="v3Cd" id="v3Cd">' +
          car.map((_, i) => '<i' + (i ? '' : ' class="on"') + '></i>').join('') +
          '</div>'
        : '');
  const ads = ['ilmiy', 'aplus'];
  let ai = 0,
    items = [];
  feed.forEach((n, i) => {
    items.push(n);
    if (i % 2 === 1 && ads[ai]) items.push({ ad: ads[ai++] });
  });
  while (ads[ai]) items.push({ ad: ads[ai++] });
  const nn = feed.filter(x => !seen.has(x.id)).length;
  h +=
    '<div class="v3H">Yangiliklar' +
    (nn ? '<span style="letter-spacing:0;text-transform:none;color:#E5484D">' + nn + ' yangi</span>' : '') +
    '</div>' +
    items
      .map(n => {
        if (n.ad) {
          const p = V3PL[n.ad];
          return (
            '<div class="v3Ad" style="background:' +
            v3Bg(p) +
            '" onclick="v3Pl(\'' +
            n.ad +
            '\')"><span class="hk">HAMKOR</span><span class="ai">' +
            p.ic +
            '</span><span><b>' +
            p.n +
            '</b><small>' +
            p.d +
            ' · sinab ko‘ring ›</small></span></div>'
          );
        }
        return (
          '<div class="v3Nw' +
          (seen.has(n.id) ? '' : ' new') +
          '"' +
          (n.go ? ' onclick="v3Act(\'' + esc(n.go) + '\')"' : '') +
          '><span class="ni noic">' +
          esc(n.ic || '📰') +
          '</span><span>' +
          v3Tag(n.tag) +
          '<b>' +
          esc(n.t) +
          '</b>' +
          (n.d ? '<small>' + esc(n.d) + '</small>' : '') +
          '<span class="nt">' +
          v3Ago(n.ts) +
          '</span></span></div>'
        );
      })
      .join('');
  h +=
    '<div class="v3Ad" style="background:linear-gradient(135deg,#F5B83D,#C98300);color:#2a1d00;margin-top:14px" onclick="topOpen()"><span class="ai">📊</span><span><b>Haftalik reyting</b><small style="color:#3a2a00">Umumiy · guruh · liga ›</small></span></div>'; // v32 (B2): TOP-10 — yagona topOpen oynasida
  h +=
    '<div class="v3Ad" style="background:linear-gradient(135deg,#7E796E,#D9D4CB);margin-top:14px" onclick="refOpen()"><span class="ai">🤝</span><span><b>Do‘stni taklif qiling</b><small>Ikkalangizga +3 kun Premium</small></span></div>';
  h +=
    '<a class="v3Soc" href="https://t.me/huquq_juraev" onclick="event.preventDefault();try{TGW.openTelegramLink(this.href)}catch(e){location.href=this.href}">📣 Kanalimiz · @huquq_juraev</a>';
  el.innerHTML = h;
  v3CarAuto();
  // ochildi — hammasi o'qilgan (nuqtalar keyingi ochilishda yo'qoladi)
  setTimeout(() => {
    sv('v3seen', L.map(x => x.id).slice(0, 200));
    v3Badge();
  }, 1500);
}
// v32 (#8): yangilik turi chipi — 🏆 Yutuqlar · 🎮 Yangi o'yin · 👥 Guruhlar · ⏳ Tez kunda (server tag matni)
function v3Tag(t) {
  t = String(t || '');
  if (!t) return '';
  const c = /yutuq|🏆|g.olib/i.test(t)
    ? ['#FFF4DA', '#8A5A00']
    : /o.yin|🎮/i.test(t)
      ? ['#F3F2F1', '#55514A']
      : /guruh|👥|liga/i.test(t)
        ? ['#ECFDF5', '#047857']
        : /tez kun|⏳/i.test(t)
          ? ['#FEF2F2', '#B91C1C']
          : ['#EEF1F4', '#57544c'];
  return (
    '<span class="noic" style="display:inline-block;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:99px;margin-bottom:4px;background:' +
    c[0] +
    ';color:' +
    c[1] +
    '">' +
    esc(t) +
    '</span>'
  );
}
function v3Ago(ts) {
  if (!ts) return '';
  const d = Math.floor((Date.now() - ts) / 864e5);
  return d <= 0 ? 'bugun' : d === 1 ? 'kecha' : d + ' kun oldin';
}
function v3CarAuto() {
  clearInterval(v3CarAuto.t);
  const c = v3$('v3Car');
  if (!c) return;
  c.onscroll = () => {
    const i = Math.round(c.scrollLeft / (c.clientWidth + 12));
    document.querySelectorAll('#v3Cd i').forEach((d, j) => {
      d.classList.toggle('on', j === i);
    });
  };
  v3CarAuto.t = setInterval(() => {
    const c = v3$('v3Car');
    if (!c || v3$('doy').classList.contains('hide')) return;
    const n = c.children.length,
      w = c.clientWidth + 12,
      i = (Math.round(c.scrollLeft / w) + 1) % n;
    c.scrollTo({ left: i * w, behavior: 'smooth' });
  }, 4500);
}

/* ---------- o'rnatish ---------- */
function v3Install() {
  if (v3Install.d) return;
  v3Install.d = 1;
  // pastki menyu: Bosh · Tayyorlov · [Doyse] · Dars · Profil
  const nav = v3$('navIn');
  if (nav && !v3$('v3Dz')) {
    const ms = nav.querySelector('[data-v="mashq"]'),
      cl = nav.querySelector('[data-v="cls"]');
    if (ms)
      ms.childNodes.forEach(n => {
        if (n.nodeType === 3 && /Mashq/.test(n.textContent)) n.textContent = 'Tayyorlov';
      });
    if (cl)
      cl.childNodes.forEach(n => {
        if (n.nodeType === 3 && /Seminar/.test(n.textContent)) n.textContent = 'Dars';
      });
    const d = document.createElement('div');
    d.className = 'nbt v3Dz';
    d.id = 'v3Dz';
    d.dataset.v = 'doy';
    d.onclick = () => {
      vib(12);
      go('doy');
    };
    d.innerHTML =
      '<span class="v3Em"><span>' +
      V3LOGO +
      '</span><span class="v3Bd" id="v3Bd" style="display:none">0</span></span>Doyse';
    if (cl) nav.insertBefore(d, cl);
    else nav.appendChild(d);
  }
  if (!v3$('doy')) {
    const s = document.createElement('div');
    s.id = 'doy';
    s.className = 'hide sec';
    const st = v3$('stat');
    st.parentNode.insertBefore(s, st);
  }
  // fanlar ro'yxati va yangiliklar orqada yuklanadi (sarlavha — xt.js centerPaint → v3TopPaint)
  setTimeout(() => {
    v3Load().then(() => {
      try {
        v3TopPaint();
      } catch (e) {}
    });
    v3News();
  }, 1200);
  setInterval(v3News, 10 * 60e3);
}
// «Fanni tanlang» ekrani yo‘q (poll #13 — botdan oxirgi fanga darhol); almashtirish — xt sarlavhasidagi fan nomi → v3Fans (v32: fan.js olib tashlandi)
try {
  v3Install();
} catch (e) {
  console.error(e);
}

/* ---------- natijani ulashish va Story (A+ dan, src/share.mjs) ---------- */
// Kvadrat kartochka (chatga) va 9:16 (Story): fan rangida, katta natija, ism va fan; Doyse logosi
function v3Img(o, story) {
  const W = 1080,
    H = story ? 1920 : 1080,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d'),
    f = v3Def(o.fan || v3Cur());
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, f.c[0]);
  g.addColorStop(1, f.c[1]);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,255,255,.10)';
  x.beginPath();
  x.arc(W - 160, story ? 300 : 170, story ? 380 : 260, 0, 7);
  x.fill();
  x.beginPath();
  x.arc(120, H - 140, story ? 300 : 200, 0, 7);
  x.fill();
  const y0 = story ? 420 : 0;
  x.textAlign = 'center';
  // logo (papka) + Doyse
  x.save();
  x.translate(W / 2 - 150, story ? 170 : 90);
  x.fillStyle = '#0B0B0A';
  x.beginPath();
  x.roundRect(-10, -10, 96, 80, 20);
  x.fill();
  x.fillStyle = '#E8B84A';
  x.beginPath();
  x.roundRect(8, 6, 60, 50, 8);
  x.fill();
  x.fillStyle = '#0B0B0A';
  x.fillRect(16, 24, 44, 6);
  x.restore();
  x.fillStyle = '#fff';
  x.font = '900 64px system-ui,sans-serif';
  x.textAlign = 'left';
  x.fillText('Doyse', W / 2 - 40, story ? 232 : 152);
  x.textAlign = 'center';
  x.fillStyle = 'rgba(255,255,255,.88)';
  x.font = '800 44px system-ui,sans-serif';
  x.fillText((f.ic + ' ' + f.n + ' · ' + (o.tag || '')).toUpperCase(), W / 2, y0 + 300);
  x.fillStyle = '#fff';
  x.font = '900 ' + (o.big.length > 6 ? 220 : 290) + 'px system-ui,sans-serif';
  x.fillText(o.big, W / 2, y0 + 600);
  x.font = '800 64px system-ui,sans-serif';
  x.fillText(o.sub || '', W / 2, y0 + 720);
  const nm = String((ME && ME.name) || '')
    .trim()
    .split(/\s+/);
  x.font = '700 50px system-ui,sans-serif';
  x.fillStyle = 'rgba(255,255,255,.92)';
  x.fillText(nm[1] || nm[0] || '', W / 2, y0 + 830);
  x.font = '800 46px system-ui,sans-serif';
  x.fillStyle = '#FFE29A';
  x.fillText(o.foot || 'Sen ham sinab ko‘r → @doyse_uz_bot', W / 2, H - (story ? 260 : 90));
  return c.toDataURL('image/jpeg', 0.88);
}
async function v3Up(img) {
  const r = await api(Object.assign({ a: 'shr.put', img }, typeof cId === 'function' ? cId() : {}), 20000, 0, true);
  if (!r || !r.ok) throw new Error((r && r.err) || 'up');
  return r;
}
// o: {fan, tag, big, sub, cap (chat izohi), btn (tugma)}
function v3ShareSheet(o) {
  let sq = '';
  try {
    sq = v3Img(o, 0);
  } catch (e) {}
  V3.sh = o;
  cSheet(
    '<h2 style="margin:0 0 8px">📤 Natijani ulashish</h2>' +
      (sq ? '<img src="' + sq + '" style="width:100%;border-radius:16px;display:block">' : '') +
      '<button class="btn mt" onclick="v3ShareGo()">✈️ Do‘stga yuborish</button>' +
      (TGW && TGW.shareToStory
        ? '<button class="btn ghost mt" onclick="v3StoryGo()">📸 Story’ga joylash</button>'
        : '') +
      '<button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}
async function v3ShareGo() {
  const o = V3.sh;
  if (!o) return;
  vib(10);
  v3Toast('Tayyorlanmoqda…');
  try {
    const u = await v3Up(v3Img(o, 0)),
      p = await api(Object.assign({ a: 'shr.prep', id: u.id, cap: o.cap, btn: o.btn }, cId()), 15000, 0, true);
    if (p && p.pid && TGW && TGW.shareMessage)
      return TGW.shareMessage(p.pid, ok => {
        if (ok) v3Toast('✓ Yuborildi');
      });
    const l = (p && p.link) || 'https://t.me/doyse_uz_bot',
      s =
        'https://t.me/share/url?url=' +
        encodeURIComponent(l) +
        '&text=' +
        encodeURIComponent(o.cap.replace(/<[^>]+>/g, ''));
    try {
      return TGW.openTelegramLink(s);
    } catch (e) {
      location.href = s;
    }
  } catch (e) {
    v3Toast('Ulashib bo‘lmadi — qayta urining.');
  }
}
async function v3StoryGo() {
  const o = V3.sh;
  if (!o || !TGW || !TGW.shareToStory) return;
  vib(10);
  v3Toast('Story tayyorlanmoqda…');
  try {
    const u = await v3Up(v3Img(o, 1));
    TGW.shareToStory(u.url, { text: (o.cap || '').replace(/<[^>]+>/g, '').slice(0, 190) + ' @doyse_uz_bot' });
  } catch (e) {
    v3Toast('Story ochilmadi — qayta urining.');
  }
}
