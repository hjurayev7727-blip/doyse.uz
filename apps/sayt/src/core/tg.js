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
  document.documentElement.dataset.tema = WA.colorScheme === 'dark' ? 'tun' : 'kun';
  try {
    const fon = getComputedStyle(document.documentElement).getPropertyValue('--fon').trim();
    WA.setHeaderColor?.(fon);
    WA.setBackgroundColor?.(fon);
    WA.setBottomBarColor?.(fon);
  } catch {}
}

export const initData = () => WA?.initData || '';

/** Telegram'ning tepadagi «Orqaga» tugmasi: ichki sahifalarda ko'rinadi. */
export function orqagaTugma(korinsin, bosilganda) {
  const B = WA?.BackButton;
  if (!B) return;
  B.offClick?.(orqagaTugma._f || (() => {}));
  if (korinsin) {
    orqagaTugma._f = bosilganda;
    B.onClick(bosilganda);
    B.show();
  } else B.hide();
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
