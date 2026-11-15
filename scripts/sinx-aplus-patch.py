"""Eski A+ papkasidan olingan nusxani monorepoga moslaydi (scripts/sinx-aplus.sh chaqiradi).
Kirish: T — aplus-yagona nusxasi (git archive). Har o'zgarish assert bilan: manba o'zgarib, joy topilmasa — jim o'tmaydi, to'xtaydi.
Monorepoda yozilgan yangi fayllar (testlar) scripts/aplus-ustiga/ da turadi va shu yerdan ustiga ko'chiriladi."""
import json, pathlib, shutil, sys

T, ROOT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])

def rep(p, old, new, n=1):
    p = T / p; t = p.read_text()
    assert t.count(old) == n, f"{p.relative_to(T)}: {t.count(old)} ta topildi, {n} kutilgan: {old[:60]}"
    p.write_text(t.replace(old, new))

# ---------- 1) paket: nom, umumiy paket, test = vitest + tsc ----------
p = T / 'package.json'; pk = json.loads(p.read_text())
assert pk['name'] == 'aplus-huquq', pk['name']
pk['name'] = '@doyse/aplus'
pk['dependencies']['@doyse/api'] = '*'
assert pk['scripts']['test'] == 'vitest run' and pk['scripts']['build'] == 'next build'
# `next typegen` — sahifa turlari (.next/types), tsc ularga tayanadi (eski repo CI dagi tartib)
pk['scripts']['test'] = 'vitest run && next typegen && tsc --noEmit'
# next build turbo'dan tashqarida: sandbox/CI da Google Fonts yuklanmaydi; qo'lda: npm run build:next -w @doyse/aplus
pk['scripts']['build:next'] = pk['scripts'].pop('build')
p.write_text(json.dumps(pk, indent=2, ensure_ascii=False) + '\n')

# @doyse/api — TS manba (yig'ilmagan): Next uni o'zi transpile qiladi
rep('next.config.ts', "const nextConfig: NextConfig = {\n",
    "const nextConfig: NextConfig = {\n  // monorepo: umumiy sxemalar TS manba ko'rinishida (packages/api)\n  transpilePackages: [\"@doyse/api\"],\n")

# ---------- 2) DOYSE kanali: amallar va so'rov shakli @doyse/api dan ----------
R = 'src/app/api/doyse/route.ts'
rep(R, 'import { NextResponse, type NextRequest } from "next/server";\n',
    'import { NextResponse, type NextRequest } from "next/server";\nimport { AplusRequest } from "@doyse/api";\n')
rep(R, '''  const me = await userOf(tg, String(b.name ?? "").slice(0, 80));''',
    '''  // so'rov shakli DOYSE bilan umumiy (packages/api): ro'yxatda yo'q amal — profil yaratilmasdan "action"
  const req = AplusRequest.safeParse({ tg, name: String(b.name ?? "").slice(0, 80), a: b.a, doyse_premium: b.doyse_premium === true });
  if (!req.success) return bad(req.error.issues.some((i) => i.path[0] === "tg") ? "tg" : "action");
  const { a } = req.data;
  const me = await userOf(tg, req.data.name);''')
rep(R, 'const premium = ownPremium || b.doyse_premium === true;', 'const premium = ownPremium || req.data.doyse_premium;')
rep(R, '  switch (String(b.a)) {', '  switch (a) {')
rep(R, '      const a = String(b.a);\n', '')
for f in ['play', 'oyin', 'dars']:
    p = f'src/app/api/doyse/{f}.ts'
    rep(p, 'import "server-only";\n', 'import "server-only";\nimport type { AplusAction } from "@doyse/api";\n')
    rep(p, f'export async function {f}Action(a: string,', f'export async function {f}Action(a: AplusAction,')

# ---------- 3) monorepo qo'shimchalari (yangi testlar) ----------
U = ROOT / 'scripts/aplus-ustiga'
for s in sorted(U.rglob('*')):
    if s.is_file():
        d = T / s.relative_to(U); assert not d.exists(), f"{d.relative_to(T)} manbada paydo bo'ldi — ustiga yozilmaydi, ko'chirishni hal qiling"
        d.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(s, d)
