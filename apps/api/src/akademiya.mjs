// Akademiya (REJA-N1-PLATFORMA 3-bo'lim): amaliy kurslar. Yangi jadval yo'q — kontent kv da, skript bilan yuklanadi
// (scripts/akademiya_import.mjs), shuning uchun yangi kurs deploysiz qo'shiladi. Rasmlar — Pages: /akademiya/<kod>/*.svg.
//   ak_list            [{kod, nom, ...}]                 — katalog
//   ak_c_<kod>         {kod, nom, modullar:[{..., darslar:[{id, nom, daqiqa}]}], yakuniy_test}
//   ak_l_<kod>_<id>    {id, nom, kirish, bolimlar, namuna, test, ...}  — dars to'liq matni
import { FREE_KURS, akFreeLesson } from './akkurs.mjs';
const ID = /^[a-z0-9-]{1,40}$/;

export async function akademiya(S, kod, dars, open = false) {
  // open — sotib olgan foydalanuvchi (web.ak.dars)
  if (!kod) {
    const L = await S.get('ak_list');
    return L ? { ok: 1, kurslar: L } : { err: 'nf' };
  } // bo'sh javob keshlanmasin
  if (!ID.test(kod) || (dars && !ID.test(dars))) return { err: 'id' };
  const v = await S.get(dars ? 'ak_l_' + kod + '_' + dars : 'ak_c_' + kod);
  if (!v) return { err: 'nf' };
  if (!open && dars && !akFreeLesson(kod, v)) return { err: 'lock' }; // 10.11: 1-moduldan keyingi darslar — faqat sotib olganga
  if (!open && !dars && v.yakuniy_test && !FREE_KURS.has(kod)) {
    const { yakuniy_test: t, ...rest } = v;
    return { ok: 1, kurs: { ...rest, test_yopiq: Array.isArray(t) ? t.length : t.savollar?.length || 1 } };
  } // javoblar (o[0]) ochiq GET da berilmaydi
  return dars ? { ok: 1, dars: v } : { ok: 1, kurs: v };
}
