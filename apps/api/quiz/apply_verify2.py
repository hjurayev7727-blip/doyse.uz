# Manba (MANBA.md) tekshiruvi natijalarini manba_*.json ga qo'llash: python3 quiz/apply_verify2.py
import json, glob, os
D = os.path.dirname(os.path.abspath(__file__)) + '/v2/'
for vf in sorted(glob.glob(D + 'verify2_m*.json')):
    rng = os.path.basename(vf)[8:-5]; mf = D + 'manba_' + rng + '.json'
    if not os.path.exists(mf): continue
    items = json.load(open(mf)); n = 0
    for v in json.load(open(vf)):
        if v.get('verdict') != 'fix' or not v.get('fix'): continue
        x = items[v['i']]
        if v['fix'].get('q'): x['q'] = v['fix']['q']
        if 's' in v['fix']: x['s'] = v['fix']['s']
        n += 1
    json.dump(items, open(mf, 'w'), ensure_ascii=False, indent=1); print(rng, n)
