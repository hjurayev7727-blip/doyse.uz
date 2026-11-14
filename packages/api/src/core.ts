import { z } from "zod";

// Butun ekotizimda foydalanuvchi kaliti — Telegram ID (07.10 va 03.11 qarorlari).
export const TelegramId = z.int().positive();
export type TelegramId = z.infer<typeof TelegramId>;

// doyse.uz rollari (10.11, 24-poll).
export const Rol = z.enum(["abituriyent", "talaba", "ustoz", "ekspert"]);
export type Rol = z.infer<typeof Rol>;

// Narx darajalari (rol bo'yicha emas): Bepul / Premium / VIP.
export const Tarif = z.enum(["bepul", "premium", "vip"]);
export type Tarif = z.infer<typeof Tarif>;
