import type { Metadata } from "next";
import { Hub } from "../_ui/hub";

export const metadata: Metadata = { title: "Admin · Yana" };
export default function AdminMore() {
  return <Hub tab="yana" sub="Xabarlar, musobaqalar, jurnal va sozlamalar" />;
}
