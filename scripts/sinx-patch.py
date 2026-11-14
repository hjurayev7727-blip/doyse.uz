"""Eski DOYSE repodan olingan nusxani monorepo tuzilmasiga keltiradi (scripts/sinx-doyse.sh chaqiradi).
Kirish: T — eski repo nusxasi (bitta papka). Chiqish: T/_api (server), T/_web (sayt), T/_tokens.css (packages/ui uchun).
Har o'zgarish assert bilan: manba kodi o'zgarib, joy topilmasa — jim o'tmaydi, to'xtaydi."""
import json, pathlib, re, shutil, sys

T, ROOT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])

def rep(p, old, new, n=1):
    t = p.read_text()
    assert t.count(old) == n, f"{p.relative_to(T)}: {t.count(old)} ta topildi, {n} kutilgan: {old[:60]}"
    p.write_text(t.replace(old, new))

# ---------- 1) ajratish: site/ va dizayn/ — sayt; qolgani — server ----------
A, W = T / '_api', T / '_web'
W.mkdir(); A.mkdir()
for name in ['site', 'dizayn']:
    shutil.move(str(T / name), str(W / name))
for p in list(T.iterdir()):
    if p.name not in ('_api', '_web'):
        shutil.move(str(p), str(A / p.name))
H = W / 'dizayn/platforma-v6'

# ---------- 2) sayt ----------
B = H / 'build_site.py'
rep(B, "ESB = R / 'node_modules/.bin/esbuild'",
    "ESB = next(p for p in (R / 'node_modules/.bin/esbuild', R.parents[1] / 'node_modules/.bin/esbuild') if p.exists())   # monorepo: paketlar ildizda")
# SEO sahifalar generatori server kodiga tayanadi — u apps/api da turadi
rep(B, "subprocess.run(['node', '--import', './test/_cfstub.mjs', 'scripts/seo_sahifalar.mjs'], cwd=str(R), check=True)",
    "subprocess.run(['node', '--import', './test/_cfstub.mjs', 'scripts/seo_sahifalar.mjs'], cwd=str(R.parent / 'api'), check=True)")
# ranglar va shriftlar — packages/ui (yagona manba); eski repodagi tokens.css o'sha yerga ko'chadi
shutil.move(str(H / 'tokens.css'), str(T / '_tokens.css'))
t = B.read_text(); n = t.count("H / 'tokens.css'"); assert n >= 1, 'build_site.py: tokens.css topilmadi'
B.write_text(t.replace("H / 'tokens.css'", "R.parents[1] / 'packages/ui/tokens.css'"))
(W / '.gitignore').write_text("dizayn/yakuniy/\nsite/video/*.mp4\n!site/video/*-boshi.mp4\n")
(W / 'package.json').write_text(json.dumps({
    'name': '@doyse/web', 'version': '1.0.0', 'private': True,
    'scripts': {'build': 'python3 dizayn/platforma-v6/build_site.py'},
    'dependencies': {'@doyse/ui': '*'}, 'devDependencies': {'esbuild': '^0.28.2'},
}, indent=2) + '\n')

# ---------- 3) server ----------
# CI: faqat serversiz testlar
rep(A / 'test/gate.sh', "\nup() {",
    "\n# monorepo CI: GATE_UNIT=1 — faqat serversiz testlar (port ochilmaydi)\n[ -z \"$GATE_UNIT\" ] || { [ \"$bad\" = 0 ] && echo \"✅ Serversiz testlar o'tdi.\"; exit $bad; }\n\nup() {")
rep(A / 'test/gate.sh', "dizayn/platforma-v6/*.js", "../web/dizayn/platforma-v6/*.js")
# server va testlar saytdagi umumiy fayllarga (score.js va b.) tayanadi
for f in ['src/results.mjs', 'src/sem33.mjs']:
    rep(A / f, "import '../site/score.js';", "import '../../web/site/score.js';")
rep(A / 'scripts/seo_sahifalar.mjs', "new URL('../site/', import.meta.url)", "new URL('../../web/site/', import.meta.url)")
c = 0
for p in sorted((A / 'test').glob('*.mjs')):
    t = p.read_text(); t2 = t.replace("'../site/", "'../../web/site/").replace("'../dizayn/", "'../../web/dizayn/")
    if t2 != t: p.write_text(t2); c += 1
