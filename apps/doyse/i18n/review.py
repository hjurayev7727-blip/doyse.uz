# Tarjimalarni ko'rib chiqish uchun Excel: python3 i18n/review.py -> i18n/DOYSE_tarjima_tekshiruv.xlsx
# Varaqlar: Savollar (har maydon alohida qator), Dalillar, Syujet, Interfeys, Izohlar (⚠ — manbani tekshirish kerak).
import json, os, re
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill

D = os.path.dirname(os.path.abspath(__file__))
src = {m: json.load(open(f'{D}/src/{m}.json')) for m in [f'm{i:02d}' for i in range(1, 16)]}
tr = {(m, L): json.load(open(f'{D}/out/{m}.{L}.json')) for m in src for L in ('ru', 'en')}
notes = open(f'{D}/NOTES.md').read()
flag_ids = set(re.findall(r'm\d\d[a-z]_\d+|m\d\de\d', ' '.join(l for l in notes.splitlines() if '⚠' in l)))

wb = Workbook()
wrap = Alignment(wrap_text=True, vertical='top')
head = Font(bold=True, color='FFFFFF'); fill = PatternFill('solid', fgColor='1F2937'); warn = PatternFill('solid', fgColor='FFF4CC')
TYP = {'tf': 'To‘g‘ri/Noto‘g‘ri', 'err': 'Xatoni top', 'mc': 'Test', 'multi': 'Bir nechta', 'num': 'Raqam', 'ev': 'Dalil', 'sort': 'Saralash'}

def sheet(ws, cols, widths):
    ws.append(cols)
    for i, w in enumerate(widths): ws.column_dimensions[chr(65 + i)].width = w
    for c in ws[1]: c.font = head; c.fill = fill
    ws.freeze_panes = 'A2'

ws = wb.active; ws.title = 'Savollar'
sheet(ws, ['ID', 'Missiya', 'Tur', 'Maydon', 'O‘zbekcha (asl)', 'Русский', 'English', '⚠', 'Tuzatish / izoh'], [11, 8, 12, 9, 60, 60, 60, 4, 30])
for m, s in src.items():
    for qid, q in s['q'].items():
        ru, en = tr[(m, 'ru')]['q'].get(qid, {}), tr[(m, 'en')]['q'].get(qid, {})
        rows = [('savol', q['t'], ru.get('t'), en.get('t'))]
        if q.get('ttl'): rows.append(('vazifa', q['ttl'], ru.get('ttl'), en.get('ttl')))
        if q.get('o') and q['typ'] != 'ev':
            for i, o in enumerate(q['o']): rows.append((f'variant {i+1}', o, (ru.get('o') or [''] * 99)[i], (en.get('o') or [''] * 99)[i]))
        if q.get('u'): rows.append(('birlik', q['u'], ru.get('u'), en.get('u')))
        if q.get('iz'): rows.append(('izoh', q['iz'], ru.get('iz'), en.get('iz')))
        for f, a, b, c in rows:
            ws.append([qid, m, TYP.get(q['typ'], q['typ']), f, a, b, c, '⚠' if qid in flag_ids else '', ''])
            for cell in ws[ws.max_row]: cell.alignment = wrap
            if qid in flag_ids:
                for cell in ws[ws.max_row]: cell.fill = warn
ws.auto_filter.ref = ws.dimensions

ws = wb.create_sheet('Dalillar')
sheet(ws, ['ID', 'Maydon', 'O‘zbekcha', 'Русский', 'English', '⚠', 'Tuzatish / izoh'], [9, 9, 70, 70, 70, 4, 30])
for m, s in src.items():
    for eid, e in s['ev'].items():
        for f in ('tur', 'sarlavha', 'matn'):
            ws.append([eid, f, e[f], tr[(m, 'ru')]['ev'][eid][f], tr[(m, 'en')]['ev'][eid][f], '⚠' if eid in flag_ids else '', ''])
            for cell in ws[ws.max_row]: cell.alignment = wrap

ws = wb.create_sheet('Syujet')
sheet(ws, ['Missiya', 'Maydon', 'O‘zbekcha', 'Русский', 'English'], [8, 10, 70, 70, 70])
for m, s in src.items():
    for i, x in enumerate(s['case']['oldin']):
        ws.append([m, f'oldin {i+1}', x, tr[(m, 'ru')]['case']['oldin'][i], tr[(m, 'en')]['case']['oldin'][i]])
    ws.append([m, 'vazifa', s['case']['vazifa'], tr[(m, 'ru')]['case']['vazifa'], tr[(m, 'en')]['case']['vazifa']])
    for r in ws.iter_rows(min_row=ws.max_row - len(s['case']['oldin'])):
        for cell in r: cell.alignment = wrap

ws = wb.create_sheet('Interfeys')
sheet(ws, ['O‘zbekcha', 'Русский', 'English'], [60, 60, 60])
ui = json.load(open(f'{D}/out/ui.json'))
for k, v in ui.items():
    if v.get('ru') == k and v.get('en') == k: continue
    ws.append([k, v.get('ru'), v.get('en')])
    for cell in ws[ws.max_row]: cell.alignment = wrap

ws = wb.create_sheet('Izohlar')
ws.column_dimensions['A'].width = 160
ws.append(['Tarjimonlar izohlari. ⚠ — o‘zbekcha manbada huquqiy xato bo‘lishi mumkin (JK amaldagi matni bilan tekshiring). Bu joylar «Savollar» varag‘ida sariq.'])
ws['A1'].font = Font(bold=True)
for line in notes.splitlines():
    if line.strip():
        ws.append([line.lstrip('#- ').strip()])
        c = ws.cell(ws.max_row, 1); c.alignment = wrap
        if line.startswith('#'): c.font = Font(bold=True, size=12)
        if '⚠' in line: c.fill = warn

out = f'{D}/DOYSE_tarjima_tekshiruv.xlsx'
wb.save(out)
print(out, '· ⚠ savollar:', len(flag_ids))
