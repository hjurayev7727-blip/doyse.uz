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
print('✅ patch: package.json, next.config.ts, api/doyse (route, play, oyin, dars), aplus-ustiga, ranglar, iOS 27 shisha')
