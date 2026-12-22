// 21.12 (Sultan, karta «Ha, bepul limit tugaganda»): bepul limit tugagan bo'lsa — natija ekrani ustida to'lov oynasi.
// Natija orqada ko'rinib turadi; oyna yopilsa natija joyida qoladi. Premium/VIP egasiga hech narsa chiqmaydi.
import { api } from '../core/api.js';
import { S, ochiq } from '../core/sessiya.js';
import { tolovOyna, joriyYo } from './tolov-oyna.js';

export function limitOyna(yo = joriyYo(), kechikish = 1200) {
  if (ochiq(yo)) return;
  setTimeout(() => {
    if (!document.querySelector('dialog.to-oyna')) tolovOyna({ yo });
  }, kechikish);
}

/** Mashq natijasidan keyin: umumiy 20 savol kvotasi tugagan bo'lsa — oyna. */
export async function kvotaTugasaOyna(yo) {
  if (ochiq(yo) || !S.stok) return;
  const k = await api('kvota.holat', { stok: S.stok }).catch(() => null);
  if (k?.ok && !k.prem && k.qoldi === 0) limitOyna(yo);
}
