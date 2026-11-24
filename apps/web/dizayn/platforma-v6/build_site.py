# doyse.uz prod: v6 namuna (v3+v4+v5+v6) + real.js → site/index.html, site/platforma.css, site/platforma.js. Ishga tushirish: python3 dizayn/platforma-v6/build_site.py
import hashlib, json, pathlib, re
R = pathlib.Path(__file__).resolve().parents[2]; S = R / 'site'; Z = R / 'dizayn'; H = Z / 'platforma-v6'
# 16.11 (egasi qarori 4): kesh versiyasi qo'lda emas — fayl nomida tarkib hashi (platforma.<hash>.js|css), rasmlarga ?v=<IMH>
css = '\n'.join((S / 'oyin.css').read_text() if False else p.read_text() for p in [S / 'oyin.css', Z / 'platforma-v3/app.css', Z / 'platforma-v4/v4.css', Z / 'platforma-v5/v5.css', H / 'v6.css', H / 'oyin12.css', H / 'ustoz.css', H / 'seminar.css', H / 'admin2.css', H / 'aplusdars.css', H / 'ui.css', H / 'bosh.css', H / 'v8.css', H / 'v9.css', H / 'v10.css', H / 'v12.css', H / 'v13.css', H / 'v17.css', H / 'v18.css', H / 'v19.css', H / 'akademiya.css', R.parents[1] / 'packages/ui/tokens.css', H / 'bosh2.css', H / 'profil2.css', H / 'dars2.css', H / 'st3.css', H / 'st4.css', H / 'st5.css', H / 'st8.css', H / 'st9.css'] + [p for p in (H / f'mn{i}.css' for i in range(1, 5)) if p.exists()] + [H / 'st10.css', H / 'st11.css', H / 'ak2.css', H / 'oyin3.css', H / 'oyin4.css'] + sorted(H.glob('oyin4g_*.css')) + [H / 'shoh.css', H / 'st12.css', H / 'studiya.css', H / 'tlf.css', H / 'taqdim.css', H / 'yengil.css', H / 'talaba.css', H / 'abit.css', H / 'sert.css', H / 'mobil.css', H / 'ustozk.css', H / 'ios26.css', H / 'narx16.css', H / 'r17.css', H / 'wow17.css', H / 'bm.css', H / 'oy2.css', H / 'oy3.css', H / 'w18.css', R.parents[1] / 'packages/ui/glass.css', H / 'kreativ.css'])   # 15.11: Liquid Glass — eng oxirgi qatlam   # 12.11: telefon maketi — oxirgi qatlam
css = css.replace('url(IMG_HERO)', 'url(oyin/hero.webp)').replace('url(IMG_MILL)', 'url(oyin/millioner.webp)')
css += '\n.nmb{display:none!important}\n'
# 09.11 (qaror 185–186): zumrad → qora + oltin, butun sayt. To'q yashil qiymatlar neytral qoraga almashtiriladi (yorug' tema o'zgarmaydi).
QORA = {'rgba(3,15,13':'rgba(8,8,8','#071A16':'#121212','#06110E':'#0D0D0D','#030F0D':'#0A0A0A','#0C221E':'#1A1A1A','rgba(7,26,22':'rgba(18,18,18','#02211B':'#141414',
 '#072019':'#111111','#061210':'#0A0A0A','#0E201C':'#141414','#132A25':'#1A1A1A','#1A3530':'#232323','#0A2620':'#181818','#123F35':'#2A2A2A','#10302A':'#1F1F1F',
 '#0E3A31':'#262626','#0B231E':'#171717','#0A231E':'#171717','#041512':'#0B0B0B','rgba(6,18,16':'rgba(12,12,12','rgba(5,26,22':'rgba(16,16,16','rgba(5,24,20':'rgba(15,15,15',
 'rgba(5,12,10':'rgba(8,8,8','rgba(12,30,26':'rgba(20,20,20','rgba(10,24,21':'rgba(18,18,18','rgba(10,20,18':'rgba(15,15,15','#16352E':'#222222','#155447':'#333333','#0B2420':'#141414',
 '#EAF5F2':'#F2F0EC','#C3D6D1':'#C9C5BD','#86A29A':'#8E8A82','#EEF3EF':'#F2F0EC','#A6BBB2':'#B5B0A7','#6F8A80':'#85807A'}
