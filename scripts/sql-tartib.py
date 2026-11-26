# D1 eksportini BOSHQA D1 bazaga qo'shish uchun import SQL'ini qayta quradi (26.11, A+ → doyse).
#   python3 scripts/sql-tartib.py eksport.sql import.sql
# Nega: D1 importi defer_foreign_keys ni ushlamaydi va FK darhol tekshiriladi. Shuning uchun:
#  - jadvallar FK bo'yicha tartiblanadi (ota jadval oldin);
#  - aylana FK (payments ↔ group_requests) va o'ziga FK ustunlari avval NULL, keyin UPDATE bilan to'ldiriladi;
#  - _cf_KV va «DELETE FROM sqlite_sequence» chiqarilmaydi (qabul qiluvchi bazaning hisoblagichlari saqlanadi).
import os, sqlite3, sys, tempfile

src, dst = sys.argv[1], sys.argv[2]
tmp = os.path.join(tempfile.mkdtemp(), 'manba.sqlite')
db = sqlite3.connect(tmp)
db.executescript('\n'.join(l for l in open(src, encoding='utf-8') if '_cf_KV' not in l))
q = lambda s: '"' + s.replace('"', '""') + '"'

tabs = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name")]
fks = {t: [(r[2], r[3]) for r in db.execute(f'PRAGMA foreign_key_list({q(t)})')] for t in tabs}  # (ota, ustun)
order, state, back = [], {}, {}  # back: jadval → keyin to'ldiriladigan ustunlar
def visit(t):
    state[t] = 1
    for parent, col in fks[t]:
        if parent not in state and parent in fks: visit(parent)
        elif state.get(parent) == 1: back.setdefault(t, set()).add(col)  # aylana yoki o'ziga FK
    state[t] = 2; order.append(t)
for t in tabs:
    if t not in state: visit(t)

out = ['PRAGMA defer_foreign_keys=TRUE;']
out += [db.execute("SELECT sql FROM sqlite_master WHERE name=?", (t,)).fetchone()[0] + ';' for t in order]
upd, n = [], 0
for t in order:
    info = list(db.execute(f'PRAGMA table_info({q(t)})'))
    cols = [r[1] for r in info]
    pk = [r[1] for r in sorted(info, key=lambda r: r[5]) if r[5]] or ['rowid']
    later = back.get(t, set())
    vals = "||','||".join("'NULL'" if c in later else f'quote({q(c)})' for c in cols)
    head = f'INSERT INTO {q(t)} ({",".join(q(c) for c in cols)}) VALUES('
    for (v,) in db.execute(f'SELECT {vals} FROM {q(t)}'):
        out.append(head + v + ');'); n += 1
    for c in later:
        where = "||' AND '||".join(f"'{q(k)}='||quote({q(k)})" for k in pk)
        upd += [s for (s,) in db.execute(f"SELECT 'UPDATE {q(t)} SET {q(c)}='||quote({q(c)})||' WHERE '||{where}||';' FROM {q(t)} WHERE {q(c)} IS NOT NULL")]
out += upd
out += [s + ';' for (s,) in db.execute("SELECT sql FROM sqlite_master WHERE type IN ('index','trigger','view') AND sql IS NOT NULL AND tbl_name NOT LIKE '_cf_%' ORDER BY type='trigger', name")]
for name, seq in db.execute('SELECT name, seq FROM sqlite_sequence'):
    out.append(f"UPDATE sqlite_sequence SET seq=max(seq,{seq}) WHERE name='{name}';")
    out.append(f"INSERT INTO sqlite_sequence (name,seq) SELECT '{name}',{seq} WHERE NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name='{name}');")
open(dst, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(f"jadval {len(order)}, qator {n}, keyin to'ldiriladigan {len(upd)} ({', '.join(f'{t}.{c}' for t, cs in back.items() for c in cs)})")
