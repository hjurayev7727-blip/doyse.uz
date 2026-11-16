import { notFound } from "next/navigation";

/** /dev — faqat lokal namunalar: prodda butun bo'lim 404 (har sahifadagi tekshiruvga qo'shimcha, yangi sahifa unutilmasin) */
export default function DevLayout({ children }: LayoutProps<"/dev">) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
