# DIQQAT: doyse.uz/y* — boshqa Worker (doyse_yoqlama) yo'li; sahifa nomi «y» bilan boshlanmasin.
# doyse.uz sayt v2: 5 sahifani site/ ga yozadi (umumiy nav, footer, head). Ishga tushirish: python3 dizayn/sayt-v2/sahifalar.py (worktree ildizidan)
import re, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
SITE = ROOT / 'site'
V = '1'   # sayt.css / sayt.js keshi: fayl o'zgarsa oshir (_headers: *.css, *.js — 1 yil immutable)
APP = 'https://t.me/doyse_uz_bot/app'
BOT = 'https://t.me/doyse_uz_bot'
CH = '<svg><use href="#ch"/></svg>'
KANAL = 'https://t.me/huquq_juraev'
NAV = [('/#/narx', 'Narxlar'), ('/ustozlar', 'Ustozlar'), ('/talabalar', 'Talabalar'), ('/fanlar', 'Fanlar'), ('/savollar', 'Savollar')]

def page(path, title, desc, body):
    nav = ''.join(f'<li><a href="{h}"{" aria-current=page" if h == path else ""}>{t}</a></li>' for h, t in NAV)
    url = 'https://doyse.uz' + ('' if path == '/' else path)
    return f'''<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#041512">
<link rel="canonical" href="{url}">
<link rel="icon" href="/favicon.svg?v=1" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-192.png?v=2">
<link rel="preload" href="/fonts/caslon-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/sayt.css?v={V}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://doyse.uz/sayt/r-hero.jpg">
<meta property="og:locale" content="uz_UZ">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="ch" viewBox="0 0 16 16"><path d="M5.5 2.5 11 8l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol></svg>
<header class="nav"><div class="w">
 <a class="brand" href="/"><img src="/favicon.svg?v=1" alt="" width="26" height="26">DOYSE</a>
 <ul>{nav}</ul>
 <a class="pill" href="{APP}">Ochish</a>
</div></header>
{body.strip()}
<footer><div class="w">{''.join(f'<a href="{h}">{t}</a>' for h, t in NAV)}<a href="{BOT}">Bot</a><a href="{KANAL}">Kanal</a><span>© 2026 DOYSE · huquqiy ta’lim platformasi</span></div></footer>
<script src="/sayt.js?v={V}" defer></script>
</body>
</html>
'''

def phone(inner):
    return f'<div class="plinth tilt"><div class="phone"><div class="ps">{inner}</div></div></div>'

def img(src, alt):
    return f'<img src="/sayt/{src}" alt="{alt}" loading="lazy">'

def end(h, ctas):
    return f'<section class="end c"><div class="w"><h2 class="h2">{h}</h2><div class="ctas">{ctas}</div></div></section>'

NUMS = lambda items: '<div class="nums" hidden>' + ''.join(f'<div hidden><b data-s="{k}"></b><span>{t}</span></div>' for k, t in items) + '</div>'
APP_BTN = f'<a class="pill" href="{APP}">Ilovani ochish</a>'

# ---------- bosh sahifa: tasdiqlangan namuna (dizayn/sayt-v2/index.html) asosida ----------
src = (ROOT / 'dizayn/sayt-v2/index.html').read_text()
home = src.split('<main>', 1)[1].split('<footer>', 1)[0]
home = '<main>' + home
home = home.replace('src="img/', 'src="/sayt/')
home = home.replace('href="https://t.me/doyse_uz_bot?startapp=demo">Ustoz sifatida sinash', 'href="/ustozlar">Ustozlar uchun')
home = home.replace(f'<a class="pill" href="https://t.me/doyse_uz_bot?startapp=demo">Demo xonani ochish</a><a class="lnk" href="#">Ustozlar uchun batafsil', f'<a class="pill" href="{BOT}">Botni ochish</a><a class="lnk" href="/ustozlar">Ustozlar uchun batafsil')
home = home.replace('<a class="lnk" href="#">Talabalar uchun batafsil', '<a class="lnk" href="/talabalar">Talabalar uchun batafsil')
home = home.replace('<h2 class="h2">Keyingi dars <span class="gold">boshqacha</span> o‘tsin.</h2>', '<h2 class="h2">Keyingi dars <span class="gold">boshqacha</span> o‘tsin.</h2>\n ' + NUMS([('talaba', 'talaba'), ('dars', 'jonli dars'), ('javob', 'javob')]))
assert 'startapp=demo' not in home and 'href="#"' not in home, 'bosh sahifada ochiq havola qoldi'

