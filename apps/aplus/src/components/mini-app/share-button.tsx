"use client";
// «Ulashish»: Telegram kontaktlar oynasi va tayyor kartochka (WebApp.shareMessage, Bot API 8.0+).
// Eski mijozlarda — inline rejim (switchInlineQuery), aks holda t.me/share/url; brauzerda — navigator.share yoki yangi oyna.
import { Share2 } from "lucide-react";
import { useState, useTransition } from "react";
import { prepareShare, type ShareKind } from "@/app/app/share-actions";
import { haptic } from "@/lib/haptic";
import { pickShareRoute } from "@/lib/miniapp";
import { getWebApp } from "./webapp";

const tgShareUrl = (link: string, text: string) => `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;

export function ShareButton({ kind, refId, label, className = "btn-ghost w-full" }: { kind: ShareKind; refId?: string | number; label: string; className?: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={`${className} inline-flex items-center justify-center gap-2 disabled:opacity-60`}
        disabled={pending}
        onClick={() => {
          haptic.tap();
          start(async () => {
            setErr(null);
            const r = await prepareShare(kind, refId).catch(() => null);
            if (!r?.ok) {
              haptic.error();
              setErr(r?.message ?? "Ulashib bo‘lmadi. Qayta urinib ko‘ring.");
              return;
            }
            const { preparedId, link, text, inlineQuery } = r.data;
            const app = getWebApp();
            const route = pickShareRoute({ app, preparedId, inline: inlineQuery !== null, hasNavigatorShare: typeof navigator !== "undefined" && Boolean(navigator.share) });
            try {
              if (route === "shareMessage" && app?.shareMessage && preparedId) return app.shareMessage(preparedId, (sent) => { if (sent) haptic.success(); });
              if (route === "inline" && app?.switchInlineQuery) return app.switchInlineQuery(inlineQuery ?? "", ["users", "groups"]);
              if (route === "telegramLink" && app?.openTelegramLink) return app.openTelegramLink(tgShareUrl(link, text));
            } catch {
              // eski mijoz — quyidagi oddiy yo‘l
            }
            if (route === "native") {
              await navigator.share({ text, url: link }).catch(() => undefined);
              return;
            }
            window.open(tgShareUrl(link, text), "_blank", "noopener,noreferrer");
          });
        }}
      >
        <Share2 size={17} aria-hidden /> {pending ? "Tayyorlanmoqda…" : label}
      </button>
      {err && <p role="alert" className="rounded-xl bg-no-soft px-4 py-2.5 text-sm font-semibold text-no">{err}</p>}
    </div>
  );
}
