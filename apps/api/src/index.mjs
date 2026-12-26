/**
 * Doyse server v9 — Cloudflare Worker + D1 + Durable Objects.
 * POST https://doyse.uz/api, tanasi JSON: { a: "amal", ...parametrlar }. Admin amallari `tok` talab qiladi.
 * GET  /api?action=ping — holat. GET /api/ws?room=XXXXX[&role=t][&sid=...] — jonli seminar WebSocket'i.
 *
 * Modullar:
 *   auth.mjs   — parol, token, tiklash (IP bo'yicha blok)
 *   group.mjs  — jamoalar, ochiq missiyalar, liga, arxiv, talaba progressi (PIN), yakka mashq banki
 *   room.mjs   — jonli seminar (xona, holat, javoblar)
 *   hub.mjs    — RoomHub Durable Object (WebSocket markazi)
 *   ops.mjs    — zaxira/snapshot, server holati, statistika
 *   results.mjs — v10: seminar natijasi, arxiv, liga serverda; yopilmay qolgan xonalar
 *   names.mjs  — v10: ismlar (kirill -> lotin, o'xshashlar, birlashtirish)
 *   tg.mjs     — v10: Telegram bot (POST /api/tg), Mini App kirishi, xabarnomalar; outbox.mjs — xabarlar navbati (DO)
 *   game.mjs   — savollar banki va javobni tekshirish
 *   store.mjs  — D1 kalit-qiymat ombori
 */
import { kanalPostlar, kanalRasm } from './kanalpost.mjs';
import { foReady } from './fo.mjs';
import { bazaDars } from './baza.mjs';
import { PURGE_CRON, purgeDhn, dhnPostOnce, warnOnce, deleteOnce, annOnce } from './tgmsg.mjs';
import { Store } from './store.mjs';
import { rateOk, miniUrl, sha, kvUpdate } from './util.mjs';
import { authOf, PUBLIC_AUTH, ADMIN_AUTH } from './auth.mjs';
import { teacherCall } from './scope.mjs';
import { announceV20 } from './announce.mjs';
import { PUBLIC_GROUP, ADMIN_GROUP, groupCfg } from './group.mjs';
import { PUBLIC_ROOM, ADMIN_ROOM, roomExists } from './room.mjs';
import { ADMIN_OPS, count, flush, logErr, daily, pubStats, tagReq, d1Top } from './ops.mjs';
import { PUBLIC_SAYT, oyinList, oyinGet, who } from './sayt.mjs';
import { raqamlar } from './raqamlar.mjs';
import { PUBLIC_SAYT3, ADMIN_SAYT3, jonli, videos, hamjamiyat, ugImg } from './sayt3.mjs';
import { PUBLIC_GOOGLE } from './google.mjs';
import { xatoTg, PUBLIC_XATO } from './xato.mjs'; // 14.11: ushlanmagan xato → egasiga Telegram; 16.12: «Xato topdingizmi?»
import { PUBLIC_MAVZUBOG } from './mavzubog.mjs'; // 16.12 (P6): mavzu → darslik bobi va moddalar
import { PUBLIC_SAYT4, ADMIN_SAYT4, rl } from './sayt4.mjs';
import { PUBLIC_BAYRAM, bayramOqi } from './bayram.mjs';
import { PUBLIC_MUSIQA, musiqaOqi, musUp, musGet } from './musiqa.mjs'; // 15.12: admin yuklagan qo'shiqlar (jonli doska)
import { PUBLIC_OYIN3 } from './oyin3.mjs';
import { PUBLIC_SERT, ADMIN_SERT } from './sert.mjs'; // 24.11 APL-0010: huquq milliy sertifikati — 40 qonun testlari va o'yinlari (D1)
import { PUBLIC_SERTPLUS } from './sertplus.mjs'; // DOY-0041: kun savoli, variant xatolari
import { PUBLIC_KAZUS } from './kazus.mjs';
import { PUBLIC_Y10, kzPost } from './y10.mjs'; // 26.11: vazifalar, Mavsum yo'li, kazus posti
import { PUBLIC_IJ, IJ_YOZISH } from './ijtimoiy.mjs';
import { PUBLIC_Y9, ADMIN_Y9, annWeekly, mediaPurge, chatDigest } from './y9.mjs';
import { PUBLIC_TEAM } from './team.mjs';
import { PUBLIC_BOZOR, ADMIN_BOZOR } from './bozor.mjs';
import { PUBLIC_AUK, ADMIN_AUK, aukSettle } from './auksion.mjs';
import { PUBLIC_MUR } from './murojaat.mjs'; // 12.12: sayt «Murojaat» (AI + odam) // 29.11: coin auksioni (au.*) // 26.11: sovg'a do'koni, coin sovg'asi, chat
import { PUBLIC_Y8, ADMIN_Y8 } from './y8.mjs'; // 25.11: 8 ta yangi imkoniyat
import { PUBLIC_ONBOARD } from './onboard.mjs';
import { PUBLIC_ARIZA } from './ariza.mjs';
import { PUBLIC_SINF, ADMIN_SINF } from './sinf.mjs';
import { PUBLIC_DARS, darsOchiq, darslarOchiq } from './dars.mjs';
import { PUBLIC_KUTUBXONA } from './kutubxona.mjs'; // 16.12: ochiq kutubxona
import { PUBLIC_TALABASAVOL } from './talabasavol.mjs'; // 16.12: talabalar savoli
import { PUBLIC_TOPLAM } from './toplam.mjs';
import { PUBLIC_TAQDIM, tqUp, tqGet } from './taqdim.mjs'; // 15.11: interaktiv taqdimot va yangi javob turlari
import { PUBLIC_YENGIL } from './yengil.mjs'; // 15.11: yengilliklar va video savollar   // 14.11 24-poll: Ustoz studiyasi — dars ssenariylari
import { PUBLIC_NAZORAT } from './nazorat.mjs'; // 16.12: nazorat ishi, varaqa
import { PUBLIC_DOSYE } from './dosye.mjs'; // 14.11: Talaba «Dosye stoli» — ustoz darsi talaba tomonidan
import { PUBLIC_AKKURS } from './akkurs.mjs';
import { PUBLIC_KITOBSOT } from './kitobsot.mjs';
import { PUBLIC_AKPROG, ADMIN_AKPROG } from './akprog.mjs'; // 12.11 (qaror 26): kurs progressi, yakuniy test, sertifikat, so'rovlar
import { PUBLIC_AKEXTRA, akStats, akWaitJob } from './akextra.mjs';
import { PUBLIC_KBWEB } from './kbweb.mjs'; // 13.11: kunlik mukofot — saytga kirgan har kimga   // 13.11 12-poll: kutish ro'yxati, baho, kurs TOP 10
import { PUBLIC_USTPUL } from './ustpul.mjs';
import { PUBLIC_VIDEO, vidServe, kbServe } from './video.mjs';
import { akademiya } from './akademiya.mjs';
import { Q, loadGroups, GROUPS, isMission } from './game.mjs';
import { ADMIN_RESULTS, closeStale, semXpRebuild } from './results.mjs';
import { growHourly, payEslat, ADMIN_GROW } from './grow.mjs';
import { engageHourly } from './engage.mjs';
import { PUBLIC_HUB, contestHourly, chAnnounce, chGoAnnounce, chSertAward } from './center.mjs';
import { kanalBahor } from './kanalbahor.mjs';
import { kanalSeriya } from './kanalseriya.mjs';
import { kanalSotuv } from './kanalsotuv.mjs';
import { kanalBitta } from './kanalbitta.mjs';
import { botInsta, botInsta2 } from './botinsta.mjs';
import { igSahifa } from './igsahifa.mjs';
import { kanalTugma } from './kanaltugma.mjs';
import { kanalChemp } from './kanalchemp.mjs';
import { chempAplus } from './chempaplus.mjs';
import { kanalChempJonli } from './kanalchempjonli.mjs';
import { ADMIN_LEADS } from './leads.mjs';
import { PUBLIC_NAMES, ADMIN_NAMES } from './names.mjs';
import { ADMIN_ROSTER, rosterApply, runV2 } from './roster.mjs';
import { ADMIN_ACTIVITY, inactiveWeekly } from './activity.mjs';
import { ADMIN_FIXV3, fixV3 } from './fixv3.mjs';
import { PUBLIC_LEARN, ADMIN_LEARN, learnHourly } from './learn.mjs';
import { ADMIN_TEACHER, teacherDaily, ustozWeekly } from './teacher.mjs';
import { vazifaEslatma } from './eslatma.mjs';
import { PUBLIC_RETAIN, ADMIN_RETAIN, retainHourly } from './retain.mjs';
import { PLAN105 } from './roster105.mjs';
import { PUBLIC_MODES } from './modes.mjs';
import { PUBLIC_NP } from './nurpay.mjs';
import { PUBLIC_QVZ, ADMIN_QVZ } from './qvz.mjs'; // 13.10: Quiz vazifasi   // 13.10: NurPay ishi — 15 bobli o'yin   // v21: Blits, Diagnostika, Aqlli mashq
import { PUBLIC_DHN, ADMIN_DHN, dhnAutoSetup, arenaAutoSetup } from './dhn.mjs';
import { PUBLIC_FAN, ADMIN_FAN } from './fan.mjs';
import { PUBLIC_SHARE, shareImg } from './share.mjs';
import { PUBLIC_GAMES } from './games.mjs'; // v30: fan o'yinlari (docs/QARORLAR-OYINLAR.md)   // v30: natija kartochkasi va Story   // 09.10: ko'p fanli — fan tanlash, qo'shilish   // DHN Arena: 2-fan «Davlat va huquq nazariyasi»
import { ADMIN_SHTAB21, PUBLIC_SHTAB21, logAdmin } from './shtab21.mjs'; // v21: ommaviy xabar, jurnal, shikoyatlar
import { ADMIN_PANEL } from './panel.mjs';
import { adminCall } from './admingw.mjs'; // 15.11: admin.doyse.uz yagona kirishi
import { PUBLIC_A31, ADMIN_A31, grpExpire } from './a31.mjs'; // v31: a'zolik
import { PUBLIC_G31, ADMIN_G31, newsHourly } from './g31.mjs'; // v32: o'yinlar, yangilik qoralamalari   // v22: telefon paneli (Admin / Ustoz), «Talaba ko'zi»
import { PUBLIC_DOSKA, ADMIN_DOSKA, dkGate } from './doska.mjs'; // 09.10: Doska (proyektor) — juftlash, pult; v33: QR — faqat ko'rish kaliti
import { PUBLIC_S33, ADMIN_S33 } from './sem33.mjs';
import { PUBLIC_OD } from './od.mjs'; // 30.10: ochiq dars — doyse.uz/od + telefon pulti   // v33: seminar konstruktori, pult (server boshqaradi), hisobot, zaif mavzular, maqtov/eslatma
import { tgApi } from './outbox.mjs';
import { devHost } from './ph.mjs'; // 14.10: PostHog — localhost so'rovlari yuborilmaydi
import { stokGet } from './stok.mjs';
import { ichki } from './aplusko.mjs';
import { PUBLIC_TG, ADMIN_TG, tgWebhook, weeklyLiga, notifyTeachers, signInitData, checkInitData } from './tg.mjs';
import { ADMIN_HAM, hamDaily } from './hamjamiyat.mjs';
import { ADMIN_DHNGP, dhnGroupPosts } from './dhngp.mjs'; // 13.10: DHN guruhi jadvali (standart o'chiq)
import { PUBLIC_PREMIUM, ADMIN_PREMIUM, paymeHandler, clickHandler, freeEndRemind } from './premium.mjs';
import { tolov400 } from './tolov400.mjs';
import { PUBLIC_STRIPE, stripeWebhook } from './stripe.mjs'; // 12.12: Stripe obunasi (S1–S11)
import { PUBLIC_V33, v33Hourly } from './v33.mjs';
import { PUBLIC_PET } from './pet.mjs';
import { PUBLIC_AP } from './apbridge.mjs'; // 16.11: A+ → Doyse hamyon ko'prigi (server-server, APLUS_SSO_SECRET)
import { ADMIN_APSYNC, apsyncRetry } from './apsync.mjs'; // 16.11: Doyse Premium/VIP → A+ (navbat :30 da, backfill apsync.all)
import { PUBLIC_GLIGA } from './guruhliga.mjs'; // 16.12 (P5): haftalik guruh ligasi
import { PUBLIC_AV, avGet, cardGet, voiceGet } from './avatar.mjs'; // 27.11: Mini App profil rasmi (R2 av/)
import { PUBLIC_M6, m6Hourly } from './mini6.mjs'; // 16.11: Mini App v6 (docs/MINI6-REJA.md) — tarif, mavzu testi, jokerlar, do'stlar, asinxron duel, taqvim, guruh kartasi, Sud zali   // v33 (docs/API-v33-S1.md): unvon, coin/do'kon, serial, Xato kitobi, Bugungi vazifa, juft seriya, simulyator
export { RoomHub } from './hub.mjs';
export { ChatHub } from './chathub.mjs';
export { TgOutbox } from './outbox.mjs';
export { QuizTimer } from './series.mjs';

