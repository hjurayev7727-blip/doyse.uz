# DOYSE platforma v6 namunasi (v5 + v6 qatlami): v3 + v4 + v5 qatlamlari birlashtirilgan (qarorlar 87–105). Ishga tushirish: python3 dizayn/platforma-v5/build.py <snap.json> <stats.json> -> bitta mustaqil HTML (internetsiz). Ishga tushirish (worktree ildizidan):
#   python3 dizayn/platforma-v3/build.py <snap.json>
# snap.json: src/sayt.mjs oyinList()/oyinGet() dan olingan {list, games}
import base64, json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parents[2]; S = R / 'site'; H = pathlib.Path(__file__).parent; H3 = H.parent / 'platforma-v3'; H4 = H.parent / 'platforma-v4'; H5 = H.parent / 'platforma-v5'
du = lambda p, m: 'data:' + m + ';base64,' + base64.b64encode((S / p).read_bytes()).decode()
TYPES = ['quiz', 'tasnif', 'xotira', 'juft', 'xron', 'gildirak', 'boron', 'krossvord', 'millioner', 'tergov', 'hero', 'zal']
IMG = {n: du('oyin/' + n + '.webp', 'image/webp') for n in TYPES}
OPEN = ['jh', 'dhn', 'xoh', 'kh', 'fh']
COV = {p.stem: du('oyin/m/' + p.name, 'image/webp') for p in sorted((S / 'oyin/m').glob('*.webp'))}   # prod fan reyestri (08.11)
snap = json.loads(pathlib.Path(sys.argv[1]).read_text())

css = (S / 'oyin.css').read_text() + '\n' + (H3 / 'app.css').read_text() + '\n' + (H4 / 'v4.css').read_text() + '\n' + (H5 / 'v5.css').read_text() + '\n' + (H / 'v6.css').read_text()
css = re.sub(r'url\((fonts/[^)]+\.woff2)\)', lambda m: 'url(' + du(m.group(1), 'font/woff2') + ')', css)
css = re.sub(r'url\((sayt/[^)]+\.webp)\)', lambda m: 'url(' + du(m.group(1), 'image/webp') + ')', css)
css = re.sub(r'url\((oyin/[^)]+\.webp)\)', lambda m: 'url(' + du(m.group(1), 'image/webp') + ')', css)
css = css.replace('url(IMG_HERO)', 'url(' + IMG['hero'] + ')').replace('url(IMG_MILL)', 'url(' + IMG['millioner'] + ')')

oy = (S / 'oyin.js').read_text()
player = oy[oy.index('var mute=false;'):oy.rindex('})();')]
player = player.replace("KC=['#E9B44C','#2BD4B4','#A78BFA','#F2786B']", "KC=['#F2786B','#2E7CF6','#E9B44C','#14A38B']").replace("KL=['A','B','C','D']", "KL=['▲','◆','●','■']")
assert 'flyCoin' not in player
player = player.replace('S.ok();var r=bs[j].getBoundingClientRect();confetti(26,r.left+r.width/2,r.top+r.height/2)', 'S.ok();var r=bs[j].getBoundingClientRect();confetti(26,r.left+r.width/2,r.top+r.height/2);flyCoin(r.left+r.width/2,r.top)')
assert 'flyCoin' in player and '▲' in player   # ovoz, konfetti, pleyer, uch o'yin
idx = (S / 'index.html').read_text()
sprite = idx[idx.index('<svg width="0" height="0"'):idx.index('</svg>\n', idx.index('<svg width="0" height="0"')) + 7]
pl = idx[idx.index('<!-- o\'yin -->'):idx.index('<canvas id="cf">')] + '<canvas id="cf"></canvas>\n<div class="toast" id="toast" role="status"></div>\n'
login = '''<div class="ov" id="login" role="dialog" aria-modal="true" aria-labelledby="lgt"><div class="md">
 <button class="x" type="button" data-close aria-label="Yopish">×</button>
 <h3 id="lgt">Bitta profil — hamma joyda.</h3>
 <p>DOYSE, A+ Sertifikat, darslar va Telegram ilovasi bitta profilda. Telefon raqamingiz saytda ko‘rsatilmaydi.</p>
 <div class="lg">
  <div class="opt"><h4>Telegram orqali</h4><p>Botda «Tasdiqlash» ni bosasiz, sayt o‘zi kiradi. Kompyuterda QR chiqadi.</p><button class="tgb" type="button" data-soon="Namuna: prodda bot orqali bir bosishda kirish"><svg><use href="#i-tg"/></svg>Telegram bilan kirish</button></div>
  <div class="opt"><h4>Telefon raqam bilan</h4><p>Telegrami yo‘qlar uchun: SMS kod yuboriladi.</p><div class="ph3"><span>+998</span><input inputmode="tel" placeholder="90 123 45 67"></div><button class="pill" style="margin-top:10px" type="button" data-soon="Namuna: prodda SMS kod yuboriladi">Kod olish</button></div>
 </div>
 <p class="note">Kirgan zahoti Mini App dagi natija, seriya va coin shu yerda ko‘rinadi.</p>
</div></div>
'''

