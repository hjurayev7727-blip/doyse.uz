import type { Metadata } from "next";
import { Hub } from "../_ui/hub";

export const metadata: Metadata = { title: "Admin · Odamlar" };
export default function AdminPeople() {
  return <Hub tab="odamlar" sub="O‘quvchilar, guruhlar va darsga yozilish" />;
}
