"""D1 eksportini importga tayyorlaydi: SQL buyrug'i 100 KB dan katta qatorlar (D1: SQLITE_TOOBIG) fayldan ajratiladi.
Kirish: dump.sql. Chiqish: <chiqish>.sql (kichik buyruqlar) va <chiqish>.json ([{k, v}] — kv dagi katta qatorlar).
Katta qatorlar keyin D1 HTTP API orqali parametr bilan yoziladi (sinov-malumot.sh). kv dan boshqa jadvalda katta qator bo'lsa — to'xtaydi."""
import json, re, sys

src, out = sys.argv[1], sys.argv[2]
CHEGARA = 90_000
QATOR = re.compile(r"""^INSERT INTO "kv" \("k","v"\) VALUES\('((?:[^']|'')*)','((?:[^']|'')*)'\);$""")
katta, n = [], 0
with open(src, encoding='utf-8') as fi, open(out + '.sql', 'w', encoding='utf-8') as fo:
    for line in fi:
        if len(line.encode()) <= CHEGARA:
            fo.write(line); continue
        m = QATOR.match(line.rstrip('\n'))
        if not m:
            sys.exit(f"❌ kv dan boshqa katta qator yoki kutilmagan shakl: {line[:80]!r}")
        katta.append({'k': m.group(1).replace("''", "'"), 'v': m.group(2).replace("''", "'")})
        n += 1
with open(out + '.json', 'w', encoding='utf-8') as fj:
    json.dump(katta, fj, ensure_ascii=False)
print(f"katta qatorlar: {n}")
