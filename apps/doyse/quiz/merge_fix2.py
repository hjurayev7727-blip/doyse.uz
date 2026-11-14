# 570 savol tuzatishlari (i18n/fix2/mXX.json, tekshiruvdan keyin) → i18n/fix/mXX.json + quiz/izoh_*.json (iz2) + Excel hisobot
# python3 quiz/merge_fix2.py  → keyin: node i18n/fix/apply.mjs && node i18n/check.mjs && node i18n/build.mjs && node quiz/build.mjs
import json, glob, os, re, subprocess
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
dump = {}
for line in subprocess.run(['node', D + '/quiz/dump.mjs'] + ['m%02d' % i for i in range(1, 16)], capture_output=True, text=True, env={**os.environ, 'PATH': os.path.expanduser('~/.local/node/bin') + ':' + os.environ['PATH']}).stdout.splitlines():
    q = json.loads(line); dump[q['id']] = q
rows, drops, iz2 = [], [], {}
for f in sorted(glob.glob(D + '/i18n/fix2/m[0-9][0-9].json')):
    m = os.path.basename(f)[:3]; fx = json.load(open(f))
    tgt = D + '/i18n/fix/' + m + '.json'; old = json.load(open(tgt)) if os.path.exists(tgt) else {'mission': m, 'items': []}
    byid = {x['id']: x for x in old.get('items', [])}
    for it in fx.get('items', []):
        if it.get('verdict') == 'drop': drops.append((it['id'], it.get('why', ''), it.get('basis', ''))); continue
        if it.get('verdict') != 'fixed': continue
        prev = byid.get(it['id'], {'id': it['id'], 'uz': {}, 'ru': {}, 'en': {}})
        for L in ('uz', 'ru', 'en'): prev.setdefault(L, {}).update(it.get(L, {}))
        prev.update({'verdict': 'fixed', 'basis': it.get('basis', ''), 'why': it.get('why', '')}); byid[it['id']] = prev
        if it.get('iz2'): iz2[it['id']] = it['iz2']
        q = dump.get(it['id'], {})
        for k, v in it.get('uz', {}).items(): rows.append((it['id'], q.get('typ', ''), k, json.dumps(q.get(k), ensure_ascii=False) if not isinstance(q.get(k), str) else q.get(k), json.dumps(v, ensure_ascii=False) if not isinstance(v, str) else v, it.get('why', ''), it.get('basis', '')))
    old['items'] = list(byid.values()); json.dump(old, open(tgt, 'w'), ensure_ascii=False, indent=1)
for f in sorted(glob.glob(D + '/quiz/izoh_*.json')):
    d = json.load(open(f)); ch = 0
    for k in list(d):
        if k in iz2: d[k] = iz2[k]; ch += 1
    json.dump(d, open(f, 'w'), ensure_ascii=False, indent=1)
json.dump([x[0] for x in drops], open(D + '/quiz/drop570.json', 'w'), ensure_ascii=False, indent=1)
try:
    import openpyxl
    from openpyxl.styles import Alignment, Font
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'O‘zgarishlar'
    ws.append(['ID', 'Tur', 'Maydon', 'Eski', 'Yangi', 'Sabab', 'Asos (JK)'])
    for r in rows: ws.append(list(r))
    ws2 = wb.create_sheet('Olib tashlangan'); ws2.append(['ID', 'Sabab', 'Asos']); [ws2.append(list(x)) for x in drops]
    for w in (ws, ws2):
        for c in w[1]: c.font = Font(bold=True)
        for col, wd in zip('ABCDEFG', (10, 7, 9, 60, 60, 50, 40)): w.column_dimensions[col].width = wd
        for row in w.iter_rows(min_row=2):
            for c in row: c.alignment = Alignment(wrap_text=True, vertical='top')
    wb.save(D + '/quiz/DOYSE_570_tuzatishlar.xlsx')
except ImportError: print('openpyxl yo‘q — Excel yaratilmadi')
print('o‘zgargan maydonlar:', len(rows), '· savollar:', len({r[0] for r in rows}), '· olib tashlash:', len(drops), '· iz2:', len(iz2))
