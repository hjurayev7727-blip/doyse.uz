# DOYSE platforma v3 namunasi -> bitta mustaqil HTML (internetsiz). Ishga tushirish (worktree ildizidan):
#   python3 dizayn/platforma-v3/build.py <snap.json>
# snap.json: src/sayt.mjs oyinList()/oyinGet() dan olingan {list, games}
import base64, json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parents[2]; S = R / 'site'; H = pathlib.Path(__file__).parent
du = lambda p, m: 'data:' + m + ';base64,' + base64.b64encode((S / p).read_bytes()).decode()
TYPES = ['quiz', 'tasnif', 'xotira', 'juft', 'xron', 'gildirak', 'boron', 'krossvord', 'millioner', 'tergov', 'hero', 'zal']
IMG = {n: du('oyin/' + n + '.webp', 'image/webp') for n in TYPES}
OPEN = ['jh', 'dhn', 'xoh', 'kh', 'fh']   # prod fan reyestri (08.11)
snap = json.loads(pathlib.Path(sys.argv[1]).read_text())

css = (S / 'oyin.css').read_text() + '\n' + (H / 'app.css').read_text()
css = re.sub(r'url\((fonts/[^)]+\.woff2)\)', lambda m: 'url(' + du(m.group(1), 'font/woff2') + ')', css)
css = re.sub(r'url\((oyin/[^)]+\.webp)\)', lambda m: 'url(' + du(m.group(1), 'image/webp') + ')', css)
css = css.replace('url(IMG_HERO)', 'url(' + IMG['hero'] + ')').replace('url(IMG_MILL)', 'url(' + IMG['millioner'] + ')')

oy = (S / 'oyin.js').read_text()
player = oy[oy.index('var mute=false;'):oy.rindex('})();')]   # ovoz, konfetti, pleyer, uch o'yin
idx = (S / 'index.html').read_text()
sprite = idx[idx.index('<svg width="0" height="0"'):idx.index('</svg>\n', idx.index('<svg width="0" height="0"')) + 7]
pl = idx[idx.index('<!-- o\'yin -->'):idx.index('<canvas id="cf">')] + '<canvas id="cf"></canvas>\n<div class="toast" id="toast" role="status"></div>\n'
login = idx[idx.index('<!-- kirish -->'):idx.index('<div class="ov" id="prof"')]
login = login.replace('<div class="qr wait" id="qr"></div>', '').replace('<div class="tgw" id="tgw"></div>', '<button class="tgb" type="button" data-soon="Telegram Login faqat doyse.uz da ishlaydi"><svg><use href="#i-tg"/></svg>Telegram bilan kirish</button>')

shim = '''var IMG=%s,SNAP=%s,OPENF=%s;
(function(){var J=function(o){return Promise.resolve(new Response(JSON.stringify(o),{headers:{'Content-Type':'application/json'}}))};var F=window.fetch;
window.fetch=function(u){u=String(u);var m=u.match(/action=oyin&id=([^&]+)/);if(m){var g=SNAP.games[decodeURIComponent(m[1])];if(g&&g.items)g=Object.assign({},g,{items:g.items.slice().sort(function(){return Math.random()-.5})});return J(g||{err:'id'})}
 if(u=='/api')return J({err:'namuna'});return F.apply(this,arguments)}})();''' % (json.dumps(IMG), json.dumps(snap, ensure_ascii=False), json.dumps(OPEN))

body = '''<div class="rib"><span id="gtxt">Kirgan foydalanuvchi ko‘rinishi</span> · Namuna: raqamlar, ismlar va natijalar prodda bazadan keladi · <button type="button" data-guest id="gbtn">Mehmon holatini ko‘rish</button></div>
<div class="ap">
 <aside class="sb" id="sb"></aside>
 <div class="mn">
  <header class="tb"><a class="brand mtb" href="#/" style="display:none"><svg style="width:28px;height:28px"><use href="#logo"/></svg></a><label class="gs"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" placeholder="O‘yin, mavzu yoki fan qidirish" autocomplete="off"><kbd>⌘K</kbd></label><div class="tbr" id="tbr"></div></header>
  <main class="vw" id="vw"></main>
 </div>
</div>
<nav class="bt"><a href="#/" data-nav="home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>Bosh</a><a href="#/kashf" data-nav="kashf"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>Kashf</a><a href="#/kashf" class="pl2"><span><svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg></span></a><a href="#/reyting" data-nav="reyting"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/></svg>Reyting</a><a href="#/profil" data-nav="profil"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>Profil</a></nav>
'''
html = '''<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>DOYSE — platforma (namuna v3)</title>
<meta name="theme-color" content="#030F0D">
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
''' % (css, sprite, body, login, pl, (S / 'lib/qrcode.min.js').read_text(), shim, (H / 'app.js').read_text(), player)
out = H / 'DOYSE-platforma-v3.html'; out.write_text(html); print(out.name, len(html))
