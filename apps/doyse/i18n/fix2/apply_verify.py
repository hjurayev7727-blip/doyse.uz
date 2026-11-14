# 570 audit: mustaqil tekshiruv natijalarini fix2/mXX.json ga qo'shish. python3 i18n/fix2/apply_verify.py
#   fix → maydonlar ustiga yoziladi; drop → verdict 'drop' (ro'yxat o'qituvchiga); ok_flags.suggested → yangi 'fixed' band
import json, glob, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
files = {}
def mf(i):
    m = i[:3]
    if m not in files: files[m] = json.load(open(D + m + '.json'))
    return files[m]
def find(i):
    f = mf(i)
    for x in f['items']:
        if x['id'] == i: return x
    x = {'id': i, 'verdict': 'fixed', 'uz': {}, 'ru': {}, 'en': {}}; f['items'].append(x); return x
log = {'fix': 0, 'drop': 0, 'flag': 0}
for vf in sorted(glob.glob(D + 'verify_*.json')):
    v = json.load(open(vf))
    for r in v.get('fixed', []):
        x = find(r['id'])
        if r['verdict'] == 'fix' and r.get('fix'):
            for L in ('uz', 'ru', 'en'): x.setdefault(L, {}).update(r['fix'].get(L, {}))
            if r['fix'].get('iz2'): x['iz2'] = r['fix']['iz2']
            x['why'] = (x.get('why', '') + ' | Tekshiruvchi: ' + r.get('reason', '')).strip(' |'); log['fix'] += 1
        elif r['verdict'] == 'drop':
            x['verdict'] = 'drop'; x['why'] = r.get('reason', ''); log['drop'] += 1
    for r in v.get('ok_flags', []):
        s = r.get('suggested')
        if not s: continue
        x = find(r['id']); x['verdict'] = 'fixed'
        for L in ('uz', 'ru', 'en'): x.setdefault(L, {}).update(s.get(L, {}))
        x.setdefault('why', r.get('problem', '')); x.setdefault('basis', ''); log['flag'] += 1
for m, f in files.items(): json.dump(f, open(D + m + '.json', 'w'), ensure_ascii=False, indent=1)
print(log)
