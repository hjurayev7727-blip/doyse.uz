// Faqat ishlab chiqish va o'lchov uchun: v6g ekranlari sun'iy ma'lumot bilan (login va prod bazasiz).
// /dev/v6/bosh, bosh-bosh, yuklanish, tayyorlov, mashq-togri, mashq-xato, natija, aplus, liga, premium, dars, profil, nishon, admin-elonlar, admin-yangi
// Production'da yopiq; lokal o'lchov uchun DEV_PREVIEW=1 bilan ochiladi.
import { notFound } from "next/navigation";
import { DevShell } from "../shell";
import { SCREENS } from "../screens";

export default async function DevV6({ params }: { params: Promise<{ ekran: string }> }) {
  if (process.env.NODE_ENV === "production" && process.env.DEV_PREVIEW !== "1") notFound();
  const { ekran } = await params;
  const s = SCREENS[ekran];
  if (!s) notFound();
  return <DevShell tab={s.tab} bare={s.bare}>{s.render()}</DevShell>;
}
