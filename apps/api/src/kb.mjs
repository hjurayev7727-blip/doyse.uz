// Kunlik mukofot (13.11, 16-poll): sof mantiq, importsiz — node --import ./test/_cfstub.mjs test/kb.unit.mjs
export const KB = [1, 2, 3, 4, 5, 6, 7]; // k-kun = k tanga
export const kbStep = (w, day, yday) =>
  w?.kbd === day ? { n: w.kbn || 1, got: 1 } : { n: w?.kbd === yday ? ((w.kbn || 0) % KB.length) + 1 : 1, got: 0 };