for k, v in QORA.items():
    css = re.sub(re.escape(k), v, css, flags=re.I)
# 09.11 (qaror 191): butun saytda bitta shrift tizimi — Geist (matn), Instrument Serif (urg'u so'z), Geist Mono (raqam/ma'lumot). @font-face bloklariga tegilmaydi.
# 09.11 (239): SF Pro — Apple tizim shrifti; boshqa qurilmalarda InterT (Inter Tight, o'zimizda). Qo'shtirnoqsiz — JS ichidagi inline stillar buzilmasin.
STACK = '-apple-system,BlinkMacSystemFont,InterT,system-ui'
SHRIFT = [(r'\bBricolage\b', STACK), (r'\bManrope\b', STACK), (r'\bCaslon\b', STACK), (r'"Instrument Serif"', STACK), (r'\bInstrument Serif\b', STACK), (r'\bGeist\b(?! Mono)', STACK)]
def shrift(s):
    parts = re.split(r'(@font-face\{[^}]*\})', s)
    for i in range(0, len(parts), 2):
        for a2, b2 in SHRIFT:
            parts[i] = re.sub(a2, b2, parts[i])
    return ''.join(parts)
FF = """@font-face{font-family:Geist;src:url(fonts/geist-latin.woff2) format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:Geist;src:url(fonts/geist-latin-ext.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1EFF,U+2020,U+20A0-20AB}
@font-face{font-family:"Geist Mono";src:url(fonts/geist-mono-latin.woff2) format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:"Instrument Serif";src:url(fonts/instrument-latin.woff2) format("woff2");font-style:normal;font-display:swap}
@font-face{font-family:"Instrument Serif";src:url(fonts/instrument-latin-ext.woff2) format("woff2");font-style:normal;font-display:swap;unicode-range:U+0100-02BA,U+02BD-02C5,U+1E00-1EFF}
@font-face{font-family:"Instrument Serif";src:url(fonts/instrument-it-latin.woff2) format("woff2");font-style:italic;font-display:swap}
@font-face{font-family:"Instrument Serif";src:url(fonts/instrument-it-latin-ext.woff2) format("woff2");font-style:italic;font-display:swap;unicode-range:U+0100-02BA,U+02BD-02C5,U+1E00-1EFF}
"""
css = FF + shrift(css)

# 16.11 (egasi qarori 4, 2b): yig'ilgan (siqilgan) CSS ustida xavfsiz tozalash — manbalar o'zgarmaydi.
def _top(s, i, stop):   # qo'shtirnoq va qavs ichini chetlab, stop belgilaridan birini topadi
    q = None; par = 0
    while i < len(s):
        c = s[i]
        if q:
            if c == '\\': i += 2; continue
            if c == q: q = None
        elif c in '"\'': q = c
        elif c == '(': par += 1
        elif c == ')': par -= 1
        elif par == 0 and c in stop: return i
        i += 1
    return len(s)
def _split(s, sep):
    out, i = [], 0
    while True:
        j = _top(s, i, sep); out.append(s[i:j])
        if j >= len(s): return out
        i = j + 1
def css_walk(s, fn):
    out, i = [], 0
    while i < len(s):
        j = _top(s, i, '{;}')
        if j >= len(s): out.append(s[i:]); break
        if s[j] != '{': out.append(s[i:j + 1]); i = j + 1; continue
        k, d = j + 1, 1
        while d and k < len(s):
            k = _top(s, k, '{}')
            d += 1 if s[k] == '{' else -1; k += 1
        head, body = s[i:j], s[j + 1:k - 1]
        if head.startswith('@'):
            name = re.match(r'@([\w-]+)', head).group(1).lower()
            if name == 'media' and re.search(r'prefers-color-scheme:\s*dark', head): pass   # tema majburan yorug'
            elif name in ('media', 'supports', 'layer', 'container'):
                inner = css_walk(body, fn)
                if inner: out.append(head + '{' + inner + '}')
            elif name == 'font-face' and re.search(r'font-family:\s*"?(%s)"?\s*;' % '|'.join(FONT_OFF), body): pass
            else: out.append(head + '{' + body + '}')
        else:
            r = fn(head, body)
            if r: out.append(r[0] + '{' + r[1] + '}')
        i = k
    return ''.join(out)
