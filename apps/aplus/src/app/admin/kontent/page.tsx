import type { Metadata } from "next";
import { Hub } from "../_ui/hub";

export const metadata: Metadata = { title: "Admin · Kontent" };
export default function AdminContent() {
  return <Hub tab="kontent" sub="Savollar sifati va manbalar" />;
}
