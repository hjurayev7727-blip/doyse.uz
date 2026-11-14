# MANBA.md (2026-10-04): soddalashtirilgan stemlar (fix3) + tekshiruvchi tuzatishlari -> i18n/fix/mXX.json; manba tuzatishlari -> i18n/manba/mXX.json
# python3 i18n/fix3/merge.py  → keyin: node i18n/fix/apply.mjs && node i18n/check.mjs && node i18n/build.mjs && node quiz/build.mjs
import json, glob, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'; R = D + '../'
items = {}   # id -> {uz,ru,en,why}
for f in sorted(glob.glob(D + 'm[0-9][0-9].json')):
    for it in json.load(open(f)).get('items', []): items[it['id']] = it
ver = [json.load(open(f)) for f in sorted(glob.glob(D + 'verify_*.json'))]
for v in ver:
    for r in v.get('fix3', []):
        if r.get('verdict') == 'fix' and r.get('fix') and r['id'] in items:
            for L in ('uz', 'ru', 'en'): items[r['id']].setdefault(L, {}).update(r['fix'].get(L, {}))
    for r in v.get('extra', []):
        if r.get('fix'):
            x = items.setdefault(r['id'], {'id': r['id'], 'verdict': 'fixed', 'why': r.get('reason', ''), 'uz': {}, 'ru': {}, 'en': {}})
            for L in ('uz', 'ru', 'en'): x.setdefault(L, {}).update(r['fix'].get(L, {}))
    for r in v.get('manba', []):
        mf = R + 'manba/' + r['id'][:3] + '.json'; m = json.load(open(mf)); m[r['id']] = r.get('s', ''); json.dump(m, open(mf, 'w'), ensure_ascii=False, indent=1)
n = 0
for id_, it in items.items():
    tgt = R + 'fix/' + id_[:3] + '.json'; fx = json.load(open(tgt))
    prev = next((x for x in fx['items'] if x['id'] == id_), None)
    if prev is None: prev = {'id': id_, 'uz': {}, 'ru': {}, 'en': {}}; fx['items'].append(prev)
    for L in ('uz', 'ru', 'en'): prev.setdefault(L, {}).update(it.get(L, {}))
    prev['verdict'] = 'fixed'; prev['why'] = (prev.get('why', '') + ' | Manba qarori: ' + it.get('why', '')).strip(' |')
    json.dump(fx, open(tgt, 'w'), ensure_ascii=False, indent=1); n += 1
print('stem:', n)
