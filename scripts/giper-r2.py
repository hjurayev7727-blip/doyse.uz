"""DOY-0041 (egasi 01.12: «Premium bilan yop»): GIPER kunlik materiallarini bitta faylga yig'ib (CSS va rasmlar ichida) R2 ga tayyorlaydi.
Mini App ularni statik fayl sifatida emas, `sert.giper` orqali (faqat Premium) oladi.
  python3 scripts/giper-r2.py "<GIPER-2511 papkasi>" <chiqish papkasi>
  keyin: for f in <chiqish>/*.html; do wrangler r2 object put "doyse-video/giper/$(basename $f)" --file "$f" --content-type text/html --remote; done
"""
import base64, glob, mimetypes, os, re, sys

G, OUT = sys.argv[1], sys.argv[2]
CSS = open(os.path.join(os.path.dirname(__file__), 'giper-uslub.css')).read()
os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob(G + '/kun-*/*-material.html')):
    n = int(os.path.basename(f)[:2])
    t = open(f).read()

    def rasm(m):
        p = os.path.join(os.path.dirname(f), 'img', m.group(1))
        if not os.path.exists(p):
            return m.group(0)
        mt = mimetypes.guess_type(p)[0] or 'image/png'
        return 'src="data:%s;base64,%s"' % (mt, base64.b64encode(open(p, 'rb').read()).decode())

    t = re.sub(r'src="img/([^"]+)"', rasm, t)
    open(f'{OUT}/{n:02d}.html', 'w').write(
        f'<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        f'<style>{CSS}</style></head><body>{t}</body></html>')
    print(n, os.path.getsize(f'{OUT}/{n:02d}.html') // 1024, 'KB')