# ---------- /ustozlar ----------
ustoz = f'''
<main>
<section class="ph"><div class="w">
 <span class="k">Ustozlar uchun</span>
 <h1>Dars sizniki.<br><span class="gold">Hisob bizda.</span></h1>
 <p class="sub">Savolni doskaga chiqarasiz, talabalar telefonidan jamoa bo‘lib javob beradi. Ball va davomat jurnalga o‘zi tushadi.</p>
 <div class="ctas"><a class="pill" href="{BOT}">Botni ochish</a><a class="lnk" href="/savollar">Qanday ulanadi {CH}</a></div>
</div></section>
<div class="w">
 <section class="fx"><div><h2>Doska.</h2><p>Kompyuter yoki proyektor faqat ko‘rsatadi. Savolni ochish, pauza va reyting telefoningizda.</p><ul><li>Doskaga QR orqali ulanish</li><li>Jamoalar poygasi jonli ko‘rinadi</li><li>Savoldan keyin izoh va manba</li></ul></div>{phone(img('u-pult.jpg', 'Ustoz telefonidagi dars pulti'))}</section>
 <section class="fx"><div><h2>Jurnal.</h2><p>Har darsning bali va davomati o‘zi yoziladi. Semestr oxirida Excelga bir tugma bilan chiqadi.</p><ul><li>Guruh va talaba kesimida</li><li>Davomat avtomatik</li><li>Excel eksport</li></ul></div>{phone(img('u-jurnal.jpg', 'Davomat jurnali'))}</section>
 <section class="fx"><div><h2>Ma’ruza rejimi.</h2><p>Bitta xonada bir nechta guruh bir vaqtda bellashadi. Har guruh o‘z jurnaliga yoziladi.</p></div>{phone(img('u-bugun.jpg', 'Ustozning bugungi darsi'))}</section>
 <section class="fx"><div><h2>Seminar konstruktori.</h2><p>Darsni tayyor bosqichlardan yig‘asiz: blits, tasnif, juftlash, verdikt. Savollar fan bankidan olinadi.</p></div>{phone(img('u-seminar.jpg', 'Seminar konstruktori'))}</section>
</div>
<section class="sec"><div class="w">
 <h2 class="h2">Yana.</h2>
 <ul class="ls">
  <li><b>Masofaviy guruh</b><span>Talaba ro‘yxatsiz, faqat ismi bilan qisqa havola orqali kiradi.</span></li>
  <li><b>Talaba ko‘zi bilan</b><span>Ilovani talaba qanday ko‘rishini o‘zingiz tekshirasiz.</span></li>
  <li><b>Haftalik hisobot</b><span>Guruh faolligi har dushanba bot orqali keladi.</span></li>
 </ul>
</div></section>
<section class="sec" style="padding-top:0"><div class="w">
 <h2 class="h2">Uch qadam.</h2>
 <ol class="ls stp">
  <li><b>Botni oching</b><span>@doyse_uz_bot ga yozing va ustoz sifatida ulanishni so‘rang.</span></li>
  <li><b>Guruh oching</b><span>Haqiqiy guruh tasdiqdan keyin ochiladi. Talabalarga havola yoki QR yuborasiz.</span></li>
  <li><b>Doskani yoqing</b><span>Kompyuterda doska sahifasini ochib, telefoningizdan boshqarasiz.</span></li>
 </ol>
</div></section>
</main>
{end('Birinchi seminar <span class="gold">bugun</span>.', f'<a class="pill" href="{BOT}">Botni ochish</a><a class="lnk" href="/fanlar">Fanlar {CH}</a>')}
'''