assert c >= 5, f"test: {c} ta fayl o'zgardi, kamida 5 kutilgan"
rep(A / 'test/devserver.mjs', "new URL('../site', import.meta.url)", "new URL('../../web/site', import.meta.url)")   # lokal sayt serveri
rep(A / 'test/o3mini.unit.mjs', "['site/oyin3core.js', 'site/o3mini.js']", "['../web/site/oyin3core.js', '../web/site/o3mini.js']")
rep(A / 'test/retain.test.mjs', "path.join(ROOT, 'site/diploma.html')", "path.join(ROOT, '../web/site/diploma.html')")

# A+ kanali ro'yxatlari umumiy paketdan
p = A / 'src/sayt.mjs'; t = p.read_text()
m = re.search(r"const APLUS_ACTIONS = \[.*?\];[^\n]*\n", t, re.S); assert m, "sayt.mjs: APLUS_ACTIONS topilmadi"
k = re.search(r"for \(const k of \[('[a-z_]+'(, )?)+\]\) if \(b\[k\]", t); assert k, "sayt.mjs: uzatiladigan maydonlar topilmadi"
src_actions = re.findall(r"'([a-z0-9_.]+)'", m.group(0)); src_keys = re.findall(r"'([a-z_]+)'", k.group(0))
pkg = (ROOT / 'packages/api/src/aplus-actions.ts').read_text()
a_blk, k_blk = pkg.split('APLUS_FORWARD_KEYS')[0], pkg.split('APLUS_FORWARD_KEYS')[1]
pkg_actions = re.findall(r'"([a-z0-9_.]+)"', a_blk)
assert pkg_actions == src_actions, f"APLUS_ACTIONS farq qiladi: {set(src_actions) ^ set(pkg_actions)}"
assert re.findall(r'"([a-z_]+)"', k_blk) == src_keys, "uzatiladigan maydonlar farq qiladi"
t = t.replace(m.group(0), "// monorepo: ro'yxatlar bitta joyda — packages/api/src/aplus-actions.ts (A+ ham shuni ishlatadi)\n")
t = t.replace(k.group(0), "for (const k of APLUS_FORWARD_KEYS) if (b[k]")
L = t.split('\n'); i = max(n for n, l in enumerate(L[:60]) if l.startswith('import '))
L.insert(i + 1, "import { APLUS_ACTIONS, APLUS_FORWARD_KEYS } from '@doyse/api/actions';")
p.write_text('\n'.join(L))

p = A / 'package.json'; j = json.loads(p.read_text())
j['name'] = '@doyse/server'; j['private'] = True
j['scripts'].update({'test': 'GATE_UNIT=1 sh test/gate.sh', 'test:gate': 'sh test/gate.sh'})
j.setdefault('dependencies', {}).update({'@anthropic-ai/sdk': '0.133.0', '@doyse/api': '*'})
p.write_text(json.dumps(j, indent=2, ensure_ascii=False) + '\n')
# ---------- 4) monorepo qo'shimchalari (14.11) — eski repoda yo'q; sinx va monorepo ikkalasida bir xil holat ----------
# admin.doyse.uz va mini.doyse.uz (CORS + Worker route), xato → egasiga Telegram (src/xato.mjs). docs/ADMIN-DOMEN.md
def rep1(p, old, new):   # eski repoga keyin qo'shilgan bo'lsa — qayta qo'yilmaydi
    if new not in p.read_text(): rep(p, old, new)
for f in ['src/xato.mjs', 'test/xato.unit.mjs']:
    if not (A / f).exists(): shutil.copy(ROOT / 'apps/api' / f, A / f)
I = A / 'src/index.mjs'
rep1(I, "import { PUBLIC_GOOGLE } from './google.mjs';\n", "import { PUBLIC_GOOGLE } from './google.mjs';\nimport { xatoTg } from './xato.mjs';   // 14.11: ushlanmagan xato → egasiga Telegram\n")
rep1(I, "const ORIGINS = ['https://doyse.uz', 'https://www.doyse.uz', 'https://dosye.pages.dev'];",
     "const ORIGINS = ['https://doyse.uz', 'https://www.doyse.uz', 'https://dosye.pages.dev', 'https://admin.doyse.uz', 'https://mini.doyse.uz'];   // 14.11: admin (Access qulfi ostida), Mini App")