FONT_OFF = ['Geist', 'Instrument Serif', 'Caslon', 'Manrope', 'Bricolage']   # shrift() ularni STACK ga almashtirgan — @font-face o'lik ("Geist Mono" qoladi)
DARK = re.compile(r':not\(\[data-theme=["\']?light["\']?\]\)|\[data-theme=["\']?dark["\']?\]')
# shisha faqat navigatsiya qatlamida: sarlavha, menyu/tab-bar, oyna, tugma; matnli karta/bo'limlardan backdrop-filter olib tashlanadi
NAVG = re.compile(r'header|nav\b|\.tb\b|\.bt\b|\.bb14|\.sb\b|\.ov\b|\.md\b|sheet|dialog|toast|\.lg-|\.pill|\.ghost|\.bn3|\.chp|\.mm|\.kw12|\.kb12|menu|\.tbr|\.rb4|\.nv4|\.nav|button|::backdrop|\.ba12|\.x\b')
BDF = re.compile(r'^\s*(-webkit-)?backdrop-filter\s*:')
def css_rule(sel, body):
    S2 = [x for x in _split(sel, ',') if not DARK.search(x)]
    if not S2: return None
    if 'backdrop-filter' in body and not any(NAVG.search(x) for x in S2):
        body = ';'.join(d for d in _split(body, ';') if not BDF.match(d))
    return ','.join(S2), body
# matn o'lchami rem da (manbalar 16.11 da o'tkazilgan; bu — manbasi boshqa joyda bo'lgan qoldiq, masalan site/oyin.css). 12px dan kichigi 12px.
def _rem(px):
    s = ('%.4f' % (max(float(px), 12) / 16)).rstrip('0').rstrip('.')
    return (s[1:] if s.startswith('0.') else s) + 'rem'
PXV = re.compile(r'(?<![\w.-])(\d+(?:\.\d+)?)px')
def _fs(d):
    m = re.match(r'(\s*font-size\s*:)(.*)$', d, re.S)
    if m: return m.group(1) + PXV.sub(lambda x: _rem(x.group(1)), m.group(2))
    m = re.match(r'(\s*font\s*:)(.*)$', d, re.S)
    if m: return m.group(1) + re.sub(r'(?:clamp|min|max)\([^)]*\)', lambda f: PXV.sub(lambda x: _rem(x.group(1)), f.group(0)), re.sub(r'(?<![\w./(,-])(\d+(?:\.\d+)?)px(?=\s*/|\s+\S|\s*$|!)', lambda x: _rem(x.group(1)), m.group(2), count=1), count=1)
    return d
def css_post(s):
    return css_walk(s, lambda sel, body: (lambda r: r and (r[0], ';'.join(_fs(d) for d in _split(r[1], ';'))))(css_rule(sel, body)))
(S / 'doysecha.js').write_text((H / 'doysecha.js').read_text())
for f in ('glass.css', 'glass.js'): (S / f).write_text((R.parents[1] / 'packages/ui' / f).read_text())   # 15.11: Liquid Glass doska.html uchun ham (alohida sahifa)   # 13.11: doska (site/doska.html) ham Doysechani shu fayldan oladi

def strip_rr(t):   # namunadagi boshlang'ich rerender() — prodda real.js boot() chizadi
    t = t.rstrip()
    assert t.endswith('rerender();'), t[-60:]
    return t[:-len('rerender();')]
