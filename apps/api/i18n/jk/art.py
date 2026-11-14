# Jinoyat kodeksi moddasi matni (lex.uz, 2026-09-29 yuklangan): python3 i18n/jk/art.py 64 [ru|uz]  (18-1 = 18¹, 278-4 = 278⁴)
import sys, re, os
D = os.path.dirname(os.path.abspath(__file__))
SUP = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
a = sys.argv[1].split('-')
num = a[0] + (a[1].translate(SUP) if len(a) > 1 else '')
langs = sys.argv[2:] or ['ru', 'uz']
for L in langs:
    t = open(f'{D}/jk_{L}.txt', encoding='utf-8').read().split('\n')
    head = (lambda l: re.match(r'^Статья (\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*)\.', l)) if L == 'ru' else (lambda l: re.match(r'^(\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*)-модда\.', l))
    idx = [i for i, l in enumerate(t) if (m := head(l)) and m.group(1) == num]
    if not idx: print(f'[{L}] topilmadi'); continue
    i = idx[-1]; out = [t[i]]
    NOISE = re.compile(r'^(Ҳужжатга таклиф|Предложение к документу|Отправить предложение|LexUZ шарҳи|Комментарий LexUZ|Қўшимча маълумот учун|Дополнительную информацию|\[СПиТ)')
    for l in t[i + 1:]:
        if head(l) or re.match(r'^(Глава|РАЗДЕЛ|\d+-боб|[А-ЯЎҚҒҲ ]+ БЎЛИМ)', l): break
        if not NOISE.match(l): out.append(l)   # lex.uz xizmat qatorlari (havola, sharh) — matn emas
    print(f'===== [{L}]\n' + '\n'.join(out).strip() + '\n')   # 2026-10-05: 6000 belgi chegarasi olib tashlandi (uzun moddalar kesilardi)
