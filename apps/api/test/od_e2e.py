# -*- coding: utf-8 -*-
"""Ochiq dars — to'liq E2E (30.10): doska (1920×1080, video) + Mini App pult (telefon) + 28 virtual talaba.
Ishga tushirish (sandboxdan tashqarida): PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-501/pw python3 test/od_e2e.py <chiqish papkasi> [site_url]
Oldindan: sh test/reset.sh; wrangler dev (8817) + node test/devserver.mjs (8798, UP=8817).
Tekshiradi: bitta «Keyingi» oqimi, blits (o'yin) va qaytish, zaxira duel, qayta yuklash, internet uzilishi, tez bosish, har tugma qaytadi, xato yo'qligi."""
import json, os, random, sys, time, urllib.request
from playwright.sync_api import sync_playwright

OUT = sys.argv[1]
SITE = sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8798'
API = SITE + '/api'
os.makedirs(OUT, exist_ok=True)
R, SHOTS, ERR, OFF, HTTPX, QADAM = [], [], [], [0], [], ['boshlanish']


def api(o, n=0):
    req = urllib.request.Request(API, data=json.dumps(o).encode(), headers={'Content-Type': 'text/plain'})
    try: return json.loads(urllib.request.urlopen(req, timeout=30).read())
    except urllib.error.HTTPError as e:
        HTTPX.append(f"{time.strftime('%H:%M:%S')} {o.get('a')} → {e.code} (oldingi qadam: {QADAM[0]})"); print('  ! HTTP', e.code, o.get('a'), 'qadam:', QADAM[0], flush=True)
        if n < 2: time.sleep(1); return api(o, n + 1)   # test davom etsin; xato baribir hisobotda
        return {'err': 'http'}


def chk(nom, shart, izoh=''):
    QADAM[0] = time.strftime('%H:%M:%S') + ' ' + nom[:40]
    R.append((nom, bool(shart), str(izoh)[:300]))
    print(('✓ ' if shart else '✗ ') + nom + ('' if shart else '  :: ' + str(izoh)[:300]), flush=True)


GURUH = {1: ['Javohir Botirboyev', 'Javoxir Jaxongirov', 'Farruxxo‘ja Mamatov', 'Shaxnoza Abduxakimova', 'Amira Axmedova', 'Shabbona Husanova', 'Robiya Ikromova'],
         2: ['Sunnatillo Mubinov', 'Mubinabonu Ismoilova', 'Bekali Mardaliyev', 'Azamat Obilov', 'Madina Muxamedova', 'Odina Normatova', 'Durdonaxon Raimjonova'],
         3: ['Samandar Qosimov', 'Visola Xolmurodova', 'Otajon Rashidov', 'Ibrohim Shokirov', 'Davronbek Suvonqulov', 'Marjona Ortiqova', 'Guzal Toxirova'],
         4: ['Gulzoda Xudoyorova', 'Jafarxon Usmonov', 'Ilhamitdin Kamalatdinov', 'Rasulbek Abdullayev', 'Boisxon Akromxo‘jayev', 'Zarnigor O‘ralova', 'Xolida O‘ralova']}
TALABA = [(g, n, ('s%02d' % (i * 7 + j)).ljust(14, 'x')) for i, g in enumerate(GURUH) for j, n in enumerate(GURUH[g])]
ANIQ = {1: .8, 2: .7, 3: .6, 4: .5}   # guruh bo'yicha to'g'ri javob ehtimoli

tok = api({'a': 'login', 'pw': 'testparol1'})['tok']
A = lambda o: api({'tok': tok, **o})
o = A({'a': 'ses.open', 'gr': '103', 'mid': 'm08', 'drv': 1, 'od': 1, 'quiet': 1, 'ag': ['1-guruh', '2-guruh', '3-guruh', '4-guruh'], 'plan': [{'k': 'Q', 'n': 10}]})
ROOM = o['room']; K = A({'a': 'ses.pult', 'room': ROOM})['odk']
chk('Seminar «Ochiq dars» rejimida ochildi (sinov, xabarsiz)', ROOM and K, o)
for g, n, sid in TALABA:
    r = api({'a': 'join', 'room': ROOM, 'sid': sid, 'team': f'{g}-guruh', 'name': n})
    if r.get('err'): chk('talaba kirdi: ' + n, False, r)
chk('28 talaba 4 guruhga kirdi', A({'a': 'ses.pult', 'room': ROOM})['cnt']['all'] >= 28, A({'a': 'ses.pult', 'room': ROOM})['cnt'])

