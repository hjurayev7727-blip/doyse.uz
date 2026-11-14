# Darslik boblarini matnga ajratadi: I–XVII tahrirlangan .docx, XVIII–XXX OCR.  python3 quiz/darslik/extract.py
import os, re, json, docx
ROOT = '/Users/sultan/CLAUDE AI'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'text')
os.makedirs(OUT, exist_ok=True)
R = 'I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI XXII XXIII XXIV XXV XXVI XXVII XXVIII XXIX XXX'.split()
# OCR bob boshlanish qatorlari (1-asosli); oxiri — keyingi bob yoki mundarija (31040)
START = [64,741,1531,1896,2294,2472,2927,4127,4649,5087,6011,6622,7615,7769,8656,10471,11174,12637,13306,13944,14040,16344,17644,18461,19609,22019,23261,25447,27405,28721,31040]
ocr = open(os.path.join(ROOT, 'skaner_OCR_xom_matn_672_bet.txt'), encoding='utf8').read().split('\n')
meta = {}
for i, r in enumerate(R):
    n = i + 1
    f = os.path.join(ROOT, 'Jinoyat huquqi - I bob (tahrirlangan namuna v4).docx' if n == 1 else f'Jinoyat huquqi - {r} bob (tahrirlangan).docx')
    if n <= 17 and os.path.exists(f):
        t, src = '\n'.join(p.text for p in docx.Document(f).paragraphs if p.text.strip()), 'docx'
    else:
        t, src = '\n'.join(l for l in ocr[START[i]-1:START[i+1]-1] if not l.startswith('=== BET')), 'ocr'
    title = re.sub(r'\s+', ' ', ' '.join(ocr[START[i]-1:START[i]+2])).strip()[:120]
    open(os.path.join(OUT, f'b{n:02d}.txt'), 'w', encoding='utf8').write(t)
    meta[f'b{n:02d}'] = {'rim': r, 'src': src, 'chars': len(t), 'title': title}
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), ensure_ascii=False, indent=1)
for k, v in meta.items(): print(k, v['src'], v['chars'], v['title'][:70])