const PUBLIC = {
  ...PUBLIC_ARIZA,
  ...PUBLIC_SINF,
  ...PUBLIC_DARS,
  ...PUBLIC_TOPLAM,
  ...PUBLIC_TAQDIM,
  ...PUBLIC_KUTUBXONA,
  ...PUBLIC_TALABASAVOL,
  ...PUBLIC_YENGIL,
  ...PUBLIC_DOSYE,
  ...PUBLIC_NAZORAT,
  ...PUBLIC_G31,
  ...PUBLIC_A31,
  ...PUBLIC_AUTH,
  ...PUBLIC_GROUP,
  ...PUBLIC_ROOM,
  ...PUBLIC_NAMES,
  ...PUBLIC_TG,
  ...PUBLIC_PREMIUM,
  ...PUBLIC_STRIPE,
  ...PUBLIC_HUB,
  ...PUBLIC_LEARN,
  ...PUBLIC_RETAIN,
  ...PUBLIC_MODES,
  ...PUBLIC_NP,
  ...PUBLIC_QVZ,
  ...PUBLIC_DHN,
  ...PUBLIC_FAN,
  ...PUBLIC_SHARE,
  ...PUBLIC_GAMES,
  ...PUBLIC_DOSKA,
  ...PUBLIC_SHTAB21,
  ...PUBLIC_V33,
  ...PUBLIC_PET,
  ...PUBLIC_S33,
  ...PUBLIC_OD,
  ...PUBLIC_SAYT,
  ...PUBLIC_SAYT3,
  ...PUBLIC_GOOGLE,
  ...PUBLIC_SAYT4,
  ...PUBLIC_BAYRAM,
  ...PUBLIC_MUSIQA,
  ...PUBLIC_OYIN3,
  ...PUBLIC_KAZUS,
  ...PUBLIC_ONBOARD,
  ...PUBLIC_AKKURS,
  ...PUBLIC_USTPUL,
  ...PUBLIC_VIDEO,
  ...PUBLIC_KITOBSOT,
  ...PUBLIC_M6,
  ...PUBLIC_AV,
  ...PUBLIC_GLIGA,
  ...PUBLIC_Y8,
  ...PUBLIC_Y9,
  ...PUBLIC_IJ,
  ...PUBLIC_TEAM,
  ...PUBLIC_BOZOR,
  ...PUBLIC_AUK,
  ...PUBLIC_MUR,
  ...PUBLIC_Y10,
  ...PUBLIC_AP,
  ...PUBLIC_SERT,
  ...PUBLIC_SERTPLUS,
  ...PUBLIC_XATO,
  ...PUBLIC_MAVZUBOG,
};
const ADMIN = {
  ...ADMIN_SINF,
  ...ADMIN_QVZ,
  ...ADMIN_G31,
  ...ADMIN_A31,
  ...ADMIN_AUTH,
  ...ADMIN_GROUP,
  ...ADMIN_ROOM,
  ...ADMIN_OPS,
  ...ADMIN_RESULTS,
  ...ADMIN_NAMES,
  ...ADMIN_TG,
  ...ADMIN_PREMIUM,
  ...ADMIN_GROW,
  ...ADMIN_LEADS,
  ...ADMIN_ROSTER,
  ...ADMIN_ACTIVITY,
  ...ADMIN_LEARN,
  ...ADMIN_TEACHER,
  ...ADMIN_RETAIN,
  ...ADMIN_FIXV3,
  ...ADMIN_HAM,
  ...ADMIN_DHNGP,
  ...ADMIN_SHTAB21,
  ...ADMIN_PANEL,
  ...ADMIN_DHN,
  ...ADMIN_DOSKA,
  ...ADMIN_Y8, // 26.11: «Qonun o'zgardi» — admin.doyse.uz
  ...ADMIN_Y9, // 26.11: do'kon, mavsum, yopiq kazus, chat moderatsiyasi — admin.doyse.uz
  ...ADMIN_BOZOR,
  ...ADMIN_AUK,
  ...ADMIN_FAN,
  ...ADMIN_S33,
  ...ADMIN_SAYT3,
  ...ADMIN_SAYT4,
  ...ADMIN_APSYNC,
  ...ADMIN_SERT,
};
Object.assign(PUBLIC, PUBLIC_AKPROG, PUBLIC_AKEXTRA, PUBLIC_KBWEB);
Object.assign(ADMIN, ADMIN_AKPROG);
const ORIGINS = [
  'https://doyse.uz',
  'https://www.doyse.uz',
  'https://dosye.pages.dev',
  'https://admin.doyse.uz',
  'https://mini.doyse.uz',
]; // 14.11: admin (Access qulfi ostida), Mini App
const CRON_DAILY = '0 19 * * *',
  CRON_WEEKLY = '0 4 * * MON',
  CRON_HALF = '30 * * * *'; // Cloudflare: '1' = yakshanba! shuning uchun MON     // wrangler.toml dagi bilan bir xil