v4 = (Z / 'platforma-v4/v4.js').read_text()   # v4.js = v3 app.js + v4 qo'shimchalari (v3 ni alohida qo'shmaslik)
assert v4.count('\nrerender();\n') == 1
v4 = v4.replace('\nrerender();\n', '\n', 1)
js = [v4, strip_rr((Z / 'platforma-v5/v5.js').read_text()), strip_rr((H / 'v6.js').read_text()), (H / 'real.js').read_text(), (H / 'aplus.js').read_text(), (H / 'ustoz.js').read_text(), (H / 'jonli.js').read_text(), (H / 'shoh.js').read_text(), (H / 'ai.js').read_text(), (H / 'seminar.js').read_text(), (H / 'aplusdars.js').read_text(), (H / 'ui.js').read_text(), (H / 'doysecha.js').read_text(), (H / 'bosh.js').read_text(), (H / 'v8.js').read_text(), (H / 'v9.js').read_text(), (H / 'v17.js').read_text(), (H / 'v10.js').read_text(), (H / 'v18.js').read_text(), (H / 'v19.js').read_text(), (H / 'oyin12.js').read_text(), (H / 'akademiya.js').read_text(), (H / 'bosh2.js').read_text(), (H / 'st3.js').read_text(), (H / 'kz3data.js').read_text(), (H / 'st3v.js').read_text(), (H / 'st3p.js').read_text(), (H / 'st3o.js').read_text(), (H / 'st3m.js').read_text(), (H / 'st3a.js').read_text(), (H / 'st3e.js').read_text(), (H / 'st4.js').read_text(), (H / 'st5.js').read_text(), (H / 'st6.js').read_text(), (H / 'st7.js').read_text(), (H / 'st8.js').read_text(), (H / 'st9.js').read_text()] + [p.read_text() for p in (H / f'mn{i}.js' for i in range(1, 5)) if p.exists()] + [(H / 'st10.js').read_text(), (H / 'st11.js').read_text(), (H / 'ak2cov.js').read_text(), (H / 'ak2.js').read_text(), (H / 'oyin4art.js').read_text(), (H / 'oyin3core.js').read_text()] + [p.read_text() for p in sorted(H.glob('oyin4g_*.js'))] + [(H / 'zanjir.js').read_text(), (H / 'oyin3.js').read_text(), (H / 'st12.js').read_text(), (H / 'studiya.js').read_text(), (H / 'tlf.js').read_text(), (H / 'taqdim.js').read_text(), (H / 'abit.js').read_text(), (H / 'sert.js').read_text(), (H / 'talaba.js').read_text(), (H / 'google.js').read_text(), (H / 'kirish.js').read_text(), (H / 'ustozk.js').read_text(), (H / 'qoida.js').read_text(), (H / 'yengil.js').read_text(), (H / 'r17.js').read_text(), (H / 'wow17.js').read_text(), (H / 'w18.js').read_text(), (R.parents[1] / 'packages/ui/glass.js').read_text(), (H / 'bugun.js').read_text(), (H / 'rasm.js').read_text(), (H / 'gai.js').read_text()]   # 14.11: kirish qoidasi (mehmon/bepul/Premium/VIP) — oxirgi qatlam   # 14.11: Talaba «Dosye stoli»   # 14.11: Ustoz studiyasi — oxirgi qatlam   # 11.11: Mini App funksiyalari (mn1–mn4); st10 — Maket v2
oy = (S / 'oyin.js').read_text() if (S / 'oyin.js').exists() else (H / 'oyin-src.js').read_text()
player = oy[oy.index('var mute=false;'):oy.rindex('})();')]
player = player.replace("KC=['#E9B44C','#2BD4B4','#A78BFA','#F2786B']", "KC=['#F2786B','#2E7CF6','#E9B44C','#14A38B']").replace("KL=['A','B','C','D']", "KL=['▲','◆','●','■']")
player = player.replace('S.ok();var r=bs[j].getBoundingClientRect();confetti(26,r.left+r.width/2,r.top+r.height/2)', 'S.ok();var r=bs[j].getBoundingClientRect();confetti(26,r.left+r.width/2,r.top+r.height/2);flyCoin(r.left+r.width/2,r.top)')
assert 'flyCoin' in player and '▲' in player
# 3-bosqich sayqali: 12 tur pleyeri (oyin12.js), Creator sozlamasi — savol vaqti (G.tm)
for a, b in [("({quiz:quiz,tasnif:tasnif,xotira:xotira})[g.type]()", "(PLAYERS[g.type]||{quiz:quiz,tasnif:tasnif,xotira:xotira}[g.type])()"),
             ("g.items?g.items.length+' savol':g.pairs.length+' juft'", "PCOUNT(g)"),
             ("g.type=='quiz'?'20 soniya'", "g.type=='quiz'?(g.tm||20)+' soniya'"),
             ("var x=it[i],sec=20,", "var x=it[i],sec=G.tm||20,S0=sec,"),
             ("<b>20</b>'", "<b>'+sec+'</b>'"),
             ("C*(1-sec/20)", "C*(1-sec/S0)"),
             ("w.appendChild(ring);", "var dm=el('div','rdc');dm.innerHTML=window.XD?XD(st>=2?'golib':st==1?'togri':'hechqisi',110,null,1):'';w.appendChild(dm);w.appendChild(ring);")]:   # 09.11 (249): natijada Doysecha
    assert player.count(a) == 1, a
    player = player.replace(a, b)
