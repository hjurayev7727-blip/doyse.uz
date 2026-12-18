// Telegram Mini App moslashuvi (K4): bitta kod — Telegram ichida ochilganda Telegram temasi, orqaga tugmasi va initData bilan kirish.
// Telegram SDK faqat Telegram ichida yuklanadi (oddiy brauzerda hech narsa yuklanmaydi).

let WA = null;

/** Telegram ichidami? (URL dagi tgWebAppData yoki Telegram WebView belgisi) */
export function telegramdami() {
  return /tgWebAppData|tgWebAppPlatform/.test(location.hash + location.search) || !!window.Telegram?.WebApp?.initData;
}

export async function tgBoshlash() {
  if (!telegramdami()) return null;
  if (!window.Telegram?.WebApp) {
    await new Promise(ok => {
      const s = document.createElement('script');
      s.src = 'https://telegram.org/js/telegram-web-app.js?59';
      s.onload = s.onerror = ok;
      document.head.append(s);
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
  temaQo();
  WA.onEvent?.('themeChanged', temaQo);
  return WA;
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