const MAX_BODY = 30000,
  MAX_ADMIN_BODY = 2e6; // katta tana faqat zaxirani tiklash (bk.import) uchun

// 20.12 (Sultan: kanaldagi havoladan kirsa har safar qayta kirish so'raladi): token faqat localStorage da edi — iOS Safari
// (ITP) uni 7 kunda o'chiradi, Telegram ichki brauzeri ham saqlamasligi mumkin. Endi kirish tokeni server qo'ygan HttpOnly cookie'da
// ham turadi (400 kun, server cookie'si ITP cheklovidan tashqarida): localStorage bo'sh bo'lsa sayt web.login.cookie bilan tiklaydi.
// dy_k — JS ko'radigan belgi (tokensiz): «cookie bor, tiklashga urin». Chiqishda ikkalasi o'chiriladi.
const CK_TOKEN = 'dy_t',
  CK_BELGI = 'dy_k',
  CK_MUDDAT = 400 * 86400;
const CK_BERADI = new Set(['web.login.poll', 'web.login.once', 'web.login.tg', 'web.login.cookie']);
function cookieOl(req, nom) {
  const m = new RegExp('(?:^|;\\s*)' + nom + '=([a-z0-9]{32})(?:;|$)').exec(req.headers.get('Cookie') || '');
  return m ? m[1] : '';
}
function cookieQoy(r, b, res) {
  const a = String(b.a || '');
  let tok = null;
  if (CK_BERADI.has(a) && res && typeof res.token === 'string' && /^[a-z0-9]{32}$/.test(res.token)) tok = res.token;
  else if (a === 'web.logout' || (a === 'web.login.cookie' && res?.err === 'auth')) tok = '';
  if (tok == null) return r;
  const yosh = tok ? CK_MUDDAT : 0;
  r.headers.append('Set-Cookie', `${CK_TOKEN}=${tok}; Max-Age=${yosh}; Path=/api; HttpOnly; Secure; SameSite=Lax`);
  r.headers.append('Set-Cookie', `${CK_BELGI}=${tok ? 1 : ''}; Max-Age=${yosh}; Path=/; Secure; SameSite=Lax`);
  return r;
}

function reply(req, body, status = 200) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  const origin = req.headers.get('Origin');
  if (ORIGINS.includes(origin)) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' });
  if (req.method === 'OPTIONS')
    Object.assign(headers, {
      'Access-Control-Allow-Methods': 'POST, GET',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    });
  return new Response(body == null ? null : typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers,
  });
}

// v22: «Talaba ko'zi bilan» rejimida bajarilmaydigan amallar (reyting, liga, faollik, to'lov, shikoyat, duel, musobaqa)
const KO_BLOCK = new Set([
  'm6.av.set',
  'm6.card',
  'blitz.done',
  'm6.more',
  'prog.save',
  'act.add',
  'kun.done',
  'contest.submit',
  'duel.new',
  'duel.join',
  'duel.ans',
  'pay.new',
  'pay.receipt',
  'stripe.new',
  'stripe.bekor',
  'stripe.davom',
  'sub.trial',
  'sub.yo',
  'q.report',
  'hw.ans',
  'goal.set',
  'ref.contest',
  'cheat',
  'g31.finish',
  'shop.buy',
  'shop.equip',
  'shop.cert',
  'dt.ans',
  'xk.ans',
  'ser.done',
  'sim.finish',
  'pair.invite',
  'pair.join',
  'pair.leave',
  'ses.help',
  'm6.tq.done',
  'm6.jk',
  'm6.duel.rand.done',
  'm6.vip.buy',
  'm6.sud.join',
  'm6.ml.save',
  'm6.sinov.done',
  'y8.kz.start',
  'y8.kz.ans',
  'y8.liga.set',
  'y8.hujjat',
  'y8.sud',
  'y9.buy',
  'y9.gift',
  'y9.coin.buy',
  'y10.buy',
  'y9.start',
  'mk.add',
  'mk.buy',
  'sh.add',
  'sh.rsvp',
  'sh.rate',
  'y9.say',
  'y9.report',
  'y9.del',
  'y9.pin',
  ...IJ_YOZISH,
  'team.new',
  'team.join',
  'team.leave',
  'y10.claim',
]);
// 09.12 (DOY-0043): kirish oynasi har 2 s da poll yuboradi (10 daqiqada 300 ta), umumiy 60 lik chegara esa 2 daqiqada tugab, tasdiqdan keyin
// ham sayt kirmasdi; bir Wi-Fi yoki mobil NAT ortidagilar bir-birini to'sardi. Kod, k, havola va Telegram imzosi taxmin qilinmaydi — keng chegara
const OCHIQ_KIRISH = new Set([
  'web.login.start',
  'web.login.poll',
  'web.login.once',
  'web.login.init',
  'web.login.cookie',
]);
// 16-poll (11): sayt amallariga IP bo'yicha limit — izolyat xotirasida (D1 ga yozuvsiz); kirish/token amallari qattiqroq
function ipSlow(a, ip, kim) {
  if (!ip || !/^(web\.|tg\.alogin|pay\.|stripe\.)/.test(a)) return false;
  // 15.12: dars paytida butun sinf bitta Wi-Fi IP dan: telefonlar har 2 soniyada so'raydi, ustoz doskasi ham shu IP da — alohida keng chegara
  if (/^web\.(dosye|dars|live|toplam)\.(?!ai)/.test(a)) return !rateOk('ipD:' + ip, 6000);
  if (OCHIQ_KIRISH.has(a)) return !rateOk('ipK:' + ip, 600);
  const strict = /^(web\.login\.|tg\.alogin|web\.tok|web\.admtok)/.test(a);
  // kirgan foydalanuvchi — o'z hisobi bo'yicha (30 talaba QR ni birga skaner qilsa hammasi ochilsin), IP bo'yicha umumiy keng chegara
  if (!strict && kim) return !rateOk('ip:' + ip + kim, 60) || !rateOk('ipU:' + ip, 1500);
  return !rateOk((strict ? 'ipL:' : 'ip:') + ip, strict ? 10 : 60);
}
// 16.11 audit: izolyat xotirasidagi hisob har Worker nusxasida alohida — yozuv/og'ir ochiq amallarga D1 dagi umumiy hisoblagich (sayt4 rl).
// Kalit — odam (stok/token/PIN profili), bo'lmasa IP (sinfdagi bitta NAT ortidagi talabalar bir-birini to'smasin). [limit, oyna soniyada]
const RL_D1 = {
  'act.add': [60, 600],
  'blitz.done': [60, 600],
  'm6.more': [30, 3600],
  'pay.receipt': [6, 3600],
  'pay.new': [20, 3600],
  'stripe.new': [20, 3600],
  'shr.put': [20, 3600],
  top: [120, 600],
  'sub.trial': [10, 3600],
  'sub.yo': [10, 3600],
};
// 28.11 audit (DOY-0030): kirish/token va ochiq dars pulti — faqat IP bo'yicha (tanadagi token har so'rovda almashtirilishi mumkin)
const RL_IP = { 'od.cmd': [900, 600], 'od.sv': [300, 600], 'od.st': [600, 600] },
  LOGIN_RL = [60, 600]; // sinf bitta NAT ortida kirsa ham yetadi