rep1(I, "ctx.waitUntil(logErr(S, 'pay', e)); return", "ctx.waitUntil(logErr(S, 'pay', e)); ctx.waitUntil(xatoTg(env, 'fetch', u.pathname, e)); return")
rep1(I, "ctx.waitUntil(logErr(S, String(b.a || '?'), e)); return reply(req, { err: 'srv' }); }",
     "ctx.waitUntil(logErr(S, String(b.a || '?'), e)); ctx.waitUntil(xatoTg(env, 'fetch', String(b.a || '?'), e)); return reply(req, { err: 'srv' }); }")
rep1(I, "ctx.waitUntil(job().catch(e => logErr(S, 'cron', e)));", "ctx.waitUntil(job().catch(e => Promise.all([logErr(S, 'cron', e), xatoTg(env, 'cron', event.cron, e)])));")
WRAP = """

// 14.11: hech qayerda ushlanmagan xato — javob 500, egasiga Telegram (src/xato.mjs; 1 soatda 1 marta, MUTE/BOT_TOKENsiz jim)
export default {
  async fetch(req, env, ctx) {
    try { return await app.fetch(req, env, ctx); }
    catch (e) { console.error(e?.stack || e); ctx.waitUntil(xatoTg(env, 'fetch', new URL(req.url).pathname, e)); return new Response(JSON.stringify({ err: 'srv' }), { status: 500, headers: { 'Content-Type': 'application/json; charset=utf-8' } }); }
  },
  async scheduled(event, env, ctx) {
    try { return await app.scheduled(event, env, ctx); }
    catch (e) { console.error(e?.stack || e); ctx.waitUntil(xatoTg(env, 'cron', event.cron, e)); }
  }
};
"""
if 'const app = {' not in I.read_text():
    rep(I, "export default {\n  async fetch(req, env, ctx) {", "const app = {\n  async fetch(req, env, ctx) {")
    I.write_text(I.read_text().rstrip('\n') + WRAP)
ROUTES = """compatibility_flags = ["nodejs_als"]
# 14.11 (monorepo): API route'lari shu yerda. Deploy paneldagi (Domains & Routes) ro'yxatni SHU bilan almashtiradi —
# panelda bu yerda yo'q route bo'lsa, avval shu yerga qo'shing (docs/ADMIN-DOMEN.md). workers.dev holati o'zgarmasin: true.
workers_dev = true
routes = [
  { pattern = "doyse.uz/api*", zone_name = "doyse.uz" },
  { pattern = "www.doyse.uz/api*", zone_name = "doyse.uz" },
  { pattern = "admin.doyse.uz/api*", zone_name = "doyse.uz" },
  { pattern = "mini.doyse.uz/api*", zone_name = "doyse.uz" },
]
"""
rep1(A / 'wrangler.toml', 'compatibility_flags = ["nodejs_als"]\n', ROUTES)
rep1(A / 'test/gate.sh', "zanjir.unit.mjs; do", "zanjir.unit.mjs xato.unit.mjs; do")
R = W / 'site/_redirects'
if '/admin ' not in R.read_text(): R.write_text(R.read_text().rstrip('\n') + "\n# 14.11: admin bo'limiga qisqa havola (admin.doyse.uz/ da admin.js o'zi #/admin ga o'tkazadi — _redirects domenni ajrata olmaydi)\n/admin /#/admin 302\n")
rep1(W / 'dizayn/platforma-v6/admin.js', "var AK=null,AKL=false,ATAB='navbat',AD={};",
     "if(/^admin\\./.test(location.hostname)&&!location.hash)history.replaceState(null,'','#/admin');   // 14.11: admin.doyse.uz — darhol admin bo'limi\nvar AK=null,AKL=false,ATAB='navbat',AD={};")

print("sinx-patch: ajratildi (api, web), tokenlar packages/ui ga, yo'llar ulandi")