TY = ['quiz', 'tasnif', 'xotira', 'juft', 'xron', 'gildirak', 'boron', 'krossvord', 'millioner', 'tergov', 'hero', 'zal']
IMG = {n: '/oyin/' + n + '.webp' for n in TY}
COV = {p.stem: '/oyin/m/' + p.name for p in sorted((S / 'oyin/m').glob('*.webp'))}
MQF = {p.stem: '/sayt/muqova/' + p.name for p in sorted((S / 'sayt/muqova').glob('*.webp')) if '-' not in p.stem}   # 19.11 (12-poll 4): o'z rasmi yo'q mavzuga — fan muqovasi
IMH = hashlib.md5(b''.join(hashlib.md5(p.read_bytes()).digest() for p in sorted((S / 'sayt').rglob('*')) if p.is_file() and p.suffix in ('.jpg', '.webp', '.mp4', '.png', '.svg'))).hexdigest()[:8]   # sayt rasmlari/videolari tarkibi
pre = 'var SNAP={list:[],games:{}},OPENF=[],STATS={n:{}},IMG=%s,COV=%s,MQF=%s,IMH=%s,NTUR=%d;\n' % (json.dumps(IMG), json.dumps(COV), json.dumps(MQF), json.dumps(IMH), len(TY))   # NTUR: o'yin turlari soni — matnlar shundan oladi (19.11, 6-poll)
# 18.11 (8-poll, 2): mehmonga faqat Bosh — mehmon bundle'i shu tartibda, lekin bo'lim fayllarisiz (kirgach sahifa to'liq bundle bilan qayta yuklanadi)
MEHMON_YOQ = ['jonli.js', 'shoh.js', 'seminar.js', 'aplusdars.js', 'oyin12.js', 'akademiya.js', 'kz3data.js', 'st3v.js', 'st3m.js', 'st3e.js',
  'ak2cov.js', 'ak2.js', 'oyin4art.js', 'oyin3core.js', 'zanjir.js', 'oyin3.js', 'studiya.js', 'tlf.js', 'taqdim.js', 'abit.js', 'sert.js', 'talaba.js'] + [p.name for p in H.glob('oyin4g_*.js')]
