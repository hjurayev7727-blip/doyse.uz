# Admin panelini sinovga chiqarish (admin-sinov.doyse.uz)

Yangi admin panel (`apps/admin`) avval **sinov** manzilida ochiladi: `admin-sinov.doyse.uz`. U sinov serveriga (`doyse-api-sinov`) va sinov bazasiga ulanadi. Prod sayt, prod baza va A+ ga **tegmaydi**.

- A+ ning sinov muhiti 15.11 dan bor: Worker `aplus-sinov` + Supabase loyihasi `aplus-sinov` (ref `rbtpkpkaeoizawopmxey`, bo'sh baza: 104 migratsiya + seed, bitta «Sinov admin» profili). Sinov paneli faqat shunga bog'lanadi; prod A+ ga hech qanday so'rov ketmaydi. Chiqarish tartibi: `sh scripts/deploy-aplus.sh sinovbaza` → sir `SUPABASE_SECRET_KEY` (`--env sinov`) → `sh scripts/deploy-admin.sh sinov`. Bazani yangilash: `sh scripts/aplus-sinov-migrate.sh`. `ilmiy-agent` Supabase loyihasi shu uchun pauza qilingan (bepul tarifda 2 ta loyiha).
- Kirish — Cloudflare Access: faqat egasining emaili. Access'dan o'tmagan so'rovni panel ham, server ham rad etadi.

## (a) Cloudflare Zero Trust: Access ilovasi (bir marta, egasi)

1. dash.cloudflare.com → **Zero Trust** → **Access** → **Applications** → **Add an application** → **Self-hosted**.
2. Application name: `admin-sinov`. Domain: `admin-sinov.doyse.uz` (path bo'sh).
3. Policy: nomi «Faqat egasi», Action **Allow**, Include → **Emails** → egasining emaili. Hozirgi «admin» ilovasidagi bilan bir xil.
4. Saqlang. Ilovani qayta oching → **Overview** (yoki Basic information) → **Application Audience (AUD) Tag** — 64 belgili qatorni nusxalang.
5. Jamoa domeni: Zero Trust → **Settings** → **Custom pages** (yoki Team domain) → `<jamoa>.cloudflareaccess.com`.

Access ilovasini deploydan **oldin** yarating. Panel Access JWT'siz baribir hech kimni kiritmaydi («Ruxsat yo'q»), lekin tartib shunday to'g'ri.

## (b) `scripts/sinov.env` ga qo'shiladigan qatorlar

Bu fayl gitga kirmaydi (`.gitignore`). Namuna: `scripts/sinov.env.namuna`.

```
ACCESS_TEAM_DOMAIN=<jamoa>.cloudflareaccess.com
SINOV_ACCESS_AUD=<(a) 4-qadamdagi AUD tegi>
SINOV_ADMIN_EMAILS=<egasining emaili>=1912830573
```

`SINOV_ADMIN_EMAILS` — `email=TelegramID`, bir nechta bo'lsa vergul bilan. Telegram ID `SAYT_ADMINS` da bo'lishi shart.

Prod uchun keyinroq shu faylga yana 2 qator qo'shiladi: `PROD_ACCESS_AUD` (prod «admin» ilovasining AUD tegi) va `PROD_ADMIN_EMAILS`.

**Diqqat:** shu 3 qatorsiz `sh scripts/deploy-doyse.sh sinov` ham to'xtaydi. Sabab: `sinov-config.py` ularni `doyse-api-sinov` ga yozadi va bo'lmasa aniq xabar bilan to'xtaydi.

## (c) Buyruqlar tartibi (main da, toza papka)

```bash
sh scripts/deploy-doyse.sh sinov
```

Birinchi qadam serverni (doyse-api-sinov) Access sozlamalari bilan qayta chiqaradi. Sayt va sinov bazasi odatdagidek yangilanadi.

```bash
QURUQ=1 sh scripts/deploy-admin.sh sinov
```

Ikkinchi qadam hech narsa chiqarmaydi, faqat tekshiradi: sozlama himoyasi, testlar, OpenNext build, `wrangler deploy --dry-run`.

```bash
sh scripts/deploy-admin.sh sinov
```

Uchinchi qadam panelni `admin-sinov.doyse.uz` ga chiqaradi va git tegi `admin-sinov` qo'yiladi. Domen birinchi deployda avtomatik ulanadi (Workers custom domain).

`deploy-admin.sh` nimalarni tekshiradi:
- faqat `main`, toza papka;
- `admin-prod` tegi HEAD ichida (prod chiqqan bo'lsa);
- prod faqat `admin-sinov` tegidagi commit'dan;
- sinov paneli faqat `doyse-api-sinov` ga ulangan: prod `doyse-api` yoki A+ ga bog'lansa rad etadi (`scripts/admin-config.mjs`);
- `sinov.env` qiymatlari to'g'ri formatda;
- maxfiy fayl gitda emas.

Wrangler'ga stdin bo'sh beriladi, shuning uchun u hech qachon savol bermaydi. Savollar faqat skriptning o'zidagi «ha/yo'q».

## (d) Tekshiruv ro'yxati (sinovdan keyin)

- [ ] **Access'siz ochilmaydi:** shaxsiy oynada `https://admin-sinov.doyse.uz` → Cloudflare Access email so'raydi. Boshqa email bilan kirib bo'lmaydi.
- [ ] **Kim kirdi:** egasi bilan kirganda chap pastda email va qizil «SINOV» belgisi chiqadi. Bosh sahifada DOYSE ko'rsatkichlari sinov bazasidan keladi; A+ bloki sinov bazasidan keladi (deyarli bo'sh).
- [ ] **4 bo'lim:** «Foydalanuvchilar va to'lovlar», «Kontent», «Xabarlar va guruhlar», «Statistika va nazorat» ochiladi. Qidiruv va filtr ishlaydi. «Ko'rish» amali, masalan `pn.today` yoki `pay.list`, jadval qaytaradi.
- [ ] **Foydalanuvchini topish:** sinov bazasidagi Telegram ID yoki ism bo'yicha karta chiqadi.
- [ ] **Bitta xavfsiz yozuv amali:** «Matnlar va sozlamalar» → fan nomi (masalan `kh`) → biroz o'zgartirib «Saqlash». Tasdiq oynasida «Hozir / Keyin» chiqadi → «Bajarish».
  - Keyin «Jurnal»da yozuv bo'lishi kerak: email, Telegram ID, oldin/keyin.
  - Oxirida nomni bo'sh qoldirib saqlang — asl nomga qaytadi.
- [ ] **Bot matni:** «Matnlar va sozlamalar» → «Bot matnlarini tahrirlash» → `menu` → o'zgartirib saqlang.
  - `{n}` kabi o'rinbosarni o'chirib saqlab ko'ring — saqlanmasligi va xato sababi chiqishi kerak.
  - Sinov boti jim (MUTE), shuning uchun matn botda ko'rinmaydi. Faqat saqlanishi va jurnal tekshiriladi.
  - Oxirida «Asl holiga qaytarish».
- [ ] **A+ amali:** A+ ko'rish amallari sinov bazasidan javob beradi; yozuv amali tasdiq oynasi bilan o'tadi va jurnalga tushadi. Prod A+ o'zgarmaydi.
- [ ] **Telefon:** menyu ☰ bilan ochiladi, to'lovlar navbati kartochka ko'rinishida.

## (e) Orqaga qaytarish

- **Panelni yopish** (eng tez): Zero Trust → Access → `admin-sinov` ilovasi siyosatini vaqtincha **Block** ga o'zgartiring. Panel va undagi hamma amal yopiladi.
- **Oldingi versiya:** dash.cloudflare.com → Workers → `doyse-admin-sinov` → **Deployments** → oldingisi → **Rollback**. Yoki xatoli commit'ni main da `git revert` qilib, yana `sh scripts/deploy-admin.sh sinov`.
- **Butunlay olib tashlash:** Workers → `doyse-admin-sinov` → Settings → Delete. Custom domain ham o'chadi.
- **Server tomoni:** `doyse-api-sinov` dagi gateway Access qiymatlarisiz hammaga «auth» qaytaradi. Uni o'chirish uchun `sinov.env` dagi 3 qatorni olib tashlab `deploy-doyse.sh sinov` qilish kifoya emas — skript to'xtaydi. Buning o'rniga Workers → doyse-api-sinov → Settings → Variables → `ADMIN_EMAILS` ni bo'shating.
- **Sinov bazasidagi o'zgarishlar** (fan nomi, bot matni) keyingi `deploy-doyse.sh sinov` da prod nusxasi bilan qayta yoziladi.

## (f) Keyin — prod (egasi tasdig'i bilan, alohida)

1. Prod «admin» Access ilovasining AUD tegini oling (Zero Trust → Access → Applications → «admin» → Overview). `scripts/sinov.env` ga 2 qator yozing: `PROD_ACCESS_AUD=<AUD tegi>` va `PROD_ADMIN_EMAILS=<email>=1912830573`.
2. Shu 2 qator bo'lsa, `deploy-doyse.sh prod` va `deploy-aplus.sh prod` Access qiymatlarini (`CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD_ADMIN`, `ADMIN_EMAILS`; A+ ga `SAYT_ADMINS` ham) har deployda `--var` bilan beradi (`scripts/access-prod.sh`). Qatorlar bo'lmasa prod baribir chiqadi, lekin admin gateway yopiq qoladi va skript ogohlantiradi.
3. `sh scripts/deploy-admin.sh prod` — faqat `admin-sinov` tegidagi commit. Worker `doyse-admin` chiqadi, lekin manzilsiz: `workers_dev` o'chiq.
   - A+ prod monorepodan chiqmaguncha (`aplus-prod` tegi yo'q) panel `ADMIN_APLUS_OFF=1` bilan chiqadi: faqat DOYSE, A+ bloklari so'ralmaydi. A+ prod monorepodan chiqqach (docs/APLUS-DEPLOY.md) admin prodni qayta chiqarish kifoya.
4. `admin.doyse.uz` ni Pages `dosye` dan `doyse-admin` Worker'iga o'tkazish — Cloudflare panelida, egasi tasdig'i bilan. `admin.doyse.uz/api*` doyse-api route'ida qoladi; panel `/api` ishlatmaydi.

## (g) Hammasi bittada

```bash
sh scripts/deploy-hammasi.sh
```

Sayt+server, Mini App va admin paneli: uchalasi sinovga → egasi bosib ko'radi → uchalasi prodga. Ikki savol, ichki skriptlar qayta so'ramaydi. Sinovi shu commitda turgan qism qayta chiqarilmaydi. `PROD_*` qatorlari bo'lmasa admin faqat sinovga chiqadi. A+ va GitHub push bu skriptga kirmaydi.

## Lokalda sinalgan / sinalmagan (15.11)

**Sinalgan:**
- `opennextjs-cloudflare build` va `wrangler deploy --dry-run`: prod ham, `--env=sinov` ham. Admin Worker 4.7 MB, gzip bilan 0.99 MB. Bog'lanishlar: sinov → `DOYSE (doyse-api-sinov)` faqat; prod → `doyse-api` + `aplus`.
- `QURUQ=1 deploy-admin.sh sinov` to'liq o'tdi. Main tekshiruvi bundan mustasno, chunki sinov worktree'da qilindi.
- To'xtatish holatlari: prod tegsiz, AUD yo'q, sinov prod `doyse-api` ga bog'langan, main emas.
- `sinov-config.py`: qiymatlar to'g'ri bo'lsa `.wrangler.sinov.toml` ga yoziladi, yo'q bo'lsa to'xtaydi.
- A+ o'chiq rejimida hech qanday `fetch` yo'q (unit test).
- Next build Google Fonts ishlatmaydi (`next/font` yo'q), shuning uchun sandbox to'sig'i ta'sir qilmadi.

**Sinalmagan** (deploy va Cloudflare kerak):
- haqiqiy Access JWT;
- Service Binding `doyse-admin-sinov → doyse-api-sinov`;
- custom domain'ning birinchi ulanishi;
- `wrangler deploy` ning o'zi (dry-run emas).

Wrangler dry-run ogohlantiradi: «APLUS binding top-level'da bor, env.sinov'da yo'q». Bu ataylab qilingan: sinovda A+ yo'q.