dev = ''.join(random.choice('abcdefghijklmnopqrstuvwxyz0123456789') for _ in range(32))
c = api({'a': 'dk.qr', 'dev': dev}); A({'a': 'dk.pair', 'scan': 'dk_' + c['code']}); pl = api({'a': 'dk.poll', 'dev': dev})
DK_INIT = "localStorage.setItem('dyD_dev', %s); localStorage.setItem('dyD_tok', %s);" % (json.dumps(json.dumps(dev)), json.dumps(json.dumps({'t': pl['tok'], 'exp': pl['exp'], 'v': 1})))

st = lambda: (api({'a': 'od.get', 'k': K}).get('st') or {})


def stb():   # barqaror holat: dars ekrani pultga yetkazilgan (ketma-ket ikki o'qish bir xil)
    a = st()
    for _ in range(10):
        time.sleep(0.9); b = st()
        if b.get('i') == a.get('i'): return b
        a = b
    return a
P = lambda: A({'a': 'ses.pult', 'room': ROOM})
n_shot = [0]


def shot(nom, izoh=''):
    QADAM[0] = time.strftime('%H:%M:%S') + ' skrinshot ' + nom
    n_shot[0] += 1; b = '%02d_%s' % (n_shot[0], nom)
    dk.screenshot(path=os.path.join(OUT, b + '_doska.png')); pu.screenshot(path=os.path.join(OUT, b + '_pult.png'))
    SHOTS.append((b, nom, izoh))


def bos(kutish=1.3):
    pu.locator('#odk').click(); time.sleep(kutish)


def odk_matn():
    try: return pu.locator('#odk').inner_text(timeout=4000)
    except Exception: return ''


def oyin(belgi, test_pauza=False, test_reload=False, test_poyga=False):
    for qn in range(16):
        pp = P(); s = pp['st']
        if s['ph'] != 'q': return
        key = (s['si'], s['idx']); print('  ·', belgi, 'savol', s['idx'] + 1, flush=True)
        if not s.get('reveal') and pp.get('q'):
            for g, n, sid in TALABA:
                v = pp['q']['c'] if random.random() < ANIQ[g] else (pp['q']['c'] + 1) % 4
                api({'a': 'ans', 'room': ROOM, 'sid': sid, 'q': pp['q']['id'], 'v': v, 'ms': random.randint(2000, 14000)})
            if test_pauza and qn == 2:
                pu.click('text=⏸ Pauza'); time.sleep(2); a = P()['st']['pz']; pu.click('text=▶ Davom'); time.sleep(2); b = P()['st']['pz']
                chk('Pauza bosiladi va davom etadi (qotmaydi)', a == 1 and b == 0, (a, b))
            if test_reload and qn == 4:
                dk.reload(); dk.wait_for_timeout(6000); chk('O‘yin paytida doska qayta yuklandi → o‘yin davom etmoqda', P()['st']['ph'] == 'q' and not dars_korinadi())
            time.sleep(1.0); bos(1.2)   # javobni ochish (ustoz)
            if qn == 0: shot(belgi + '_javob', 'Javob ochildi — to‘g‘ri variant va foizlar')
        for _ in range(24):   # avtomatik o'tishni kutish
            s2 = P()['st']
            if s2['ph'] != 'q' or (s2['si'], s2['idx']) != key: break
            time.sleep(0.5)


def dars_korinadi():
    return dk.evaluate("(()=>{const f=document.getElementById('odf');return !!f&&f.style.display!=='none'})()")


def ichki(js):   # doska ichidagi Dars.html
    f = dk.frame_locator('#odf'); return dk.frames[1].evaluate(js) if len(dk.frames) > 1 else None