_yoq = {(H / n).read_text() for n in MEHMON_YOQ}   # ustoz.js qoladi: WHO, whoLoad, HAM — qobiq/menyu chizishda chaqiriladi (18.11 mehmon Boshi skeletda qotgan); ustozk.js qoladi: telefondagi pastki menyu (Bosh·Sertifikat·Fanlar·Kurslar·Studiya)
js_mehmon = [x for x in js if x not in _yoq]
assert len(js) - len(js_mehmon) == len(MEHMON_YOQ), 'MEHMON_YOQ: fayl topilmadi yoki takror'
def tayyorla(jsall):
 global ATAMA   # index.html ham shu ro'yxat bilan
 for k, v in QORA.items():
     jsall = re.sub(re.escape(k), v, jsall, flags=re.I)
 jsall = shrift(jsall)
 # 09.11 (qaror 204, 209): foydalanuvchiga ko'rinadigan «o'yin» → «mashq», «o'yinchi» → «ishtirokchi». Faqat ‘ (U+2018) bilan yozilgan matnlar — kod nomlariga tegmaydi.
 # shortcut: build bosqichidagi almashtirish; manba fayllar o'zgarmaydi — server/bot matnlari alohida yangilanadi.
 ATAMA = [('o‘yinchilar','ishtirokchilar'),('o‘yinchi','ishtirokchi'),('o‘yiningizni','mashqingizni'),('o‘yiningiz','mashqingiz'),('o‘yinlarim','mashqlarim'),
  ('o‘yinlari','mashqlari'),('o‘yinlarni','mashqlarni'),('o‘yinlar','mashqlar'),('o‘yinini','mashqini'),('o‘yinning','mashqning'),('o‘yinni','mashqni'),('o‘yinda','mashqda'),
  ('o‘yinga','mashqqa'),('o‘yindan','mashqdan'),('o‘yini','mashqi'),('o‘yin','mashq')]
 for a3, b3 in ATAMA:
     jsall = re.sub(r'(?<![A-Za-z‘’])' + a3, b3, jsall)
     jsall = re.sub(r'(?<![A-Za-z‘’])' + 'O' + a3[1:], b3[0].upper() + b3[1:], jsall)
 # 10.11 (382-qaror, 24-poll 13): «Konspekt» → «Notes». Faqat ko'rinadigan matn: oldida # / . _ yoki harf bo'lsa (yo'l, xossa, nom) tegilmaydi.
 for a3, b3 in [('Konspektlar','Notes'),('Konspekti','Notes'),('Konspekt','Notes'),('konspektlar','Notes'),('konspekti','Notes'),('konspekt','Notes')]:
     jsall = re.sub(r'(?<![#/._A-Za-z\-])' + a3 + r'(?![A-Za-z_/\-]|:\S)', b3, jsall)   # «:\S» — obyekt kaliti (konspekt:'tal') buzilmasin
 return jsall
# mehmon bundle'ida ham player bor: ustoz.js uning result/G/again ni yuklanishda o'raydi
_bosh = "/* doyse.uz platforma (yig'ilgan: dizayn/platforma-v6/build_site.py) */\n(function(){'use strict';\n"
OUT = {'js': _bosh + pre + 'var MEHMON=0;\n' + tayyorla('\n'.join(js) + '\n' + player) + '\n})();\n',
       'mjs': _bosh + pre + 'var MEHMON=1;\n' + tayyorla('\n'.join(js_mehmon) + '\n' + player) + '\n})();\n', 'css': "/* doyse.uz platforma (yig'ilgan: dizayn/platforma-v6/build_site.py) */\n" + css}
src = (H / 'shell-src.html').read_text()
sprite = src[src.index('<svg width="0" height="0"'):src.index('</svg>\n', src.index('<svg width="0" height="0"')) + 7]
pl = src[src.index("<!-- o'yin -->"):src.index('<canvas id="cf">')] + '<canvas id="cf"></canvas>\n<div class="toast" id="toast" role="status"></div>\n'
ICO = lambda d: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' + d + '</svg>'
nav = ('<nav class="bt"><a href="#/" data-nav="home">' + ICO('<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>') + 'Bosh</a>'
 '<a href="#/dars" data-nav="dars">' + ICO('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H3z"/><path d="M3 10h18l-1.6 8.2A2 2 0 0 1 17.4 20H6.6a2 2 0 0 1-2-1.8z"/>') + 'Dars</a>'
 '<a href="#/kurs" data-nav="kurs">' + ICO('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>') + 'Kurs</a>'
 '<a href="#/aplus" data-nav="aplus">' + ICO('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z"/>') + 'A+</a>'
 '<a href="#/profil" data-nav="profil">' + ICO('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>') + 'Profil</a></nav>')
