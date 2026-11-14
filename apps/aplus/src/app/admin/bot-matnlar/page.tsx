import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { botTexts } from "@/lib/bot-texts-server";
import { PageHead } from "../_ui/blocks";
import { BotTextsForm } from "./form";

export const metadata: Metadata = { title: "Admin · Bot matnlari" };

export default async function BotTextsPage() {
  await requireRole("admin");
  return (
    <div className="space-y-4">
      <PageHead title="Bot matnlari" sub="Salom va kunlik eslatmalarni o‘zingiz yozing. Tugmalar o‘zgarmaydi." />
      <BotTextsForm values={await botTexts()} />
    </div>
  );
}
