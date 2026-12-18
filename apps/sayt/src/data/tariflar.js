// P3 (16.12): tarif matnlari bitta joyda — bosh sahifadagi narx bloki Tariflar sahifasidan farq qilib qolmasin.
/** p — statistika().p: { m (Premium oylik), y (yillik), v (VIP oylik) }, so'mda. */
export const tariflar = (p = {}) => [
  { nom: 'Bepul', narx: null, L: ['Barcha fanlar va mavzular', "O'yinlar va mashqlar", 'Kunlik test'] },
  { nom: 'Premium', narx: p.m, yil: p.y, L: ['AI ustoz va AI generator', 'Cheksiz sinov imtihonlari', 'Batafsil statistika'] },
  { nom: 'VIP', narx: p.v, L: ['Premiumdagi hammasi', 'Ustoz bilan guruh darslari', 'Shaxsiy reja va ustoz nazorati'] }, // 18.12: shartsiz «Natija kafolati» o'rniga (8-karta)
];