html = '''<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>%(title)s</title>
<link rel="manifest" href="/doyse.webmanifest?v=1">
<meta name="description" content="Doyse.uz — abituriyent, talaba, ustoz va ekspert yuristlar uchun yagona huquqiy ta’lim platformasi: mashqlar, kazuslar, A+ milliy sertifikat tayyorlovi, jonli seminar va amaliy kurslar.">
<meta name="theme-color" content="#F6F5F2">
<link rel="canonical" href="https://doyse.uz">
<link rel="icon" href="/favicon.svg?v=1" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-192.png?v=3">
<link rel="preload" href="/fonts/intert-latin.woff2" as="font" type="font/woff2" crossorigin>
<script src="/tema.js?v=5"></script>
<link rel="stylesheet" href="/%(css)s">
<meta property="og:type" content="website"><meta property="og:url" content="https://doyse.uz"><meta property="og:title" content="%(title)s">
<meta property="og:description" content="Huquq fanlari bo‘yicha o‘yinlar, darslar, A+ sertifikat tayyorlovi va jonli seminar."><meta property="og:image" content="https://doyse.uz/sayt/hero11.jpg"><meta property="og:locale" content="uz_UZ"><meta name="twitter:card" content="summary_large_image">
</head>
<body>
<a class="skip11" href="#vw">Asosiy qismga o‘tish</a>
%(sprite)s
<div class="ap"><aside class="sb" id="sb"></aside><div class="mn">
<header class="tb lg-s"><a class="brand mtb" href="#/" style="display:none"><svg style="width:28px;height:28px"><use href="#logo"/></svg></a><label class="gs"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" placeholder="Mavzu, fan yoki o‘yin qidirish" autocomplete="off"><kbd>⌘K</kbd></label><div class="tbr" id="tbr"></div></header>
<main class="vw" id="vw" tabindex="-1"><div class="sk11" aria-busy="true"><span class="vh11">Yuklanmoqda…</span><i class="sk11h"></i><span class="sk11g"><i></i><i></i><i></i></span></div></main>
</div></div>
%(nav)s
<div class="ov" id="login"></div>
%(pl)s
<script src="/lib/qrcode.min.js?v=10" defer></script>
<script src="/%(yk)s" defer></script>
<script src="/himoya.js?v=3" defer></script>
<style>@media(max-width:900px){.mtb{display:grid!important}}</style>
</body>
</html>
'''
# 13.11 (12-poll 12-qaror): O'yinlar v3 dvigateli Mini App (talaba.html) uchun ham — bitta manba. Mini App'da --c-* tokenlar yo'q:
# ular dvigatel ildizlariga (.o3, .o3ov, .o3play) beriladi; qorong'i — Mini App html.dk sinfi bilan (x.js, Telegram colorScheme).
TK = (R.parents[1] / 'packages/ui/tokens.css').read_text()
tk_l = tk_d = re.search(r':root,html\[data-theme\]\{(.*?)\}', TK, re.S).group(1)   # 15.11: faqat qora tema — bitta blok
(S / 'oyin3core.js').write_text("/* yig'ilgan: dizayn/platforma-v6/oyin3core.js (build_site.py) — Mini App uchun */\n" + (H / 'oyin4art.js').read_text() + '\n' + (H / 'oyin3core.js').read_text() + ''.join('\n' + p.read_text() for p in sorted(H.glob('oyin4g_*.js'))))
(S / 'oyin3.css').write_text("/* yig'ilgan: tokens.css + dizayn/platforma-v6/oyin3.css (build_site.py) — Mini App uchun */\n.o3,.o3ov,.o3play{%s}\nhtml.dk .o3,html.dk .o3ov,html.dk .o3play{%s}\n" % (tk_l, tk_d) + (H / 'oyin3.css').read_text() + '\n' + (H / 'oyin4.css').read_text() + ''.join('\n' + p.read_text() for p in sorted(H.glob('oyin4g_*.css'))))
# 16-poll (12): yengillik — yig'ilgan JS/CSS esbuild bilan siqiladi (manba fayllar o'zgarmaydi; xato bo'lsa build to'xtaydi)
import subprocess
ESB = next(p for p in (R / 'node_modules/.bin/esbuild', R.parents[1] / 'node_modules/.bin/esbuild') if p.exists())   # monorepo: paketlar ildizda
MAPD = R / '.map'; MAPD.mkdir(exist_ok=True)   # 16.11: sourcemap deploydan tashqarida (admin/ustoz kodi ochiq turmasin) — proddagi xato qatorini lokal o'qish uchun
for old in [*S.glob('platforma.*'), *S.glob('mehmon.*'), *S.glob('yukla.*'), *S.glob('ldr.*'), *MAPD.glob('platforma.*'), *MAPD.glob('mehmon.*')]:
    old.unlink()   # eski hashli nusxalar va eski nomsiz platforma.js/css/.map
