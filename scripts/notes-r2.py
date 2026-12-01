"""DOY-0041 (egasi 01.12, 20-poll): Notes materiallari (SERT-BAZA-0112/notes/<mavzu>.html) ga uslubni qo'shib, R2 uchun tayyorlaydi.
Mini App ularni `sert.note` orqali oladi (Premium; har bo'limning 1-materiali bepul).
  python3 scripts/notes-r2.py "<SERT-BAZA-0112/notes>" <chiqish>
  keyin: wrangler r2 object put doyse-video/notes/<mavzu>.html --file <chiqish>/<mavzu>.html --content-type text/html --remote
"""
import glob, os, sys

SRC, OUT = sys.argv[1], sys.argv[2]
CSS = open(os.path.join(os.path.dirname(__file__), 'notes-uslub.css')).read()
os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob(SRC + '/*.html')):
    n = os.path.basename(f)
    open(f'{OUT}/{n}', 'w').write(
        '<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        f'<style>{CSS}</style></head><body>{open(f).read()}</body></html>')
print(len(glob.glob(OUT + '/*.html')), 'material tayyor')
