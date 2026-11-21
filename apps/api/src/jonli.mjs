// Jonli xona yordamchilari (bazasiz sof mantiq): so'z kaliti, xona ochiqligi, 100 ballik baho. 14.11: rejimli xonalar (Oltin ovi, Poyga, Sud zali, Omon qolish)
// olib tashlandi — ularning o'rnida zanjir xonasi (zanjir.mjs). Savol-javob xonasi qoidalari — shoh.mjs; saqlash va amallar — sayt3.mjs.
export const wkey = w =>
  String(w ?? '')
    .slice(0, 24)
    .replace(/\s+/g, '')
    .toUpperCase()
    .replace(/[ʻʼ’‘`´]/g, "'"); // so'z javobi: registr va apostrof turi farq qilmasin

// xona hali ochiqmi (t — hozirgi vaqt): 3 soatdan eski yoki harakatsiz qolgan savol-javob xonasi — yopiq
export const IDLE = 600e3; // 12.11 28-poll: savol-javob xonasi 10 daqiqa harakatsiz qolsa — o'zi yopiladi
export const idle = (R, t) => !!R && !R.mode && (R.ph === 'q' || R.ph === 'rev') && t - R.ts > IDLE;
export const liveOpen = (R, t) => !!R && R.ph !== 'end' && t - R.ts < 3 * 3600e3 && !idle(R, t);

// jurnal bahosi to'liq bo'lishi uchun kamida shuncha savolga javob kerak (12.11 28-poll)
export const MIN_Q = 15;
// 100 ballik jurnal bahosi: to'g'ri javoblar ulushi × qatnashish (kamida need ta savolga javob bergan — to'liq)
export const score100 = (ok, answered, need = MIN_Q) =>
  answered > 0 ? Math.round(100 * (ok / answered) * Math.min(1, answered / need)) : 0;