# ---------- /talabalar ----------
duel = '<div class="cs"><h4>Duel <span>0:18</span></h4><div class="vs">Siz <em>qarshi</em> Do‘st</div><p>Shaxs sud qarorisiz ko‘pi bilan qancha muddat ushlab turilishi mumkin?</p><div class="o">24 soat</div><div class="o ok">48 soat</div><div class="o">72 soat</div><div class="o">96 soat</div></div>'
shop = src.split('<h4>DOYSE SHOP', 1)[1].split('</div></div></div><figcaption>', 1)[0]
shop = '<div class="cs"><h4>DOYSE SHOP' + shop + '</div>'
talaba = f'''
<main>
<section class="ph c"><div class="w">
 <span class="k">Talabalar uchun</span>
 <h1>Mavzu o‘yinda<br><span class="gold">o‘zlashadi.</span></h1>
 <p class="sub">Seminarda jamoa bilan, uyda yakka o‘zi yoki do‘st bilan. Hammasi Telegram ichida.</p>
 <div class="ctas">{APP_BTN}<a class="lnk" href="/fanlar">Fanlar {CH}</a></div>
</div></section>
<div class="w">
 <section class="fx"><div><h2>Jonli seminar.</h2><p>Ustoz savolni doskaga chiqaradi, siz telefondan javob berasiz. Jamoangiz bali shu zahoti doskada o‘sadi.</p></div>{phone(img('t-bosh.jpg', 'Talaba ilovasining bosh sahifasi'))}</section>
 <section class="fx"><div><h2>Duel.</h2><p>Do‘stingizni chaqirasiz, bir xil savollarga vaqtga qarab javob berasiz.</p></div>{phone(duel)}</section>
 <section class="fx"><div><h2>Mashq va xato kitobi.</h2><p>Blits, diagnostika va aqlli mashq. Xato javob berilgan savol 1, 3 va 7 kundan keyin yana qaytadi.</p></div>{phone(img('t-mashq.jpg', 'Mashq sahifasi: o‘yinlar va xato kitobi'))}</section>
 <section class="fx"><div><h2>DOYSE SHOP.</h2><p>To‘g‘ri javoblar uchun coin yig‘iladi. Coin maslahat, 50/50, seriyani muzlatish va boshqa narsalarga sarflanadi.</p></div>{phone(shop)}</section>
</div>
<section class="sec"><div class="w">
 <h2 class="h2">Har kuni bir oz.</h2>
 <ul class="ls">
  <li><b>Seriya</b><span>Har kuni mashq qilsangiz seriya o‘sadi.</span></li>
  <li><b>Haftalik liga</b><span>Guruhdagi TOP-10 har dushanba yangilanadi.</span></li>
  <li><b>Izoh va manba</b><span>Har savoldan keyin moddasi yoki darslik bobi ko‘rsatiladi.</span></li>
 </ul>
</div></section>
</main>
{end('Birinchi savol <span class="gold">kutyapti</span>.', APP_BTN)}
'''

# ---------- /fanlar ----------
FANS = [('Jinoyat huquqi', '#F5B83D'), ('Davlat va huquq nazariyasi', '#0E9F9A'), ('Xalqaro ommaviy huquq', '#06B6D4'), ('Konstitutsiyaviy huquq', '#A855F7'),
        ('Fuqarolik huquqi', '#3B82F6'), ('Moliya huquqi', '#10B981'), ('Mulk huquqi', '#84CC16'), ('Mehnat huquqi', '#F97316')]
fanlar = f'''
<main>
<section class="ph"><div class="w">
 <span class="k">Fanlar</span>
 <h1>Sakkiz fan.<br><span class="gold">Bitta ilova.</span></h1>
 <p class="sub">Har fanning o‘z savollar banki va o‘z syujeti bor. Savollar kodeks moddasi yoki darslik bobi bilan beriladi.</p>
</div></section>
<section class="sec" style="padding-top:0"><div class="w">
 <ul class="fl" id="fl">{''.join(f'<li><i style="--a:{c}"></i><b>{n}</b></li>' for n, c in FANS)}</ul>
 <p class="sub" style="margin-top:28px">Holat ilovadagi reyestrdan olinadi. Yangi fan savollari tekshirilgandan keyin ochiladi.</p>
</div></section>
</main>
{end('Fanni tanlang. <span class="gold">Boshlang.</span>', APP_BTN)}
'''

