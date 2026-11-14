import Link from "next/link";

/** A+ belgisi: to'q ko'k maydonda yulduzli A va oltin tarozi (brend v5, ChatGPT chizgan emblema). */
export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo/belgi.png" width={size} height={size} alt="" aria-hidden className={className} />;
}

/** Logotip: emblema + "A+ Huquq". `tone` — qaysi fonda turishi: light = to'q fon (oq yozuv), dark = oq fon (to'q yozuv). */
export function Logo({ href = "/", tone = "light" }: { href?: string; tone?: "light" | "dark" }) {
  const cls = "h-10 w-auto lg:h-11";
  return (
    <Link href={href} className="flex items-center" aria-label="A+ Huquq — bosh sahifa">
      {tone === "light" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/logo/logo-toq.png" alt="A+ Huquq" width={374} height={120} className={cls} />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo/logo-oq.png" alt="A+ Huquq" width={374} height={120} className={`${cls} dark:hidden`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo/logo-toq.png" alt="" aria-hidden width={374} height={120} className={`${cls} hidden dark:block`} />
        </>
      )}
    </Link>
  );
}
