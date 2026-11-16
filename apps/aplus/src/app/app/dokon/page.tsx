// Tanga do'koni (v8 2-bosqich): DOYSE hamyoni — balans, muzlatgich, ramka, qalpoq, fon; bepul tarifda yopiq sinov varianti (200 tanga).
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { ConfirmForm } from "@/components/confirm";
import { COIN_PRICE, DOYSE_BOT, isWallet, SHOP_IDS, walletOf, WALLET_ERR } from "@/lib/doyse-wallet";
import { startAppLink } from "@/lib/telegram";
import { buyShop, unlockVariant } from "../v8-actions";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Tanga do‘koni" };

const OK: Record<string, string> = { fz: "❄️ Muzlatgich qo‘shildi", hat: "🎩 Doysecha qalpoqda!", fr_oltin: "🖼️ Oltin ramka sizniki", bg: "🪪 Guvohnoma foni sizniki", variant: "📝 Variant ochildi — Tayyorlovda" };

export default async function Dokon({ searchParams }: PageProps<"/app/dokon">) {
  const { supabase, profile } = await requireUser();
  const sp = await searchParams;
  const variant = Number(sp.variant) || null;
  const [w, { data: premium }] = await Promise.all([walletOf(profile.telegram_id, true), supabase.rpc("is_premium")]);
  // bitta sahifa ko'rinishi — bitta xarid kaliti (ikki marta bosilsa DOYSE ikkinchisini yechmaydi)
  const buyKey = crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  const err = typeof sp.xato === "string" ? WALLET_ERR[sp.xato] ?? "Bajarib bo‘lmadi." : null;
  return (
    <div className="mx-auto max-w-lg">
      <div className="P" data-lg="off">
        <div className="row"><b className="fd" style={{ fontSize: 22, flex: 1 }}>Tanga do‘koni</b>{isWallet(w) && <span className="pill"><Ico e="🪙" /> {w.coin}</span>}</div>
        <p className="sm" style={{ margin: 0 }}>Tanga bitta — DOYSE va A+ uchun umumiy. Har to‘g‘ri javob, duel g‘alabasi va musobaqa tanga beradi.</p>
        {typeof sp.ok === "string" && OK[sp.ok] && <p className="notice ok" role="status">{OK[sp.ok]}</p>}
        {err && <p className="notice err" role="alert">{err}</p>}
        {variant && !premium && (
          <div className="cd" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <b className="fd" style={{ fontSize: 17 }}>{variant}-variant yopiq</b>
            <span className="sm">Bepul tarifda 1-variant ochiq. Qolganini tanga bilan bittalab yoki Premium bilan hammasini oching.</span>
            {sp.ok !== "variant" && <ConfirmForm action={unlockVariant} ask={{ text: `${variant}-variant ${COIN_PRICE.variant} tangaga ochilsinmi?`, yes: "Ochish" }}><input type="hidden" name="variant" value={variant} /><button className="pbtn yl"><Ico e="🪙" /> {COIN_PRICE.variant} ga ochish</button></ConfirmForm>}
            <Link className="pbtn wh lg-b" href="/app/premium?from=variant"><Ico e="⭐" /> Hammasi — Premium</Link>
          </div>
        )}
        {!isWallet(w) ? (
          <>
            <div className="lk"><span aria-hidden><Ico e="🪙" /></span><span><b>Do‘kon hozir ochilmadi</b>{WALLET_ERR[w.err] ?? "Birozdan keyin urinib ko‘ring."}</span></div>
            {w.err === "nopk" && <a className="pbtn yl" href={startAppLink(DOYSE_BOT)} target="_blank" rel="noreferrer">DOYSE botini ochish</a>}
          </>
        ) : (
          (w.shop ?? []).filter((it) => (SHOP_IDS as readonly string[]).includes(it.id)).map((it) => {
            const own = it.cos ? w.own.includes(it.id) : false;
            const full = !it.cos && it.id === "fz" && w.fz >= (it.max || 1);
            return (
              <ConfirmForm key={it.id} action={buyShop} ask={{ text: `«${it.n}» ${it.p} tangaga olinsinmi?`, yes: "Sotib olish" }}>
                <input type="hidden" name="id" value={it.id} />
                <input type="hidden" name="k" value={buyKey} />
                <button className="cd row" style={{ width: "100%", textAlign: "left" }} disabled={own || full || w.coin < it.p}>
                  <span className="ic y" aria-hidden>{it.ic}</span>
                  <span className="tx"><b>{it.n}</b><span className="sm">{it.d}{it.id === "fz" ? ` · sizda ${w.fz} ta` : ""}</span></span>
                  <span className="pill">{own ? "✅ sizda" : full ? "to‘la" : `🪙 ${it.p}`}</span>
                </button>
              </ConfirmForm>
            );
          })
        )}
        <Link className="pbtn wh lg-b" href="/app/profil">Profilga qaytish</Link>
      </div>
    </div>
  );
}
