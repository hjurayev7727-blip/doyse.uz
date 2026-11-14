"""Eski DOYSE repodan olingan nusxaga monorepo o'zgarishlarini qayta qo'yadi (scripts/sinx-doyse.sh chaqiradi).
Har o'zgarish assert bilan: manba kodi o'zgarib, joy topilmasa — jim o'tmaydi, to'xtaydi."""
import json, pathlib, re, sys

D = pathlib.Path(sys.argv[1])

def rep(path, old, new):
    p = D / path; t = p.read_text()
    assert t.count(old) == 1, f"{path}: joy topilmadi yoki bir nechta: {old[:50]}"
    p.write_text(t.replace(old, new))

# 1) esbuild repo ildizidagi node_modules dan ham topilsin
rep('dizayn/platforma-v6/build_site.py', "ESB = R / 'node_modules/.bin/esbuild'",
    "ESB = next(p for p in (R / 'node_modules/.bin/esbuild', R.parents[1] / 'node_modules/.bin/esbuild') if p.exists())   # monorepo: paketlar ildizda")

# 2) CI: faqat serversiz testlar
rep('test/gate.sh', "\nup() {",
    "\n# monorepo CI: GATE_UNIT=1 — faqat serversiz testlar (port ochilmaydi)\n[ -z \"$GATE_UNIT\" ] || { [ \"$bad\" = 0 ] && echo \"✅ Serversiz testlar o'tdi.\"; exit $bad; }\n\nup() {")

# 3) A+ kanali ro'yxatlari umumiy paketdan
p = D / 'src/sayt.mjs'; t = p.read_text()
m = re.search(r"const APLUS_ACTIONS = \[.*?\];[^\n]*\n", t, re.S); assert m, "sayt.mjs: APLUS_ACTIONS topilmadi"
import_keys = re.search(r"for \(const k of \[('[a-z_]+'(, )?)+\]\) if \(b\[k\]", t); assert import_keys, "sayt.mjs: uzatiladigan maydonlar topilmadi"
# paketdagi ro'yxat manbadagi bilan bir xilmi — farq bo'lsa to'xtaydi (ro'yxat avval paketda yangilanadi)
src_actions = re.findall(r"'([a-z0-9_.]+)'", m.group(0)); src_keys = re.findall(r"'([a-z_]+)'", import_keys.group(0))
pkg = (pathlib.Path(sys.argv[2]) / 'packages/api/src/aplus-actions.ts').read_text()
a_blk, k_blk = pkg.split('APLUS_FORWARD_KEYS')[0], pkg.split('APLUS_FORWARD_KEYS')[1]
pkg_actions = re.findall(r'"([a-z0-9_.]+)"', a_blk)
assert pkg_actions == src_actions, f"APLUS_ACTIONS farq qiladi: {set(src_actions) ^ set(pkg_actions)}"
assert re.findall(r'"([a-z_]+)"', k_blk) == src_keys, "uzatiladigan maydonlar farq qiladi"
t = t.replace(m.group(0), "// monorepo: ro'yxatlar bitta joyda — packages/api/src/aplus-actions.ts (A+ ham shuni ishlatadi)\n")
t = t.replace(import_keys.group(0), "for (const k of APLUS_FORWARD_KEYS) if (b[k]")
L = t.split('\n'); i = max(n for n, l in enumerate(L[:60]) if l.startswith('import '))
L.insert(i + 1, "import { APLUS_ACTIONS, APLUS_FORWARD_KEYS } from '@huquq/api/actions';")
p.write_text('\n'.join(L))

# 4) package.json
p = D / 'package.json'; j = json.loads(p.read_text())
j['name'] = '@huquq/doyse'; j['private'] = True
j['scripts'].update({'build': 'python3 dizayn/platforma-v6/build_site.py', 'test': 'GATE_UNIT=1 sh test/gate.sh', 'test:gate': 'sh test/gate.sh'})
j.setdefault('dependencies', {}).update({'@anthropic-ai/sdk': '0.133.0', '@huquq/api': '*'})
p.write_text(json.dumps(j, indent=2, ensure_ascii=False) + '\n')
print('sinx-patch: 4 o\'zgarish qo\'yildi')
