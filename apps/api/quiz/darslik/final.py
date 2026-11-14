# gen + ver → final/bNN.json + src/darslik_data.mjs (docs/QARORLAR-DARSLIK.md).
# Opus tuzatishlari qo'llanadi, drop olib tashlanadi; iqtibos (iq) OCR matndan topilib bosma bet va § aniqlanadi; manba qatori yig'iladi.
#   python3 quiz/darslik/final.py            — ver/ dagi hamma bob
import json, os, re, sys, hashlib
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '../..')
OCR = '/Users/sultan/CLAUDE AI/skaner_OCR_xom_matn_672_bet.txt'
os.makedirs(D + '/final', exist_ok=True)
AUTH = 'Rustambayev M.X., Nurmuhammedova G.B. "Jinoyat huquqi" – 2026'
TITLE = {'b01': 'Jinoyat huquqi tushunchasi, predmeti, metodi, vazifalari va prinsiplari', 'b02': 'Jinoyat qonuni', 'b03': 'Jinoyat tushunchasi',
         'b04': 'Jinoiy javobgarlik va uning asoslari', 'b05': 'Jinoyat obyekti', 'b06': 'Jinoyatning obyektiv tomoni', 'b07': 'Jinoyatning subyektiv tomoni',
         'b08': 'Jinoyat subyekti', 'b09': 'Tamom bo‘lmagan jinoyatlar', 'b10': 'Jinoyatda ishtirokchilik', 'b11': 'Bir qancha jinoyat sodir etish',
         'b12': 'Qilmishning jinoiyligini istisno qiladigan holatlar'}
TOPIC = {'b01': 'm01', 'b02': 'm02', 'b03': 'm03', 'b04': 'm03', 'b05': 'm04', 'b06': 'm04', 'b07': 'm05', 'b08': 'm06',
         'b09': 'm07', 'b10': 'm08', 'b11': 'm10', 'b12': 'm09'}
START = [64,741,1531,1896,2294,2472,2927,4127,4649,5087,6011,6622,7615]   # OCR bob boshlari (extract.py bilan bir xil)
META = json.load(open(D + '/text/meta.json'))

# --- OCR: qator → skan beti → bosma bet (sahifa pastidagi raqamdan; topilmasa qo'shni siljish)
L = open(OCR, encoding='utf8').read().split('\n')
bet, cur, foot = [], 0, {}
for i, l in enumerate(L):
    m = re.match(r'\f?=== BET (\d+)', l)
    if m:
        prev = [x.strip().rstrip('.') for x in L[max(0, i - 4):i] if x.strip()]
        if cur and prev and prev[-1].isdigit() and 0 <= cur - int(prev[-1]) < 6: foot[cur] = int(prev[-1])
        cur = int(m.group(1))
    bet.append(cur)
def printed(scan):
    if scan in foot: return foot[scan]
    near = min(foot, key=lambda k: abs(k - scan)); return scan - (near - foot[near])