STATS = json.loads(pathlib.Path(sys.argv[2]).read_text())
shim = '''var IMG=%s,SNAP=%s,OPENF=%s,COV=%s,STATS=%s;
(function(){var J=function(o){return Promise.resolve(new Response(JSON.stringify(o),{headers:{'Content-Type':'application/json'}}))};var F=window.fetch;
window.fetch=function(u){u=String(u);var m=u.match(/action=oyin&id=([^&]+)/);if(m){var g=SNAP.games[decodeURIComponent(m[1])];if(g&&g.items)g=Object.assign({},g,{items:g.items.slice().sort(function(){return Math.random()-.5})});return J(g||{err:'id'})}
 if(u=='/api')return J({err:'namuna'});return F.apply(this,arguments)}})();''' % (json.dumps(IMG), json.dumps(snap, ensure_ascii=False), json.dumps(OPEN), json.dumps(COV), json.dumps({'n': STATS.get('n', {})}))

body = '''<div class="nmb">Namuna · <span id="gtxt">Kirgan foydalanuvchi ko‘rinishi</span><button type="button" data-guest id="gbtn">Mehmon holatini ko‘rish</button></div>
<div class="ap">
 <aside class="sb" id="sb"></aside>
 <div class="mn">
  <header class="tb"><a class="brand mtb" href="#/" style="display:none"><svg style="width:28px;height:28px"><use href="#logo"/></svg></a><label class="gs"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" placeholder="O‘yin, mavzu yoki fan qidirish" autocomplete="off"><kbd>⌘K</kbd></label><div class="tbr" id="tbr"></div></header>
  <main class="vw" id="vw"></main>
 </div>
</div>
<nav class="bt"><a href="#/" data-nav="home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>Bosh</a><a href="#/kashf" data-nav="kashf"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>Mashq</a><a href="#/aplus" data-nav="aplus" class="pl2"><span style="background:linear-gradient(150deg,#1B2B5E,#0B1533);color:#F5C451;font:800 16px Bricolage,sans-serif;box-shadow:inset 0 0 0 1.5px #F5C451,0 10px 24px -8px #0B1533">A+</span></a><a href="#/darslar" data-nav="darslar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/></svg>O‘rganish</a><a href="#/profil" data-nav="profil"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>Profil</a></nav>
'''
html = '''<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>DOYSE — platforma (namuna v6)</title>
<meta name="theme-color" content="#061210">
<style>%s
@media(max-width:900px){.mtb{display:grid!important}}</style>
</head>
<body>
%s
%s%s%s
<script>%s</script>
<script>%s</script>
<script>(function(){'use strict';
%s
%s
})();</script>
</body>
</html>
''' % (css, sprite, body, login, pl, (S / 'lib/qrcode.min.js').read_text(), shim, (H4 / 'v4.js').read_text() + '\n' + (H5 / 'v5.js').read_text() + '\n' + (H / 'v6.js').read_text(), player)
out = H / 'DOYSE-platforma-v6.html'; out.write_text(html); print(out.name, len(html))
