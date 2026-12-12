// 12.12 (Sultan: «chat yangilanmagan»): Telegram mini app va ochiq tablar sahifani qayta yuklamaydi — yangi versiya chiqsa ham eski kod
// ishlayveradi. Har 2 daqiqada va ilovaga qaytilganda index.html dagi asosiy skript nomi solishtiriladi; farq bo'lsa,
// keyingi o'tishda (yoki ilova fonda bo'lsa — darhol qaytganda) sahifa yangi versiya bilan qayta yuklanadi.
const joriy = () => document.querySelector('script[type=module][src*="/assets/main-"]')?.getAttribute('src')?.split('/').pop() || '';
let eski = false,
  oxirgi = 0;
async function tekshir() {
  if (eski || Date.now() - oxirgi < 60e3 || !joriy()) return eski;
  oxirgi = Date.now();
  try {
    const t = await (await fetch('/?v=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })).text();
    const m = t.match(/\/assets\/(main-[\w-]+\.js)/);
    if (m && m[1] !== joriy()) eski = true;
  } catch {}
  return eski;
}
/** Router o'tishida chaqiriladi: yangi versiya bo'lsa — true (sahifa to'liq yuklanadi). */
export function yangiVersiyaBormi(url) {
  if (!eski) return false;
  location.assign(url);
  return true;
}
export function yangilikKuzat() {
  setInterval(tekshir, 120e3);
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && (await tekshir()) && !document.documentElement.classList.contains('toliq-ekran')) location.reload();
  });
  setTimeout(tekshir, 15e3);
}
