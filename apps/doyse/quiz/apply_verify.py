# Quiz v2: mustaqil tekshiruv natijalarini qo'llash. python3 quiz/apply_verify.py
#   verify_*.json: fix → q/o/e almashtiriladi (t, a, lvl, k saqlanadi); drop → v2/drop.json (bankdan chiqariladi, ro'yxat o'qituvchiga)
import json, glob, os
D = os.path.dirname(os.path.abspath(__file__)) + '/v2/'
drop = json.load(open(D + 'drop.json')) if os.path.exists(D + 'drop.json') else []
log = {'fix': 0, 'drop': 0, 'ok': 0}; dropped = []
for vf in sorted(glob.glob(D + 'verify_m*.json')):
    rng = os.path.basename(vf)[7:-5]; bf = D + 'bank_' + rng + '.json'
    bank = json.load(open(bf)); ver = json.load(open(vf))
    for v in ver:
        i = v.get('i'); 
        if i is None or i >= len(bank): continue
        x = bank[i]
        if v['verdict'] == 'fix' and v.get('fix'):
            f = v['fix']
            if isinstance(f.get('o'), list) and len(f['o']) == 4 and f.get('q'):
                x['q'], x['o'] = f['q'], f['o']
                if f.get('e'): x['e'] = f['e']
                log['fix'] += 1
        elif v['verdict'] == 'drop':
            drop.append(x['q']); dropped.append({'t': x['t'], 'q': x['q'], 'sabab': v.get('reason', '')}); log['drop'] += 1
        else: log['ok'] += 1
    json.dump(bank, open(bf, 'w'), ensure_ascii=False, indent=1)
json.dump(sorted(set(drop)), open(D + 'drop.json', 'w'), ensure_ascii=False, indent=1)
json.dump(dropped, open(D + 'dropped_report.json', 'w'), ensure_ascii=False, indent=1)
print(log)
