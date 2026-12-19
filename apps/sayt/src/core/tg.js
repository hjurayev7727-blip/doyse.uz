// Telegram Mini App moslashuvi (K4): bitta kod — Telegram ichida ochilganda Telegram temasi, orqaga tugmasi va initData bilan kirish.
// Telegram SDK faqat Telegram ichida yuklanadi (oddiy brauzerda hech narsa yuklanmaydi).

let WA = null;

/** Telegram ichidami? (URL dagi tgWebAppData yoki Telegram WebView belgisi) */
export function telegramdami() {
  return /tgWebAppData|tgWebAppPlatform/.test(location.hash + location.search) || !!window.Telegram?.WebApp?.initData;
}

export async function tgBoshlash() {
  if (!telegramdami()) return null;
  // 18.12 (Sultan: «bot ochilishi qiyin»): skript index.html dagi /tg-erta.js da sahifa bilan BIR VAQTDA yuklana boshlaydi —
  // bu yerda faqat o'sha yuklashni kutamiz (oldin main.js tugagach ketma-ket yuklanardi).
  if (!window.Telegram?.WebApp) {
    await new Promise(ok => {
      let s = document.getElementById('tg-sdk');
      if (!s) {
        s = document.createElement('script');
        s.id = 'tg-sdk';
        s.src = 'https://telegram.org/js/telegram-web-app.js?59';
        document.head.append(s);
      }
      s.addEventListener('load', ok, { once: true });
      s.addEventListener('error', ok, { once: true });
      setTimeout(ok, 4000); // telegram.org sekin bo'lsa ham sahifa kutib qolmasin
      if (window.Telegram?.WebApp) ok();
    });
  }
  WA = window.Telegram?.WebApp || null;
  if (!WA) return null;
  document.documentElement.dataset.tg = '1';
  try {
    WA.ready();
    WA.expand();
    WA.disableVerticalSwipes?.();
  } catch {}
  kompyuterdaKeng();
  temaQo();
  WA.onEvent?.('themeChanged', temaQo);
  return WA;
}

// 18.12 (Sultan: «mini app komp versiyasida ham shunaqa tor ochiladimi — komp versiyasiga o't yoki enli bo'lsin»):
// Telegram Desktop / Mac'da mini app o'zi to'liq oynaga kengayadi va saytning kompyuter ko'rinishi chiqadi.
// Telegram tugmalari (yopish, ⋯) tepada turadi — ular uchun joy --tg-ust (contentSafeAreaInset) bilan qoldiriladi.
const KOMPYUTER = new Set(['tdesktop', 'macos', 'unigram']);
function ustQo() {
  const r = document.documentElement;
  const toliq = !!WA?.isFullscreen;
  r.toggleAttribute('data-tg-toliq', toliq);
  const t = (WA?.safeAreaInset?.top || 0) + (WA?.contentSafeAreaInset?.top || 0);
  r.style.setProperty('--tg-ust', toliq ? t + 'px' : '0px');
}
function kompyuterdaKeng() {
  if (!WA || !KOMPYUTER.has(WA.platform)) return;
  for (const e of ['fullscreenChanged', 'safeAreaChanged', 'contentSafeAreaChanged']) WA.onEvent?.(e, ustQo);
  try {
    if (WA.isVersionAtLeast?.('8.0') && !WA.isFullscreen) WA.requestFullscreen();
  } catch {}
  ustQo();
  brauzerTugma();
}
// 18.12 (Sultan karta «Ikkalasi birga»): to'liq oynadan tashqari — tepada «Brauzerda ochish»: doyse.uz shu hisob bilan ochiladi
function brauzerTugma() {
  const qoy = () => {
    const joy = document.querySelector('.yuqori');
    if (!joy) return requestAnimationFrame(qoy);
    if (joy.querySelector('.tg-brauzer')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tg-brauzer';
    b.textContent = 'Brauzerda ochish';
    b.title = 'doyse.uz ni kompyuter brauzerida shu hisob bilan ochish';
    b.addEventListener('click', async () => {
      b.disabled = true;
      const [{ api }, { S }] = await Promise.all([import('./api.js'), import('./sessiya.js')]);
      const r = S.token ? await api('web.login.brauzer', { token: S.token, yol: location.pathname }) : null;
      b.disabled = false;
      WA.openLink(r?.url || 'https://doyse.uz' + location.pathname);
    });
    joy.append(b);
  };
  qoy();
}

function temaQo() {
  if (!WA) return;
  document.documentElement.dataset.tema = 'kun'; // 17.12 (Sultan): Telegram qorong'i bo'lsa ham mini app saytdek yorug'
  try {
    const fon = getComputedStyle(document.documentElement).getPropertyValue('--fon').trim();
    // 15.12 (Sultan): sarlavha brend rangida (sariq), fon — sahifa foni
    WA.setHeaderColor?.(getComputedStyle(document.documentElement).getPropertyValue('--sariq').trim());
    WA.setBackgroundColor?.(fon);
    WA.setBottomBarColor?.(fon);
  } catch {}
}

export const initData = () => WA?.initData || '';
/** t.me/<bot>?startapp=<param> bilan ochilganda — param (A+ bot kirishi uchun) */
/** Har bir ochilishning belgisi: initData auth_date (bitta ochilishda qayta yuklansa ham o'zgarmaydi) */
export const ochilishId = () => String(WA?.initDataUnsafe?.auth_date || new URLSearchParams(WA?.initData || '').get('auth_date') || '');
export const startParam = () => WA?.initDataUnsafe?.start_param || new URLSearchParams(location.search).get('tgWebAppStartParam') || '';

/** K3 (12.12, X9 o'rniga): Telegram «Orqaga» tugmasi ichki sahifalarda ko'rinadi va saytdagi strelka bilan bir xil ishlaydi.
 *  K8: test/o'yin ekranida (toliq) avval «Chiqasizmi?» so'raladi. MainButton ishlatilmaydi. */
let bosildi = null;
export function orqagaTugma(otaYol, toliq) {
  try {
    WA?.MainButton?.hide();
    const B = WA?.BackButton;
    if (!B) return;
    if (bosildi) B.offClick(bosildi);
    bosildi = null;
    if (!otaYol && !toliq) return B.hide();
    bosildi = () => import('./orqaga.js').then(m => (toliq ? m.chiqishSora(m.orqagaQayt) : m.orqagaQayt()));
    B.onClick(bosildi);
    B.show();
  } catch {}
}

export function tebranish(tur = 'light') {
  try {
    WA?.HapticFeedback?.impactOccurred(tur);
  } catch {}
}

/** Tashqi havola: Telegram ichida — Telegram brauzeri, aks holda yangi oyna. */
export function tashqiOch(url) {
  if (WA && /^https:\/\/t\.me\//.test(url)) return WA.openTelegramLink(url);
  if (WA) return WA.openLink(url);
  window.open(url, '_blank', 'noopener');
}

/** Mini ilovani yopish (13.12: to'lov havolasi botga yuborilgach). */
export const ilovaniYop = () => WA?.close?.();