# ---------- 4) ranglar (15.11, egasi qarori): ko'k yo'q — ko'k tusli har rang shu yorqinlikdagi iliq kulrang/qoraga (scripts/ranglar.py) ----------
sys.path.insert(0, str(ROOT / 'scripts')); import ranglar
for p in ranglar.fayllar([T / 'src', T / 'public', T / 'tests']):   # tests ham — kutilgan ranglar manba bilan bir xil o'zgarsin
    t = p.read_text(errors='surrogateescape'); n = ranglar.qayta(t)
    if n != t: p.write_text(n, errors='surrogateescape')
# ---------- 5) iOS 27 / Liquid Glass (15.11, egasi): DOYSE bilan bitta tizim — packages/ui/glass.css+js, faqat yorug' tema, DOYSE palitrasi ----------
L = 'src/app/layout.tsx'
rep(L, 'import "./globals.css";\n', 'import "./globals.css";\nimport "./doyse-ios27.css";\nimport "../../../../packages/ui/glass.css";\n')
rep(L, 'import { LiveMotion } from "@/components/v6/motion";\n', 'import { LiveMotion } from "@/components/v6/motion";\nimport { DoyseGlass } from "@/components/doyse-glass";\n')
rep(L, '        <LiveMotion />\n', '        <LiveMotion />\n        <DoyseGlass />\n')
# kirish tugmasi: Telegram ko'ki kulrangga aylangach, shisha qatlami ostida oq matn o'qilmay qoldi — asosiy rang (sariq fon, qora matn)
rep('src/components/telegram-bot-login.tsx', 'bg-[#A5A198] text-white hover:bg-[#99948A]', 'bg-[#F5B400] text-[#111111] hover:bg-[#E0A500]')
# kanal kartasi belgisi va tugmasi: xuddi shu sabab (kulrang fonda oq) — sariq fon, qora matn, oltin soya
rep('src/app/v6.css', 'background:#99948A;color:#fff', 'background:#F5B400;color:#111111')
rep('src/app/kristall.css', 'background:#99948A;color:#fff', 'background:#F5B400;color:#111111', 2)
rep('src/app/kristall.css', '#767167', '#B88700', 4)
rep('src/components/telegram-init.tsx', 'const scheme = app.colorScheme === "dark" ? "dark" : "light";', 'const scheme = "light" as const;   // 15.11 (egasi): faqat yorug\' tema (Telegram qorong\'i bo\'lsa ham)')
# ---------- 6) Yagona DOYSE brendi (15.11 kech, egasi): A'lobek va A+ logolari o'rniga Doysecha va sariq papka ----------
# Mavjud fayllarni ALMASHTIRISH: scripts/aplus-ustiga-almash/ (aplus-ustiga faqat yangi fayl qo'shadi). Manbada fayl yo'qolsa — to'xtaydi.
A = ROOT / 'scripts/aplus-ustiga-almash'
for s in sorted(A.rglob('*')):
    if s.is_file():
        d = T / s.relative_to(A); assert d.exists(), f"{d.relative_to(T)} manbada yo'q — almashtiriladigan fayl topilmadi"
        shutil.copy2(s, d)