with sync_playwright() as p:
    br = p.chromium.launch()
    cd = br.new_context(viewport={'width': 1920, 'height': 1080}, record_video_dir=os.path.join(OUT, '_video'), record_video_size={'width': 1280, 'height': 720})
    cd.add_init_script(DK_INIT)
    dk = cd.new_page()
    cp = br.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
    pu = cp.new_page()
    for pg, nm in ((dk, 'doska'), (pu, 'pult')):
        pg.on('pageerror', lambda e, nm=nm: ERR.append(f'{nm}: {e}'))
        pg.on('console', lambda m, nm=nm: ERR.append(f'{nm} console: {m.text}') if m.type == 'error' and 'favicon' not in m.text and 'INTERNET_DISCONNECTED' not in m.text and not (OFF[0] and 'Failed to fetch' in m.text) else None)   # internet uzilishi testining kutilgan izi

    dk.goto(SITE + '/doska.html'); dk.wait_for_timeout(5000)
    chk('Doska ulandi va dars ekrani chiqdi', dars_korinadi(), dk.url)
    pu.goto(SITE + '/panel.html'); pu.fill('input[type=password]', 'testparol1'); pu.click('text=Kirish'); pu.wait_for_timeout(2500)
    pu.evaluate(f"semSet({{room:'{ROOM}',mode:'lobby'}});go('sem')"); pu.wait_for_selector('#odk', timeout=15000); time.sleep(1.5)
    chk('Pultda yagona «Keyingi» tugmasi, DOYSE xavfli tugmalari yo‘q', pu.locator('#odk').is_visible() and pu.locator('text=Reyting').count() == 0 and pu.locator('text=Katta QR').count() == 0)
    shot('lobbi', 'Lobbi: doskada dars, telefonda yagona boshqaruv')

    # ── dars ekranlari bo'ylab: har bosqich birinchi ekrani — skrinshot
    seen, sakrash, guard = set(), [], 0
    while True:
        s = st(); guard += 1
        if s.get('gm') or guard > 40: break
        if s.get('b') not in seen:
            seen.add(s.get('b')); shot('b%d' % s.get('b', 0), s.get('t', ''))
        if s.get('b') == 2 and 'sx' not in seen:   # sxema ochiladi-yopiladi (pultdan)
            seen.add('sx'); pu.click('text=▦ Sxema'); time.sleep(1.6); a = dk.frames[1].evaluate("document.getElementById('sx').classList.contains('on')")
            shot('sxema', 'Tayanch sxema — pultdan ochildi'); pu.click('text=▦ Sxema'); time.sleep(1.6); b = dk.frames[1].evaluate("document.getElementById('sx').classList.contains('on')")
            chk('Sxema: ochiladi va yopiladi (qotmaydi)', a and not b, (a, b))
        if s.get('b') == 3 and 'tez' not in seen:   # tez bosish: 5 marta → bir qadam
            seen.add('tez'); i0 = stb()['i']
            for _ in range(5): pu.locator('#odk').click(no_wait_after=True); time.sleep(0.08)
            time.sleep(1.5); chk('Tez bosish: 5 marta bosildi → 1 ekran oldinga', stb()['i'] == i0 + 1, (i0, st()['i']))
            time.sleep(0.6); pu.click('text=◀'); chk('◀ orqaga ishlaydi', stb()['i'] == i0, st()['i'])
            tm = lambda: dk.frames[1].evaluate("document.getElementById('tmr').textContent")   # doskadagi taymer
            pu.locator('.chip:has-text("⏯")').click(); time.sleep(2.5); t1 = tm(); time.sleep(2.5); t2 = tm()
            pu.locator('.chip:has-text("⏯")').click(); time.sleep(2.5); t3 = tm(); time.sleep(2.5); t4 = tm()
            chk('Taymer: yuradi va to‘xtaydi', t1 != t2 and t3 == t4, (t1, t2, t3, t4))
        if s.get('b') == 4 and 'rl' not in seen:   # doska qayta yuklandi; keyin brauzer xotirasi ham o'chdi (noutbuk almashdi)
            seen.add('rl'); i0 = stb()['i']; dk.reload(); dk.wait_for_timeout(6000)
            chk('Doska qayta yuklandi → o‘sha ekran', dars_korinadi() and st()['i'] == i0, (i0, st().get('i')))
            dk.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ochiqdars')).forEach(k=>localStorage.removeItem(k))"); dk.reload(); dk.wait_for_timeout(6500)
            chk('Brauzer xotirasi o‘chdi → holat serverdan tiklandi', st()['i'] == i0, (i0, st().get('i')))
            pu.reload(); pu.wait_for_timeout(4000)
            if not pu.locator('#odk').count(): pu.evaluate("go('sem')"); pu.wait_for_timeout(3000)
            chk('Telefon (Mini App) qayta yuklandi → pult qaytdi', pu.locator('#odk').count() == 1)
        if s.get('b') == 5 and 'net' not in seen:   # doska 15 s internetsiz, shu orada 2 marta «Keyingi»
            seen.add('net'); i0 = stb()['i']; OFF[0] = 1; cd.set_offline(True); bos(1.6); bos(1.6); time.sleep(12); cd.set_offline(False); time.sleep(6); OFF[0] = 0
            chk('Doska internetsiz qoldi → qaytgach 2 buyruq bajarildi', stb()['i'] == i0 + 2, (i0, st().get('i')))
            pu.click('text=Javob'); time.sleep(2.5); sh = pu.frame_locator('#odsh iframe'); sh.locator('nav button[data-s=j]').click(); time.sleep(2)
            jb = sh.locator('[data-kz]').first
            if jb.count(): jb.click(); time.sleep(2.5); chk('Javob kaliti (telefonda) → doskada qator ochildi', any(x['o'] for x in (st().get('j') or {}).get('r', [])), st().get('j'))
            else: chk('Javob kaliti himoya ekranida', False, st().get('t'))
            sh.locator('nav button[data-s=ball]').click(); time.sleep(1); inp = sh.locator('input[data-k=jig][data-g="2"]'); inp.fill('8'); inp.dispatch_event('change'); time.sleep(3)
            chk('Ball telefondan → tabloda', (st().get('sc') or {}).get('jig', [0, 0])[1] == 8, (st().get('sc') or {}).get('jig'))
            shot('javob_ball', 'Telefonda javob kaliti va ball; doskada lenta yirtildi')
            pu.click('text=✕ Yopish'); time.sleep(1)
        bos()
    time.sleep(2); chk('Blits ekraniga yetildi, tugma «Blitsni boshlash»', st().get('gm') == 1 and 'Blits' in odk_matn(), (st(), odk_matn()))
    shot('blits_oldi', 'Blits ekrani: «Keyingi» endi o‘yinni boshlaydi')

    # ── blits: DOYSE o'yini, 28 talaba javob beradi
    bos(3); pp = P()
    chk('Blits boshlandi: doskada DOYSE o‘yini, tepada dars lentasi', pp['st']['ph'] == 'q' and not dars_korinadi() and dk.evaluate("!!document.getElementById('odl')&&document.getElementById('odl').style.display!=='none'"), pp['st'])
    shot('blits_savol', 'Blits savoli doskada, lenta «6-bosqich · Blits»')
    oyin('blits', test_pauza=True, test_reload=True)
    pp = P(); chk('Blits yakunlandi (bosqich natijasi), seminar yopilmadi', pp['st']['ph'] == 'se' and not pp['st']['ended'], pp['st'])
    chk('Tugma «Darsga qaytish»', 'Darsga' in odk_matn(), odk_matn())
    shot('blits_natija', 'Blits natijasi: TOP-5, guruhlar')
    bos(5)
    s = st(); chk('Darsga qaytdi → «Blits balli» ekrani, ballar avtomatik', dars_korinadi() and 'Blits' in s.get('t', '') and any((s.get('sc') or {}).get('blits', [])), s)
    shot('blits_ball', 'Darsga qaytdi: blits balli DOYSE natijasidan avtomatik')

    # ── 7-bosqichgacha, so'ng zaxira duel
    for _ in range(12):
        if st().get('b') == 7: break
        bos()
    i_duel = st()['i']
    pu.click('text=➕ Zaxira o‘yin'); time.sleep(1); pu.click('text=⚔️ Duel'); time.sleep(1); pu.click('.xcf .xbtns button:not(.gh)'); time.sleep(3)
    pp = P(); chk('Zaxira Duel boshlandi (tasdiq bilan)', pp['st']['ph'] == 'q' and pp['st']['kind'] == 'D', pp['st'])
    shot('duel', 'Zaxira o‘yin: Duel, tepada «Zaxira o‘yin · Duel»')
    oyin('duel')
    chk('Duel yakunlandi', P()['st']['ph'] == 'se', P()['st'])
    shot('duel_natija', 'Duel natijasi')
    bos(5); chk('Duel → darsga qaytdi, o‘sha ekrandan davom', dars_korinadi() and st()['i'] == i_duel, (i_duel, st().get('i')))

    # ── qolgan ekranlar oxirigacha
    for _ in range(12):
        s = st()
        if 'podium' in s.get('t', '').lower() or 'Bosh tergovchilar' in s.get('t', ''): shot('podium', 'Podium va «Ish yopildi»'); time.sleep(4)
        if s.get('i', 0) >= s.get('n', 99) - 1: break
        bos()
    s = st(); chk('Dars oxirgi ekranga yetdi', s.get('i') == s.get('n', 0) - 1, s)
    shot('yakun', s.get('t', ''))
    chk('Seminar butun dars davomida ochiq qoldi', not P()['st']['ended'])
    chk('Doska va pultda JavaScript xatosi yo‘q', not ERR, ERR[:6])
    chk('Serverda 500 xatosi yo‘q', not HTTPX, HTTPX[:10])
    A({'a': 'ses.cmd', 'room': ROOM, 'c': 'end'})
    cd.close(); cp.close(); br.close()

json.dump({'r': R, 'shots': SHOTS, 'err': ERR}, open(os.path.join(OUT, 'natija.json'), 'w'), ensure_ascii=False, indent=1)
print(f"\nJAMI: {sum(1 for x in R if x[1])}/{len(R)} o'tdi")