# ---------- /yordam ----------
QA = [
 ('DOYSE nima?', 'Huquqiy ta’lim platformasi: sayt va Telegram ilovasi, profil bitta. Abituriyent milliy sertifikatga, talaba seminar va imtihonga tayyorlanadi, ustoz jonli seminar o‘tadi. Har savol tagida kodeks moddasi yoki darslik bobi ko‘rsatiladi.'),
 ('Nima kerak?', 'Talabaga Telegram va internet yetarli. Ustozga doska uchun kompyuter yoki proyektor kerak, boshqaruv esa telefondan.'),
 ('Ustoz qanday ulanadi?', f'Saytga Telegram orqali kiring va <a href="/#/ustoz">Ustoz</a> bo‘limida ariza qoldiring yoki <a href="{BOT}">@doyse_uz_bot</a> ga yozing. Tasdiqdan keyin sinf ochasiz, talabalarga havola yoki QR yuborasiz. Ikki sinf va 60 talabagacha bepul.'),
 ('Talaba qanday kiradi?', 'Ustoz bergan havola yoki QR orqali. Masofaviy guruhda ro‘yxatdan o‘tish shart emas, ism kiritiladi.'),
 ('Qaysi fanlar bor?', 'Sakkiz fan rejada. Qaysilari ochiq ekanini <a href="/fanlar">Fanlar</a> sahifasida ko‘rasiz.'),
 ('Pullikmi?', 'Asosiy imkoniyatlar bepul. Premium qo‘shimcha mashq va imkoniyatlarni ochadi. <span id="narx">Narx ilova ichida ko‘rsatiladi.</span> To‘lov Payme, Click yoki Telegram Stars orqali.'),
 ('Ma’lumotlarim kimga ko‘rinadi?', 'Jurnal va davomatni faqat ustozingiz ko‘radi. Guruh reytingida ism faqat guruh ichida ko‘rinadi. Bu saytda hech qanday talaba ismi yoki natijasi yo‘q.'),
 ('Savol yoki taklif bo‘lsa?', f'<a href="{BOT}">Botga</a> yozing yoki <a href="{KANAL}">kanalni</a> kuzating.'),
]
yordam = f'''
<main>
<section class="ph c"><div class="w">
 <span class="k">Yordam</span>
 <h1>Savollar.</h1>
 <p class="sub">Eng ko‘p so‘raladiganlari shu yerda.</p>
</div></section>
<section class="sec" style="padding-top:0"><div class="w">
 <div class="qa">{''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in QA)}</div>
</div></section>
</main>
{end('Boshqa savol <span class="gold">bormi</span>?', f'<a class="pill" href="{BOT}">Botga yozish</a>')}
'''

PAGES = {
 # index.html — o'yin platformasi (site/index.html + oyin.css/js), bu skript yozmaydi
 'ustozlar.html': ('/ustozlar', 'Ustozlar uchun — DOYSE', 'Doska, jurnal, ma’ruza rejimi va seminar konstruktori. Darsni telefoningizdan boshqarasiz.', ustoz),
 'talabalar.html': ('/talabalar', 'Talabalar uchun — DOYSE', 'Jonli seminar, duel, mashq va xato kitobi, DOYSE SHOP. Hammasi Telegram ichida.', talaba),
 'fanlar.html': ('/fanlar', 'Fanlar — DOYSE', 'DOYSE dagi sakkiz huquq fani va ularning holati.', fanlar),
 'savollar.html': ('/savollar', 'Yordam — DOYSE', 'DOYSE haqida ko‘p beriladigan savollar: ulanish, fanlar, narx, maxfiylik.', yordam),
}
for f, (p, t, d, b) in PAGES.items():
    (SITE / f).write_text(page(p, t, d, b))
    print(f, len((SITE / f).read_text()))