const ipRl = a =>
  RL_IP[a] || (!OCHIQ_KIRISH.has(a) && /^(web\.login\.|tg\.alogin|web\.tok|web\.admtok)/.test(a) ? LOGIN_RL : null);
async function d1Slow(S, a, b) {
  const I = ipRl(a);
  if (I) return !!b._ip && !(await rl(S, 'i' + a + ':' + (await sha(String(b._ip))).slice(0, 20), I[0], I[1]));
  const L = RL_D1[a];
  if (!L) return false;
  const who = b.stok || b.token || (b.gr && b.name ? b.gr + '|' + b.name : '') || b._ip;
  if (!who) return false;
  return !(await rl(S, 'a' + a + ':' + (await sha(String(who))).slice(0, 20), L[0], L[1]));
}
async function handle(S, b) {
  const a = String(b.a || '');
  S.tag = a.slice(0, 40) || '?'; // 13.12 (D1 limiti): o'qishlar shu amal nomiga yoziladi (ops.mjs d1Top)
  tagReq(S.tag);
  if (ipSlow(a, b._ip, String(b.token || b.stok || '').slice(0, 32))) return { err: 'slow' };
  if (await d1Slow(S, a, b)) return { err: 'slow' };
  await loadGroups(S);
  if (ADMIN[a]) {
    const au = await authOf(S, b.tok);
    if (!au) return { err: 'auth' };
    b._au = au; // v22: panel amallari uchun (kim kirgan); mijoz yuborgan _au ustidan yoziladi
    if (au.dk) {
      // 09.10: doska kaliti — faqat seminar yurituvchi amallar (o'z guruhlari xonalari); arxiv — bo'sh
      {
        const g = await dkGate(S, a, au);
        if (g) return g;
      } // v33: QR kaliti — faqat ko'rish (DKV_A), eski kalit — DK_A
      if (a === 'arch.list') return { ok: 1, list: [] };
      if (a === 'dk.live' || a === 'whoami') return ADMIN[a](S, b);
      return au.admin ? ADMIN[a](S, b) : teacherCall(S, a, b, au, ADMIN);
    }
    const res = au.admin ? await ADMIN[a](S, b) : await teacherCall(S, a, b, au, ADMIN); // v20: seminarchi ustoz — faqat o'z guruhlari
    S.later(logAdmin(S, au, a, b, res)); // v21: amallar jurnali
    return res;
  }
  if (PUBLIC[a]) {
    if (b.stok && KO_BLOCK.has(a) && (await stokGet(S, b.stok))?.ko) return { err: 'ko' }; // v22: «Talaba ko'zi» — natija/to'lov/shikoyat yozilmaydi
    if (b.stok && !/\.(get|my|home|list|st)$/.test(a)) {
      const ss = await stokGet(S, b.stok);
      if (ss?.imp) S.later(logAdmin(S, { admin: 1 }, 'imp', { pk: ss.pk, name: ss.name, n: a }, { ok: 1 }, 1));
    } // 13.10 (qaror 69): admin «uning nomidan» — har amal jurnalga
    return PUBLIC[a](S, b);
  }
  return { err: 'unknown' };
}

// WebSocket: xona mavjudligi tekshiriladi, so'ng o'sha xonaning Durable Object'iga uzatiladi
// chat signali (28.11): xona — y9.chat bergan tiket; matn bu yerdan o'tmaydi
function chatWs(req, env) {
  if (req.headers.get('Upgrade') !== 'websocket') return reply(req, { err: 'upgrade' }, 426);
  const origin = req.headers.get('Origin');
  if (origin && !ORIGINS.includes(origin)) return reply(req, { err: 'origin' }, 403);
  const t = String(new URL(req.url).searchParams.get('t') || '');
  if (!/^[a-f0-9]{24}$/.test(t) || !env.CHAT) return reply(req, { err: 'room' }, 404);
  return env.CHAT.get(env.CHAT.idFromName(t)).fetch(req);
}