NAMES = {}
for key, src_ in OUT.items():
    ext = 'css' if key == 'css' else 'js'; nom = 'mehmon' if key == 'mjs' else 'platforma'
    tmp = MAPD / (nom + '.tmp.' + ext)
    tmp.write_text(src_)
    subprocess.run([str(ESB), str(tmp), '--minify', '--log-level=warning', '--allow-overwrite', '--outfile=' + str(tmp)] + (['--sourcemap=external'] if ext == 'js' else []), check=True)
    body = tmp.read_text()
    if ext == 'css':
        body = css_post(body)
    h = hashlib.md5(body.encode()).hexdigest()[:10]
    NAMES[key] = '%s.%s.%s' % (nom, h, ext)
    (S / NAMES[key]).write_text(body)
    tmp.unlink()
    if ext == 'js':
        (MAPD / (nom + '.tmp.js.map')).rename(MAPD / (NAMES[key] + '.map'))
# yuklovchi: sessiya (yoki Telegram tg_init) bo'lsa — to'liq bundle, aks holda mehmon bundle'i. CSP inline skriptni taqiqlaydi — alohida fayl
yk = "(function(){var t=null;try{var q=new URLSearchParams(location.search),g=q.get('tgi');if(g){sessionStorage.setItem('tg_init',g);q.delete('tgi');history.replaceState(null,'',location.pathname+(q+''?'?'+q:'')+location.hash)}}catch(e){}try{var hh=location.hash,i=hh.indexOf('tgWebAppData=');if(i>=0){var v=hh.slice(i+13).split('&')[0];sessionStorage.setItem('tg_init',decodeURIComponent(v));var go=(new URLSearchParams(location.search).get('go')||'').replace(/[^a-z0-9]/g,'');if(go)localStorage.setItem('dy_keyin','#/'+go);else localStorage.removeItem('dy_keyin');history.replaceState(null,'',location.pathname+location.search+'#/'+(go||''))}}catch(e){}try{t=localStorage.getItem('dy_web')||sessionStorage.getItem('tg_init')}catch(e){}if(!t&&/^#\/(fanlar|talaba|doyse|darslar|abituriyent|milliy|daraja|kurs|akademiya|ekspert|ustoz)(\/|\?|$)/.test(location.hash))t=1;var s=document.createElement('script');s.src='/'+(t?'%s':'%s');document.head.appendChild(s)})();\n" % (NAMES['js'], NAMES['mjs'])
NAMES['yk'] = 'ldr.%s.js' % hashlib.md5(yk.encode()).hexdigest()[:10]   # 18.11 hotfix: doyse.uz/y* ni boshqa Cloudflare worker ushlaydi (404 «Not found») — yuklovchi nomi «y» bilan boshlanmasin
(S / NAMES['yk']).write_text(yk)
TITLE = 'Doyse.uz — yuristlar uchun ta’lim platformasi'   # egasi qarori 16.11; st11.js heroT11 bilan bir xil
html = html % {'title': TITLE, 'css': NAMES['css'], 'yk': NAMES['yk'], 'imh': IMH, 'sprite': sprite, 'nav': nav, 'pl': pl}
for a3, b3 in ATAMA:
    html = re.sub(r'(?<![A-Za-z‘’])' + a3, b3, html)
    html = re.sub(r'(?<![A-Za-z‘’])' + 'O' + a3[1:], b3[0].upper() + b3[1:], html)
(S / 'index.html').write_text(html)

print('ok', NAMES, len(css), sum(len(x) for x in js) + len(player), len(html))

# 14.11 (24-poll 20): statik SEO sahifalar — site/fan/** + sitemap
subprocess.run(['node', '--import', './test/_cfstub.mjs', 'scripts/seo_sahifalar.mjs'], cwd=str(R.parent / 'api'), check=True)