# yuqori panel: A'lobek ikonkasi + «Huquq» → papka + «Doyse» (DOYSE Mini App sarlavhasi kabi)
P = 'src/components/v6/top.tsx'
rep(P, 'import { setScript } from "@/app/app/profil/actions";\n', 'import { setScript } from "@/app/app/profil/actions";\nimport { DoyseFolder } from "@/components/logo";\n')
rep(P, 'aria-label="A+ Huquq — bosh sahifa"', 'aria-label="DOYSE — bosh sahifa"')
rep(P, '        {/* eslint-disable-next-line @next/next/no-img-element */}\n', '', 3)
rep(P, '        <img className="hd-ic" src="/brand/v6/icon.svg" alt="" width={34} height={34} />\n', '        <DoyseFolder size={32} />\n')
rep(P, '        <img className="hd-w wm-l" src="/brand/v6/huquq.svg" alt="Huquq" width={89} height={21} />\n', '        <b className="hd-n">Doyse</b>\n')
rep(P, '        <img className="hd-w wm-d" src="/brand/v6/huquq-toq.svg" alt="" aria-hidden width={89} height={21} />\n', '')
# pastki tab-bar: markaziy «A+» → «DOYSE», belgi — chiziqli papka (yo'l /app/aplus o'zgarmaydi)
P = 'src/components/app-nav.tsx'
rep(P, '{ href: "/app/aplus", label: "A+", icon: Sparkles }', '{ href: "/app/aplus", label: "DOYSE", icon: Sparkles }')
rep(P, '<span className="aplus">A+</span>', '<svg className="ic" viewBox="0 0 24 24" aria-hidden><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 11h18" /></svg>')
rep('src/app/app/aplus/page.tsx', 'export const metadata: Metadata = { title: "A+" };', 'export const metadata: Metadata = { title: { absolute: "DOYSE" } };')
# nomlar: sarlavha, manifest, OG (mahsulot nomi sifatidagi «A+» — tarif, daraja, guruh — o'zgarmaydi)
rep(L, 'applicationName: "A+ Huquq"', 'applicationName: "DOYSE"')
rep(L, 'appleWebApp: { capable: true, title: "A+ Huquq"', 'appleWebApp: { capable: true, title: "DOYSE"')
rep(L, 'title: { default: "A+ Huquq — milliy sertifikatga tayyorgarlik", template: "%s · A+ Huquq" }', 'title: { default: "DOYSE — huquqdan milliy sertifikatga tayyorgarlik", template: "%s · DOYSE" }')
rep(L, 'siteName: "A+ Huquq"', 'siteName: "DOYSE"')
rep(L, '''images: [{ url: "/logo/og.jpg", width: 1200, height: 630, alt: "A+ Huquq — milliy sertifikatdan A+ sari ishonchli yo'l" }]''', 'images: [{ url: "/doyse/og.jpg", width: 1600, height: 900, alt: "DOYSE — huquqdan milliy sertifikatga tayyorgarlik" }]')
rep(L, 'images: ["/logo/og.jpg"]', 'images: ["/doyse/og.jpg"]')
P = 'src/app/manifest.ts'
rep(P, 'name: "A+ Huquq — milliy sertifikatga tayyorgarlik"', 'name: "DOYSE — huquqdan milliy sertifikatga tayyorgarlik"')
rep(P, 'short_name: "A+ Huquq"', 'short_name: "DOYSE"')
rep(P, 'theme_color: "#706c62"', 'theme_color: "#F6F5F2"')
rep(P, '"/brand/v6/icon-192.png"', '"/doyse/icon-192.png"')
rep(P, '"/brand/v6/icon-512.png"', '"/doyse/icon-512.png"')
rep(P, '{ src: "/brand/v6/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }', '{ src: "/doyse/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }')
rep('public/sw.js', '"/icons/icon-192.png", "/icons/icon-512.png"', '"/doyse/icon-192.png", "/doyse/icon-512.png"')
# tanishtiruv («xush»): A+ logotipi va emblema → papka + «Doyse» va Doysecha
P = 'src/app/app/xush/welcome.tsx'
rep(P, 'import { haptic } from "@/lib/haptic";\n', 'import { haptic } from "@/lib/haptic";\nimport { DoyseFolder } from "@/components/logo";\nimport { Alobek } from "@/components/v6/alobek";\n')
rep(P, '          {/* eslint-disable-next-line @next/next/no-img-element */}\n          <img src="/logo/logo-toq.png" alt="A+ Huquq" width={374} height={120} className="h-8 w-auto" />\n', '          <span className="flex items-center gap-2 text-white"><DoyseFolder size={30} /><b className="text-[22px] leading-none font-extrabold tracking-tight">Doyse</b></span>\n')
rep(P, '              {/* eslint-disable-next-line @next/next/no-img-element */}\n              <img src="/logo/emblem.png" alt="" className="onb-emblem" />\n', '              <Alobek mood="proud" calm className="onb-emblem" />\n')
# maskot nomi (ilova ichidagi matn; bot matnlari — egasi tasdig'idan keyin)
P = 'src/app/app/bosh-view.tsx'
rep(P, '<Alobek label="A’lobek" />', '<Alobek label="Doysecha" />')
rep(P, '<b>Salom! Men — A’lobek</b>', '<b>Salom! Men — Doysecha</b>')
# musobaqa natijasi kartasi (ulashiladigan rasm): brend yozuvi
P = 'src/app/karta/[id]/route.tsx'
rep(P, 'const sansText = `A+ Huquq ', 'const sansText = `DOYSE ')
rep(P, '<div style={{ fontSize: 34, fontWeight: 800 }}>A+ Huquq</div>', '<div style={{ fontSize: 34, fontWeight: 800 }}>DOYSE</div>')
print('✅ patch: package.json, next.config.ts, api/doyse (route, play, oyin, dars), aplus-ustiga, ranglar, iOS 27 shisha, DOYSE brendi')
