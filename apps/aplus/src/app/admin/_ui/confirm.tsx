"use client";
import type { ReactNode } from "react";
import { ConfirmButton as Shared } from "@/components/confirm";

/** Xavfli amal tugmasi: tasdiq oynasi (savol + fe'lli tugma) — tasdiqlanmasa forma yuborilmaydi */
export function ConfirmButton({ message, yes, className, children, name, value }: { message: string; yes: string; className?: string; children: ReactNode; name?: string; value?: string }) {
  return <Shared ask={{ text: message, yes, danger: /no!/.test(className ?? "") }} className={className} name={name} value={value}>{children}</Shared>;
}
