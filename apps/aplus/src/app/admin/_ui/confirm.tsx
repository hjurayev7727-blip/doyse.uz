"use client";
import type { ReactNode } from "react";

/** Xavfli amal tugmasi: «Rostdan ham?» oynasi tasdiqlanmasa forma yuborilmaydi */
export function ConfirmButton({ message, className, children, name, value }: { message: string; className?: string; children: ReactNode; name?: string; value?: string }) {
  return (
    <button name={name} value={value} className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