norm = lambda s: re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9 ]', ' ', re.sub(r"[ʻʼ’‘'`]", '', s.lower().replace('-\n', '')))).strip()
def locate(quote, lo, hi):
    """Iqtibosni OCR [lo,hi) qatorlarida topadi → qator raqami yoki None (4 so'zli bo'laklar ovozi)."""
    words = norm(quote).split()
    if len(words) < 4: return None
    seg = L[lo:hi]; toks, line = [], []
    for j, l in enumerate(seg):
        for w in norm(l).split(): toks.append(w); line.append(lo + j)
    pos = {}
    for k in range(len(toks) - 3): pos.setdefault(' '.join(toks[k:k + 4]), []).append(k)
    votes = {}
    for k in range(len(words) - 3):
        for p in pos.get(' '.join(words[k:k + 4]), []): votes[p - k] = votes.get(p - k, 0) + 1
    if not votes: return None
    best = max(votes, key=votes.get)
    need = max(2, (len(words) - 3) // 4)        # kamida chorak bo'laklar mos kelsin
    return line[max(0, min(best, len(line) - 1))] if votes[best] >= need else None

PAR_OCR = re.compile(r'^\s*(\d{1,2})-[§$8S]{1,2}\.?\s')
def par_at(line, lo):
    for j in range(line, lo - 1, -1):
        m = PAR_OCR.match(L[j])
        if m: return m.group(1)
    return None

fix = lambda s: re.sub(r'\s+', ' ', re.sub(r"(?<=[A-Za-z])['ʼ`](?=[a-z])", '’', re.sub(r"([oOgG])['ʻ`’]", r'\1‘', str(s)))).strip()
uid = lambda *a: 'd' + hashlib.md5('|'.join(a).encode()).hexdigest()[:8]
bs = sys.argv[1:] or sorted(f[:3] for f in os.listdir(D + '/ver') if f.endswith('.json'))
DQ, DK, tot = [], [], 0
for b in bs:
    n = int(b[1:]); lo, hi = START[n - 1] - 1, START[n] - 1
    PARS = dict(re.findall(r'^(\d+)-§\.\s*(.+?)\.?\s*$', open(f'{D}/text/{b}.txt', encoding='utf8').read(), re.M))
    g, v = (json.load(open(f'{D}/{d}/{b}.json')) for d in ('gen', 'ver'))
    out, warn = {'questions': [], 'cards': []}, []
    for key in ('questions', 'cards'):
        V = {x['i']: x for x in v[key]}
        for i, x in enumerate(g[key]):
            r = V.get(i, {'v': 'ok'}); at = f'{b}{"#" if key == "questions" else "k"}{i}'
            if r['v'] == 'drop': continue
            y = r['fix'] if r['v'] == 'fix' and r.get('fix') else x
            y = {k: (list(map(fix, val)) if isinstance(val, list) else fix(val) if isinstance(val, str) else val) for k, val in y.items()}
            ln = locate(y['iq'], lo, hi)
            par = (par_at(ln, lo) if ln is not None else None) or y['par'].strip().rstrip('-§. ')
            if ln is None: warn.append(at + ' iqtibos topilmadi → § boshidagi bet')
            if par not in PARS: warn.append(f'{at} § {par} yo‘q'); continue
            if ln is None:   # § sarlavhasi joylashgan bet
                ln = next((j for j in range(lo, hi) if (m := PAR_OCR.match(L[j])) and m.group(1) == par), lo)
            s = f'{AUTH}. {META[b]["rim"]} BOB. {TITLE[b]}. {par}-§. {PARS[par]}. {printed(bet[ln])}-bet'
            if y['jk'].strip(): s += '; JK ' + y['jk'].strip()
            if key == 'questions':
                if len(y['o']) != 4 or len(set(y['o'])) != 4: warn.append(at + ' 4 xil variant emas'); continue
                if re.search(r'[Ѐ-ӿ]', y['q'] + ''.join(y['o']) + y['e']): warn.append(at + ' kirill'); continue
                Ls = [len(o) for o in y['o']]
                if Ls[0] == max(Ls) and max(Ls) > 1.6 * min(Ls): warn.append(at + ' to‘g‘ri javob ancha uzun')
                q = {'id': uid(b, y['q']), 't': TOPIC[b], 'b': b, 'q': y['q'], 'o': y['o'], 'e': y['e'], 's': s, 'a': y['a'], 'l': y['l'], 'k': y['k']}
                out[key].append(q); DQ.append(q)
            else:
                k = {'id': uid(b, y['f']), 't': TOPIC[b], 'b': b, 'f': y['f'], 'bk': y['b'], 's': s}
                out[key].append(k); DK.append(k)
    json.dump(out, open(f'{D}/final/{b}.json', 'w'), ensure_ascii=False, indent=1)
    tot += len(out['questions'])
    print(f"{b} → {TOPIC[b]}: {len(out['questions'])} savol, {len(out['cards'])} karta", *('⚠ ' + w for w in warn), sep='\n  ')
# 13.10 review.mjs (QARORLAR-QUIZ-NURPAY 9–12): darslik+JK qayta ko'rish natijasi, id bo'yicha
PATCH = json.load(open(D + '/review_patch.json')) if os.path.exists(D + '/review_patch.json') else []
for x in PATCH:
    for arr in (DQ, DK):
        for k, y in enumerate(arr):
            if not y or y['id'] != x['id']: continue
            if x['act'] == 'drop': arr[k] = None
            elif x['act'] == 'calc': y['h'] = 1
            elif 'q' in y and len(x.get('o') or []) == 4 and x['q']: y.update(q=fix(x['q']), o=list(map(fix, x['o'])), e=fix(x['e']), rv=x['cat'])
            elif 'f' in y and x.get('f') and x.get('b'): y.update(f=fix(x['f']), bk=fix(x['b']))
DQ[:] = [y for y in DQ if y]; DK[:] = [y for y in DK if y]
if PATCH: print('review patch:', len(PATCH), '→', len(DQ), 'savol,', len(DK), 'karta')
assert len({q['id'] for q in DQ}) == len(DQ), 'id to‘qnashuvi'
if len(bs) == len(os.listdir(D + '/ver')):
    open(os.path.join(ROOT, 'src/darslik_data.mjs'), 'w').write('// Avtomatik: python3 quiz/darslik/final.py (qo‘lda tahrirlamang). Manba: Rustambayev, Nurmuhammedova «Jinoyat huquqi» 2026\n'
        f'export const DQ = {json.dumps(DQ, ensure_ascii=False)};\nexport const DK = {json.dumps(DK, ensure_ascii=False)};\n')
    print('→ src/darslik_data.mjs')
print('jami', tot, 'savol,', len(DK), 'karta')
