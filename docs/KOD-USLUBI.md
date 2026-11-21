# Kod uslubi (apps/web + apps/api)

21.11.2026 (DOY-0017, egasi 8-poll). Bitta sozlama: ildizdagi `biome.json`.

| Qoida | Qiymat |
|---|---|
| Format | 2 bo'shliq, bitta qo'shtirnoq (`'`), nuqta-vergul, qator 120, oxirgi vergul |
| Tekshirish | `npm run stil` (format + lint xatolari; CI da ham yuradi) |
| Formatlash | `npm run format` |
| Lint | Biome `recommended` + `useConst`, `noUnusedImports`; ogohlantirishlar (`==`, optional chain, murakkablik) tarixiy qarz, to'xtatmaydi |

## Formatlanmaydigan fayllar
- Ma'lumot: `apps/api/src/*_data.mjs`, `data*.mjs`, `apps/web/site/i18n.js`, `kz3data.js`, `lib/**`.
- Yig'ilgan: `site/platforma.*`, `mehmon.*`, `ldr.*`, `yukla.*`, `glass.*`, `oyin3core.js`, `oyin3.css`, `doysecha.js`.
- `apps/web/site/oyin.js`: `build_site.py` uni aniq matn bo'yicha kesadi (formatlansa build to'xtaydi).

## Ataylab o'chirilgan qoidalar
- `noControlCharactersInRegex`: kiritishdagi boshqaruv belgilarini tozalash regexlari ataylab.
- `noAssignInExpressions`: `a || (a = x)` lazy-init idiomasi.
- `apps/web/**`: `noUnusedVariables`, `noInnerDeclarations` (fayllar bitta skriptga yig'iladi, nomlar fayllar orasida umumiy), `noImportantStyles`, `noDescendingSpecificity`, `useArrowFunction` (eski qatlamlar; SvelteKit qayta yozish bilan ketadi).

## Eslatma
- Manba matnini regex bilan o'qiydigan testlar (`narx16`, `qoida`) formatga chidamli yozilgan; yangisini yozsangiz `\s*` ishlating.
- Formatlash commiti `.git-blame-ignore-revs` da: `git config blame.ignoreRevsFile .git-blame-ignore-revs`.