async function ws(req, env, ctx) {
  if (req.headers.get('Upgrade') !== 'websocket') return reply(req, { err: 'upgrade' }, 426);
  const origin = req.headers.get('Origin');
  if (origin && !ORIGINS.includes(origin)) return reply(req, { err: 'origin' }, 403);
  const u = new URL(req.url),
    room = String(u.searchParams.get('room') || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
  if (!room || !(await roomExists(new Store(env.DB, env, ctx), room))) return reply(req, { err: 'room' }, 404);
  count('ws');
  const q = new URLSearchParams({
    room,
    role: u.searchParams.get('role') === 't' ? 't' : 's',
    sid: String(u.searchParams.get('sid') || '').slice(0, 24),
    lang: String(u.searchParams.get('lang') || '').slice(0, 2),
  });
  return env.HUB.get(env.HUB.idFromName(room)).fetch(new Request('https://hub/ws?' + q, req));
}

const app = {
  async fetch(req, env, ctx) {
    if (env.EXTRA_ORIGIN && !ORIGINS.includes(env.EXTRA_ORIGIN)) ORIGINS.push(env.EXTRA_ORIGIN); // v31: sinov serveri (wrangler.v31.toml) — prodda yo'q
    count('req');
    const S = new Store(env.DB, env, ctx);
    S.dev = devHost(new URL(req.url).hostname);
    {
      const u0 = new URL(req.url);
      S.tag = u0.searchParams.get('action')
        ? 'g:' + String(u0.searchParams.get('action')).slice(0, 30)
        : 'p:' + u0.pathname.slice(0, 30);
    }
    ctx.waitUntil(flush(S));
    // Bir martalik e'lon/tozalashlar (v20, v34–v37; har biri o'z kv belgisi bilan): 16.11 audit — har izolyat ochilishida 5 ta D1 yozuvi o'rniga
    // bitta belgi (once_req_v38) o'qiladi; hammasi xatosiz o'tgach belgi qo'yiladi. v35 kick (faqat 12.10) olib tashlandi.
    if (!globalThis.__once38) {
      globalThis.__once38 = 1;
      ctx.waitUntil(onceReq(env, ctx).catch(e => console.error('once_req', e?.stack || e)));
    }
    // 29.11 (DOY-0038): chempionat e'lonlari — deploydan keyingi birinchi so'rovda navbatga (kv belgisi bilan bir marta)
    if (!globalThis.__chs2911 && Date.now() > 1795975380000) {
      globalThis.__chs2911 = 1;
      ctx.waitUntil(chSertAward(S).catch(e => console.error('chSert', e?.stack || e)));
    }
    // 20.12 (Sultan «chiqar»): kanalga motivatsiya posti — deploydan keyingi birinchi so'rovda (kv belgisi bilan bir marta)
    if (!globalThis.__kcj2012) {
      globalThis.__kcj2012 = 1;
      ctx.waitUntil(kanalChempJonli(S).catch(e => console.error('kcj2012', e?.stack || e)));
    }
    if (!globalThis.__cha2012) {
      globalThis.__cha2012 = 1;
      ctx.waitUntil(chempAplus(S).catch(e => console.error('cha2012', e?.stack || e)));
    }
    if (!globalThis.__ks2012) {
      globalThis.__ks2012 = 1;
      ctx.waitUntil(kanalSeriya(S).catch(e => console.error('ks2012', e?.stack || e)));
    }
    if (!globalThis.__kt876) {
      globalThis.__kt876 = 1;
      ctx.waitUntil(kanalTugma(S).catch(e => console.error('kt876', e?.stack || e)));
    }
    if (!globalThis.__kp2012) {
      globalThis.__kp2012 = 1;
      ctx.waitUntil(kanalBahor(S).catch(e => console.error('kp2012', e?.stack || e)));
    }
    if (!globalThis.__ch2911) {
      globalThis.__ch2911 = 1;
      ctx.waitUntil(chAnnounce(S).catch(e => console.error('chAnn', e?.stack || e)));
      ctx.waitUntil(chGoAnnounce(S).catch(e => console.error('chGo', e?.stack || e)));
    }
    if (req.method === 'OPTIONS') return reply(req, null, 204);
    const u = new URL(req.url);
    if (u.pathname === '/api/chatws') return chatWs(req, env);
    if (u.pathname.startsWith('/api/ws')) return ws(req, env, ctx);
    if (u.pathname === '/api/tg' && req.method === 'POST') return tgWebhook(req, env, ctx, S); // 08.10: loadGroups — tgWebhook ichida, keraksiz guruh xabarlari filtridan keyin
    // v10: to'lov tizimlari (server-server)
    try {
      if (u.pathname === '/api/pay/payme' && req.method === 'POST') {
        await loadGroups(S);
        return await paymeHandler(req, env, S);
      }
      if (u.pathname === '/api/pay/400' && req.method === 'GET')
        return await tolov400(S, u, req.headers.get('CF-Connecting-IP') || '');
      if (u.pathname === '/api/pay/stripe' && req.method === 'POST') {
        await loadGroups(S);
        return await stripeWebhook(req, env, S);
      }
      if (u.pathname === '/api/pay/click' && req.method === 'POST') {
        await loadGroups(S);
        return await clickHandler(req, env, S);
      }
    } catch (e) {
      console.error(e?.stack || e);
      ctx.waitUntil(logErr(S, 'pay', e));
      ctx.waitUntil(xatoTg(env, 'fetch', u.pathname, e));
      return new Response(JSON.stringify({ error: -8, error_note: 'server' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (req.method === 'GET' && u.pathname.startsWith('/api/img/'))
      return (await shareImg(S, u.pathname)) || new Response('nf', { status: 404 });
    if (req.method === 'GET' && u.searchParams.get('action') === 'oyinlar')
      return new Response(JSON.stringify({ ok: 1, list: oyinList() }), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        },
      }); // sayt platformasi: katalog (bank xotirada, D1 yo'q)
    if (req.method === 'GET' && u.searchParams.get('action') === 'oyin') {
      // har chaqiruvda tasodifiy to'plam (javoblari bilan) — sayt katalogi ochiq,
      // 16.11 audit: bankni skript bilan yig'ib olishga qarshi IP bo'yicha umumiy (D1) limit
      const ip = req.headers.get('CF-Connecting-IP') || '';
      if (ip && !(await rl(S, 'oy:' + ip, 120, 3600))) return reply(req, { err: 'slow' }, 429);
      const g = oyinGet(u.searchParams.get('id'));
      return reply(req, g || { err: 'id' }, g ? 200 : 404);
    }
    if (req.method === 'GET' && u.searchParams.get('action') === 'dars') {
      // 17.12: dars havolasi doyse.uz/<fan>/<nom> — kirishsiz ochiq sahifa
      const g = await darsOchiq(
        S,
        String(u.searchParams.get('fan') || ''),
        String(u.searchParams.get('sl') || ''),
        u.searchParams.get('id'),
      );
      return reply(req, g || { err: 'id' }, g ? 200 : 404);
    }
    if (req.method === 'GET' && u.searchParams.get('action') === 'darslar') {
      return reply(req, { ok: 1, list: await darslarOchiq(S, String(u.searchParams.get('fan') || '')) });
    }
    if (req.method === 'GET' && u.searchParams.get('action') === 'baza') {
      // 17.12: Studiya darsi — yangi bazadan mavzu savollari (barcha turlar), kazus va sudya; tasodifiy to'plam, IP bo'yicha limit
      const ip = req.headers.get('CF-Connecting-IP') || '';
      if (ip && !(await rl(S, 'bz:' + ip, 60, 3600))) return reply(req, { err: 'slow' }, 429);
      const g = bazaDars(u.searchParams.get('set'), u.searchParams.get('n'));
      return reply(req, g || { err: 'set' }, g ? 200 : 404);
    }
    if (req.method === 'POST' && u.pathname === '/api/mus/up') return musUp(req, env, S); // 15.12: admin qo'shiq yuklaydi (R2)
    if (req.method === 'GET' && u.pathname.startsWith('/api/mus/')) return musGet(req, env, u.pathname.slice(9));
    if (req.method === 'POST' && u.pathname === '/api/tq/up') return tqUp(req, env, S); // 15.11: taqdimot PDF/rasm yuklash (R2)
    if (req.method === 'GET' && u.pathname.startsWith('/api/tq/')) return tqGet(req, env, u.pathname.slice(8));
    if (req.method === 'GET' && u.pathname === '/api/ig') return igSahifa(env, ctx, S); // 26.12: Instagram ilovasini ochish
    if (req.method === 'GET' && u.pathname === '/api/kr') return kanalRasm(u); // 13.12 (M1): kanal rasmlari proksi
    if (req.method === 'GET' && u.pathname.startsWith('/api/av/')) return avGet(env, u.pathname.slice(8)); // 27.11: profil rasmi
    if (req.method === 'GET' && u.pathname.startsWith('/api/story/')) return cardGet(env, u.pathname.slice(11)); // 28.11: story kartasi
    if (req.method === 'GET' && u.pathname.startsWith('/api/voice/'))
      return voiceGet(env, u.pathname.slice(11), req.headers.get('Range')); // 28.11: chat ovozi
    if (req.method === 'GET' && u.pathname.startsWith('/api/sahna/'))
      return voiceGet(env, u.pathname.slice(11), req.headers.get('Range'), 'sahna/'); // 28.11: Sahna chiqishlari
    if (req.method === 'GET' && u.pathname.startsWith('/api/ugm/'))
      return (await ugImg(S, u.pathname.slice(9))) || new Response('nf', { status: 404 }); // o'yin rasmi
    for (const [act, fn, age] of [
      ['jonli', jonli, 60],
      ['video', videos, 60],
      ['hamjamiyat', hamjamiyat, 60],
      ['akst', akStats, 300],
      ['raqamlar', raqamlar, 3600], // P3 (16.12): bosh sahifadagi sonlar
      ['kanal', kanalPostlar, 1800], // Q35 (12.12): Bosh sahifada kanalning oxirgi 3 posti
      ['musiqa', musiqaOqi, 300], // 15.12: doska qo'shiqlari ro'yxati
      ['bayram', bayramOqi, 300], // Y2 (15.12): Yangi yil rejimi (auto/on/off)
    ])
      if (req.method === 'GET' && u.searchParams.get('action') === act) {
        // 3-bosqich: lenta/hisoblagichlar, mavzu videolari — edge keshi
        // 18.11: lokal sinov (darvoza: DEV_ROLES=1, localhost) — kesh yo'q: vizual test keshlagan bo'sh TOP keyingi e2e ni yiqitardi. Prod'da o'zgarish yo'q
        const lokal = env.DEV_ROLES === '1' && /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(env.APP_URL || '');
        const key = new Request(u.origin + '/api?action=' + act),
          hit = lokal ? null : await caches.default.match(key);
        if (hit) return hit;
        let body;
        try {
          body = await fn(S);
        } catch (e) {
          console.error(e?.stack || e);
          return reply(req, { err: 'srv' });
        }
        const r = new Response(JSON.stringify(body), {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=' + age,
            'X-Content-Type-Options': 'nosniff',
          },
        });
        if (!lokal) ctx.waitUntil(caches.default.put(key, r.clone()));
        return r;
      }
    if ((req.method === 'GET' || req.method === 'HEAD') && u.searchParams.get('action') === 'vid')
      return vidServe(req, env, u); // to'liq video (R2), imzoli havola
    if (req.method === 'GET' && u.searchParams.get('action') === 'kb') return kbServe(req, env, u); // kitob sahifasi (rasm), imzoli
    if (req.method === 'GET' && u.searchParams.get('action') === 'ak') {
      // Akademiya: kurs/dars matni kv dan, edge keshi 10 daqiqa
      const kod = u.searchParams.get('kod') || '',
        dars = u.searchParams.get('dars') || '';
      const key = new Request(
          u.origin + '/api?action=ak&kod=' + encodeURIComponent(kod) + '&dars=' + encodeURIComponent(dars),
        ),
        hit = await caches.default.match(key);
      if (hit) return hit;
      let body;
      try {
        body = await akademiya(S, kod, dars);
      } catch (e) {
        console.error(e?.stack || e);
        return reply(req, { err: 'srv' });
      }
      const r = new Response(JSON.stringify(body), {
        status: body.ok ? 200 : 404,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': body.ok ? 'public, max-age=600' : 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
      if (body.ok) ctx.waitUntil(caches.default.put(key, r.clone()));
      return r;
    }
    if (req.method === 'GET' && u.searchParams.get('action') === 'stats') {
      // sayt v2: edge keshi 1 soat — D1 ga har tashrifda bormaydi
      // 15.11: kesh har markazda alohida (Cache API) — tozalash o'rniga versiya: fan holati o'zgarsa `fanv` oshadi, kalit yangilanadi; k=3 — 21 yangi fan (javob o'zgardi)
      const key = new Request(u.origin + '/api?action=stats&k=5&v=' + ((await S.get('fanv')) || 0)),
        hit = await caches.default.match(key);
      // keshdan olinganda Cloudflare zona sozlamasi (Browser Cache TTL, 4 soat) max-age ni 14400 ga almashtiradi — o'z sarlavhamizni qaytaramiz
      if (hit) {
        const h = new Response(hit.body, hit);
        h.headers.set('Cache-Control', 'public, max-age=60, s-maxage=3600');
        return h;
      }
      let body;
      try {
        body = await pubStats(S);
      } catch (e) {
        console.error(e?.stack || e);
        ctx.waitUntil(logErr(S, 'stats', e));
        return reply(req, { err: 'srv' });
      }
      // brauzer 1 daqiqa, edge 1 soat (s-maxage) — yangi holat foydalanuvchiga ko'pi bilan 1 daqiqada yetadi
      const r = new Response(JSON.stringify(body), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=60, s-maxage=3600',
          'X-Content-Type-Options': 'nosniff',
        },
      });
      ctx.waitUntil(caches.default.put(key, r.clone()));
      return r;
    }
    if (req.method === 'GET') {
      const ping = u.searchParams.get('action') === 'ping';
      return reply(req, ping ? { ok: 1, v: 10, q: Object.keys(Q).length, ws: 1 } : { err: 'post only' });
    }
    if (req.method !== 'POST') return reply(req, { err: 'method' }, 405);
    if (u.pathname === '/api/admin/call') {
      // 15.11 (8-poll): admin.doyse.uz — Access JWT + SAYT_ADMINS, ADMIN amallari + jurnal (admingw.mjs)
      try {
        await loadGroups(S);
        return reply(req, await adminCall(S, req, ADMIN, { log: logAdmin }));
      } catch (e) {
        console.error(e?.stack || e);
        count('err');
        ctx.waitUntil(logErr(S, 'admin', e));
        return reply(req, { err: 'srv' });
      }
    }

    if (Number(req.headers.get('Content-Length') || 0) > MAX_ADMIN_BODY) return reply(req, { err: 'big' }); // 16.11 audit: tana o'qilmasdan oldin
    const raw = await req.text();
    if (raw.length > MAX_ADMIN_BODY) return reply(req, { err: 'big' });
    let b;
    try {
      b = JSON.parse(raw);
    } catch {
      return reply(req, { err: 'bad json' });
    }
    if (!b || typeof b !== 'object' || Array.isArray(b)) return reply(req, { err: 'bad' });
    if (
      raw.length > MAX_BODY &&
      b.a !== 'bk.import' &&
      b.a !== 'pay.receipt' &&
      !(b.a === 'shr.put' && raw.length < 800000) &&
      !(b.a === 'web.ug.img' && raw.length < 300000) &&
      !(b.a === 'm6.card' && raw.length < 800000) &&
      !(b.a === 'y9.say' && (b.img || b.aud) && raw.length < 800000) &&
      !(b.a === 'sh.add' && raw.length < 800000) &&
      !(b.a === 'web.ug.ai' && raw.length < MAX_ADMIN_BODY) && // 26.11: PDF/rasm manbasi
      !(b.a === 'web.aplus' && b.x === 'dars.join' && raw.length < 1990000)
    )
      return reply(req, { err: 'big' }); // v30: ulashish rasmi (≤ ~600 KB, share.mjs tekshiradi)   // v21: chek rasmi (≤ 2 MB)
    b._ip = req.headers.get('CF-Connecting-IP') || ''; // mijoz yuborgan _ip e'tiborga olinmaydi
    b._ck = cookieOl(req, CK_TOKEN); // 20.12: sessiya cookie'si (HttpOnly) — faqat sarlavhadan, tanadagi _ck ustidan yoziladi
    b._ua = (req.headers.get('User-Agent') || '').slice(0, 300); // 20.11: bot tasdiqlash xabarida qurilma ko'rsatiladi
    // 16.11: A+ ko'prigi imzosi (apbridge.mjs) — sarlavhadan; mijoz tanada yuborgan _apsig ustidan yoziladi
    b._apsig = String(b.a || '').startsWith('ap.')
      ? { ts: req.headers.get('x-ap-ts') || '', sig: req.headers.get('x-ap-sig') || '', raw }
      : null;
    {
      const o = req.headers.get('Origin') || '';
      b._origin = ORIGINS.includes(o) ? o : '';
    } // 15.11: kirish qaysi domendan boshlangani (admin.doyse.uz) — faqat ruxsat etilgan ro'yxatdan
    // Mini App brauzerda: init = 'ws:<sayt sessiyasi>' → shu odam nomidan imzolangan initData (sessiya eskirgan bo'lsa — bo'sh → err:'init')
    if (typeof b.init === 'string' && b.init.startsWith('ws:')) {
      const s = await who(S, b.init.slice(3));
      b.init = s && env.BOT_TOKEN ? await signInitData(env.BOT_TOKEN, { id: s.tg, first_name: s.name }) : '';
    }
    // 25.11 (yagona Mini App, TELEFON-BITTA-ILOVA): @aplushuquq_bot ham mini.doyse.uz ni ochadi — uning imzosi (APLUS_BOT_TOKEN)
    // shu yerda Doyse bot imzosiga o'giriladi; tg.* amallari bitta bo'lib qoladi. Telegram ID ikkala botda bir xil.
    // _bot — mijozdan kelgani e'tiborga olinmaydi; tg.auth uni «ap:1» qilib qaytaradi (rejim tanlovi uchun).
    b._bot = '';
    if (
      typeof b.init === 'string' &&
      b.init &&
      env.APLUS_BOT_TOKEN &&
      env.BOT_TOKEN &&
      !(await checkInitData(b.init, env.BOT_TOKEN))
    ) {
      const d = await checkInitData(b.init, env.APLUS_BOT_TOKEN);
      if (d) {
        b.init = await signInitData(env.BOT_TOKEN, d.user, d.start);
        b._bot = 'aplus';
      }
    }
    try {
      const t0 = Date.now(),
        res = await handle(S, b);
      const ms = Date.now() - t0;
      // 28.11 (egasi: tezlik): 2 s dan sekin amallar yoziladi — srv.stat da ko'rinadi (ogohlantirishsiz)
      if (ms > 2000)
        S.later(
          kvUpdate(S, 'slowlog', [], L =>
            [{ t: Date.now(), a: String(b.a).slice(0, 32), ms }, ...L].slice(0, 50),
          ).catch(() => {}),
        );
      return cookieQoy(reply(req, res), b, res);
    } catch (e) {
      console.error(e?.stack || e);
      count('err');
      ctx.waitUntil(logErr(S, String(b.a || '?'), e));
      ctx.waitUntil(xatoTg(env, 'fetch', String(b.a || '?'), e));
      return reply(req, { err: 'srv' });
    }
  },

  async scheduled(event, env, ctx) {
    // v10: cron turi bo'yicha: har soat — yopilmay qolgan xonalar; 19:00 UTC (00:00 Toshkent) — kunlik snapshot va hisobot;
    //      dushanba 04:00 UTC (09:00 Toshkent) — haftalik liga xabari
    // 16.11 audit: soatlik ishlar ikkiga bo'lindi — :00 da foydalanuvchiga xabar yuboradigan ishlar (vaqti o'zgarmaydi),
    //      :30 da texnik ishlar (kutish ro'yxati, liga zaxirasi, DHN/arena sozlash, guruh muddati, baza nazorati, bir martalik ishlar)
    const S = new Store(env.DB, env, ctx);
    S.tag = 'cron:' + event.cron; // 13.12: cron o'qishlari alohida ko'rinadi
    const run = async (k, f) => {
      try {
        await f(S);
      } catch (e) {
        console.error(k, e?.stack || e);
      }
    };
    const job = async () => {
      if (event.cron === PURGE_CRON)
        return purgeDhn({ db: env.DB, now: Math.floor(Date.now() / 1000), tgApi: (m, p) => tgApi(env, m, p) }); // v34: DHN kunlik tozalash (23:00 Toshkent)
      await loadGroups(S);
      if (event.cron === CRON_DAILY) await daily(S);
      if (event.cron === CRON_DAILY) await mediaPurge(env);
      else if (event.cron === CRON_WEEKLY) {
        await weeklyLiga(S, true);
        await run('inactive', inactiveWeekly);
        await run('ustozWeekly', ustozWeekly);
        await run('annWeekly', annWeekly); // 28.11: kanalga haftalik «afsonalar»
      } else if (event.cron === CRON_HALF) {
        for (const [k, f] of [
          ['akwait', akWaitJob],
          ['liga', s => weeklyLiga(s, false)],
          ['once', onceCron],
          ['chAnn', s => chAnnounce(s)],
          ['kcj2012', s => kanalChempJonli(s)], // 20.12: kanalga «chempionat boshlandi»
          ['cha2012', s => chempAplus(s)], // 20.12: chempionat — A+ bot foydalanuvchilariga
          ['kc2012', s => kanalChemp(s)], // 20.12 18:00: chempionat posti (albom + tugma)
          ['kt876', s => kanalTugma(s)], // 20.12: BAHOR posti tugmasi Mini App ga
          ['so2012', s => kanalSotuv(s)], // 20.12 22:00: sotuv ochildi posti
          ['kb2312', s => kanalBitta(s)], // 23.12 13:00: «bahorda faqat bitta imtihon» posti
          ['bi2512b', s => botInsta2(s)],
          ['bi2512', s => botInsta(s)], // 25.12 19:00: «Instagramda kuzating» — Doyse bot foydalanuvchilariga
          ['ks2012', s => kanalSeriya(s)], // 20.12: Doyse imkoniyatlari seriyasi (21–25.12 19:00)
          ['kp2012', s => kanalBahor(s)], // 20.12: zaxira — so'rov bo'lmasa ham
          ['chSert', s => chSertAward(s)], // 29.11 zaxira: so'rov bo'lmasa ham 20:30 da navbatga
          ['freeEnd', freeEndHourly],
          ['payEsl', payEslat], // 21.12: tashlab ketilgan Payme to'lovi — 30 daqiqadan keyin bitta eslatma
          ['rr', dbWatch],
          ['dhn', dhnAutoSetup],
          ['arena', arenaAutoSetup],
          ['grpExp', grpExpire],
          ['apsync', apsyncRetry],
          ['auk', aukSettle], // muddati o'tgan auksionlar (o'qish/stavkada ham yopiladi)
        ])
          await run(k, f);
      } else {
        await closeStale(S);
        for (const [k, f] of [
          ['bi2512h2', s => botInsta2(s)], // 25.12: qolgan 3.5k (OB_MAX)
          ['bi2512h', s => botInsta(s)], // 25.12: Instagram xabari — soatlik zaxira (kv belgisi bir marta)
          ['grow', growHourly],
          ['payEsl', payEslat],
          ['engage', engageHourly],
          ['news', newsHourly],
          ['contest', contestHourly],
          ['learn', learnHourly],
          ['retain', retainHourly],
          ['teacher', teacherDaily],
          ['ham', hamDaily],
          ['dhngp', dhnGroupPosts],
          ['v33', v33Hourly],
          ['m6', m6Hourly],
          ['chatdg', chatDigest],
          ['kz', kzPost],
          ['vazEsl', vazifaEslatma], // S53: vazifa muddatidan 1 kun va 2 soat oldin, tunda jim
        ])
          await run(k, f);
      }
    };
    ctx.waitUntil(job().catch(e => Promise.all([logErr(S, 'cron', e), xatoTg(env, 'cron', event.cron, e)])));
  },
};

// So'rov yo'lidagi bir martalik ishlar — bitta belgi (once_req_v38): hammasi xatosiz o'tgach qo'yiladi, keyin har izolyat 1 o'qish bilan o'tadi
async function onceReq(env, ctx) {
  const S = new Store(env.DB, env, ctx);
  if (await S.get('once_req_v38')) return;
  const deps = () => ({ db: env.DB, now: Math.floor(Date.now() / 1000), tgApi: (m, p) => tgApi(env, m, p) });
  const r = await Promise.allSettled([
    annOnce(deps()),
    deleteOnce(deps()),
    warnOnce(deps()),
    dhnPostOnce(deps()),
    announceV20(S, env),
  ]);
  r.filter(x => x.status === 'rejected').forEach(x => {
    console.error('once_req', x.reason?.stack || x.reason);
  });
  if (r.every(x => x.status === 'fulfilled')) await S.set('once_req_v38', { t: Date.now() });
}
// Cron'dagi bir martalik ishlar (05.10–16.11). Har birining o'z kv belgisi bor; hammasining belgisi turgach — bitta once_cron_v39 belgisi,
// keyin har soat 9 ta o'qish o'rniga bitta. Prod bo'lmagan muhitda (APP_URL boshqa) belgilar yozilmaydi — o'zgarishsiz qoladi.
const ONCE_KEYS = [
  'fix_v3',
  'bot_v6',
  'mb_v22',
  'mb_v23',
  'grp_v20',
  'grp_v20b',
  'grp_v20c',
  'semxp_v1',
  'roster_v2',
  'roster105_v1',
];
async function onceCron(S) {
  const env = S.env;
  if (await S.get('once_cron_v39')) return;
  const has = async k => !!(await S.db.prepare('SELECT 1 FROM kv WHERE k = ?').bind(k).first());
  const prod = env.APP_URL === 'https://doyse.uz';
  // 05.10 kech — rasmiy jurnallar bo'yicha tuzatish (bir marta)
  try {
    if (prod && !(await has('fix_v3'))) await fixV3(S, false);
  } catch (e) {
    console.error('fix_v3', e?.stack || e);
    await logErr(S, 'fix_v3', e);
  }
  // v32: bot menyusi — faqat «Doyse»; 16.11 (bot_v6): umumiy menyu tugmasi — qayta: miniUrl (mini.doyse.uz)
  try {
    if (env.BOT_TOKEN && env.TG_SECRET && !(await has('bot_v6'))) {
      const r = await ADMIN_TG['tg.setup'](S, {});
      await S.set('bot_v6', { t: Date.now(), ok: r.ok || 0 });
    }
  } catch (e) {
    console.error('bot_v6', e?.stack || e);
  }
  // v22 (09.10): admin/ustoz chatlaridagi «SHTAB» chap tugmasi → hammaga «Doyse» (rolga qarab panel yoki talaba ilovasi)
  try {
    if (env.BOT_TOKEN && !(await has('mb_v22'))) {
      const { results } = await S.db.prepare("SELECT tg FROM tg_user WHERE r IN ('t', 'w') AND blocked = 0").all();
      for (const u of results)
        await tgApi(env, 'setChatMenuButton', {
          chat_id: u.tg,
          menu_button: { type: 'web_app', text: 'Doyse', web_app: { url: miniUrl(env) } },
        }).catch(() => {});
      await S.set('mb_v22', { t: Date.now(), n: results.length });
    }
  } catch (e) {
    console.error('mb_v22', e?.stack || e);
  }
  // 16.11 kech (egasi): ustoz/admin chatlaridagi «Doyse» menyusi panel edi (16.11 kunduzi) → qayta Mini App, talabadek
  try {
    if (env.BOT_TOKEN && !(await has('mb_v23'))) {
      const { results } = await S.db.prepare("SELECT tg FROM tg_user WHERE r IN ('t', 'w') AND blocked = 0").all();
      for (const u of results)
        await tgApi(env, 'setChatMenuButton', {
          chat_id: u.tg,
          menu_button: { type: 'web_app', text: 'Doyse', web_app: { url: miniUrl(env) } },
        }).catch(() => {});
      await S.set('mb_v23', { t: Date.now(), n: results.length });
    }
  } catch (e) {
    console.error('mb_v23', e?.stack || e);
  }
  // v20 (06.10): 101 va 102 guruhlari (seminarchi ustoz uchun); standart 5 jamoa, ro'yxatsiz
  try {
    if (prod && !(await has('grp_v20'))) {
      const cur = await loadGroups(S),
        list = [...new Set([...cur, '101', '102'])];
      await S.set('groups', list);
      await loadGroups(S, true);
      await S.set('grp_v20', { t: Date.now(), list });
    }
  } catch (e) {
    console.error('grp_v20', e?.stack || e);
    await logErr(S, 'grp_v20', e);
  }
  // 06.10: 101/102 — 103–105 ning hammasida ochiq mavzular (yakka mashq va bot quizi uchun)
  try {
    if (prod && !(await has('grp_v20b'))) {
      const base = ['103', '104', '105'].filter(g => GROUPS.includes(g)),
        sets = [];
      for (const g of base) sets.push(new Set(((await groupCfg(S, g)).open || []).filter(isMission)));
      const common = sets.length ? [...sets[0]].filter(m => sets.every(x => x.has(m))) : [],
        done = {};
      for (const g of ['101', '102'].filter(x => GROUPS.includes(x))) {
        const c = await groupCfg(S, g);
        c.open = [...new Set([...(c.open || []), ...common])];
        await S.set('cfg_' + g, c);
        done[g] = common;
      }
      await S.set('grp_v20b', { t: Date.now(), done });
    }
  } catch (e) {
    console.error('grp_v20b', e?.stack || e);
    await logErr(S, 'grp_v20b', e);
  }
  // 06.10: 101/102 — butun guruhga 7 kun bepul Premium
  try {
    if (prod && !(await has('grp_v20c'))) {
      const until = Date.now() + 7 * 864e5;
      for (const g of ['101', '102'].filter(x => GROUPS.includes(x))) {
        const c = await groupCfg(S, g);
        c.freeUntil = until;
        await S.set('cfg_' + g, c);
      }
      await S.set('grp_v20c', { t: Date.now(), until });
    }
  } catch (e) {
    console.error('grp_v20c', e?.stack || e);
    await logErr(S, 'grp_v20c', e);
  }
  // v19 (06.10): seminar prestiji arxivdan + bugun ligaga tushmay qolgan seminar
  try {
    if (prod && !(await has('semxp_v1'))) await semXpRebuild(S, false);
  } catch (e) {
    console.error('semxp_v1', e?.stack || e);
    await logErr(S, 'semxp_v1', e);
  }
  // 05.10 — 103/104 ro'yxatlari + liga qayta hisoblash (nusxada sinalgan)
  try {
    if (prod && !(await has('roster_v2'))) await runV2(S, false);
  } catch (e) {
    console.error('roster_v2', e?.stack || e);
    await logErr(S, 'roster_v2', e);
  }
  // 05.10 — 105 ro'yxati bo'yicha bir martalik tartiblash (o'qituvchi tasdiqlagan; nusxada sinalgan)
  try {
    if (
      prod &&
      !(await has('roster105_v1')) &&
      (await S.db.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('roster105_v1', ?)").bind(String(Date.now())).run())
        .meta.changes
    )
      await S.set('roster105_rep', await rosterApply(S, PLAN105, false));
  } catch (e) {
    console.error('roster105', e?.stack || e);
    await logErr(S, 'roster105', e);
  }
  const n = (
    await S.db
      .prepare(`SELECT COUNT(*) n FROM kv WHERE k IN (${ONCE_KEYS.map(() => '?').join(',')})`)
      .bind(...ONCE_KEYS)
      .first()
  )?.n;
  if (n === ONCE_KEYS.length) await S.set('once_cron_v39', { t: Date.now() });
}
// 06.10: guruhga berilgan bepul Premium tugashidan ~2 kun oldin eslatma (10:00–20:00 Toshkent)
async function freeEndHourly(S) {
  const h = new Date(Date.now() + 5 * 3600e3).getUTCHours();
  if (S.env.APP_URL === 'https://doyse.uz' && h >= 10 && h < 20) await freeEndRemind(S);
}
// Baza va limit nazorati (06.10, 15.11, 16-poll)
async function dbWatch(S) {
  await flush(S, true);
  const d = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10),
    rr = (await S.db.prepare("SELECT n FROM stat WHERE day = ? AND k = 'rr'").bind(d).first())?.n || 0;
  // 13.12 (Sultan, D1 limiti): 70% dan ogohlantirish + eng ko'p o'qigan 5 amal (ops.mjs d1Top)
  if (
    rr > 3.5e6 &&
    (
      await S.db
        .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
        .bind('rr_warn_' + d, String(rr))
        .run()
    ).meta.changes
  )
    await notifyTeachers(S, 'tAlert', {
      w: 'Baza',
      m:
        '⚠️ Baza o‘qishlari 70% dan oshdi: bugun ' +
        Math.round(rr / 1e5) / 10 +
        ' mln / 5 mln qator. Eng ko‘p o‘qiganlar: ' +
        (await d1Top(S, d, 5)).map(x => `${x.a} ${Math.round(x.rr / 1e3)}k`).join(', '),
    });
  // 16-poll (15): so'rovlar soni (bepul 100 ming/kun) va xatolar sakrashi — kuniga bir martadan ogohlantirish
  const st = (await S.db.prepare("SELECT k, n FROM stat WHERE day = ? AND k IN ('req', 'err')").bind(d).all()).results,
    sn = k => st.find(x => x.k === k)?.n || 0;
  for (const [k, lim, m] of [
    ['req', 7e4, `⚠️ So‘rovlar 70%: bugun ${sn('req')} / 100 000. Limit tugasa sayt va ilova ertasigacha to‘xtaydi.`],
    ['err', 50, `⚠️ Bugun ${sn('err')} ta server xatosi. Panel → Holat bo‘limida tafsilot.`],
  ])
    if (
      sn(k) > lim &&
      (
        await S.db
          .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
          .bind(`${k}_warn_${d}`, String(sn(k)))
          .run()
      ).meta.changes
    )
      await notifyTeachers(S, 'tAlert', { w: 'Limit', m });
  // v30: qo'lda to'lov cheki 2 soatdan beri tasdiqlanmagan — adminga (har chek uchun bir marta)
  const { results: pend } = await S.db
    .prepare(
      "SELECT p.id, p.amount, p.ts, u.name FROM pay p LEFT JOIN tgu u ON u.pk = p.pk WHERE p.status = 'pending' AND p.ts < ? AND p.ts > ?",
    )
    .bind(Date.now() - 2 * 3600e3, Date.now() - 3 * 864e5)
    .all();
  for (const p of pend)
    if (
      (
        await S.db
          .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
          .bind('pw2_' + p.id, String(Date.now()))
          .run()
      ).meta.changes
    )
      await notifyTeachers(S, 'tAlert', {
        w: 'Chek',
        m:
          '🧾 Chek ' +
          Math.floor((Date.now() - p.ts) / 3600e3) +
          ' soatdan beri kutmoqda — ' +
          (p.name || '?') +
          ', ' +
          p.amount +
          ' so‘m. Botdagi chek xabarida ✅/❌ bosing.',
      });
}

// 14.11: hech qayerda ushlanmagan xato — javob 500, egasiga Telegram (src/xato.mjs; 1 soatda 1 marta, MUTE/BOT_TOKENsiz jim)
export default {
  async fetch(req, env, ctx) {
    if (new URL(req.url).hostname === 'ichki') return ichki(req, env); // 12.12: faqat service binding (A+ worker) — aplusko.mjs
    await foReady(env); // 19.11: XOH/KH/FH o'yin kontenti R2 dan (fo.mjs), izolyatsiyada bir marta
    try {
      return await app.fetch(req, env, ctx);
    } catch (e) {
      console.error(e?.stack || e);
      ctx.waitUntil(xatoTg(env, 'fetch', new URL(req.url).pathname, e));
      return new Response(JSON.stringify({ err: 'srv' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
  },
  async scheduled(event, env, ctx) {
    await foReady(env);
    try {
      return await app.scheduled(event, env, ctx);
    } catch (e) {
      console.error(e?.stack || e);
      ctx.waitUntil(xatoTg(env, 'cron', event.cron, e));
    }
  },
};
