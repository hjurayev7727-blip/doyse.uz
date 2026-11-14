# Guruh o'qish PDF'lari: A+ banner, kitob reklama sahifasi va Telegram/Instagram kolontitulini olib tashlaydi (04.11 fikr).
import fitz, sys, re
PROMO = re.compile(r"NIMA UCHUN BU KITOB|Agar bu kitob sizga yordam bergan|ENG QULAY YO'LI")
FOOT = re.compile(r"Telegram: @Sulton_Jurayev|Instagram: @yuristim_jurayev")
RED = (0.48, 0.12, 0.17)

def clean(src, dst):
    d = fitz.open(src); log = []
    for i in reversed(range(len(d))):
        if PROMO.search(d[i].get_text()):
            d.delete_page(i); log.append(f"-p{i}")
    p0 = d[0]
    banner = next((b for b in p0.get_text("blocks") if "HUQUQSHUNOSLIK KURSI" in b[4]), None)
    if banner:
        box = max((dr["rect"] for dr in p0.get_drawings() if dr["rect"].y0 < 80 and dr["rect"].width > 300), key=lambda r: r.height, default=None)
        r = box or fitz.Rect(30, 30, p0.rect.width - 30, 170)
        p0.add_redact_annot(r + (-1, -1, 1, 1), fill=(1, 1, 1))
        p0.apply_redactions(images=fitz.PDF_REDACT_IMAGE_REMOVE, graphics=fitz.PDF_REDACT_LINE_ART_REMOVE_IF_TOUCHED)
        p0.insert_textbox(fitz.Rect(r.x0 + 8, r.y0 + (r.height - 34) / 2, r.x1, r.y1), "O‘qish materiali", fontsize=26, fontname="tnrb", fontfile="/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf", color=RED)
        log.append("banner")
    n = 0
    for pg in d:
        hits = [b for b in pg.get_text("blocks") if FOOT.search(b[4])]
        for b in hits: pg.add_redact_annot(fitz.Rect(b[:4]) + (-2, -1, 2, 1), fill=(1, 1, 1))
        if hits: pg.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE, graphics=fitz.PDF_REDACT_LINE_ART_NONE); n += len(hits)
    w = 0
    for pg in d:  # darslik sahifalaridagi begona kanal belgisi: faqat matn olinadi, fon rasmi qoladi
        rs = pg.search_for("@edurtm_uz")
        for r in rs: pg.add_redact_annot(r, fill=False)
        if rs: pg.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE, graphics=fitz.PDF_REDACT_LINE_ART_NONE); w += len(rs)
    log.append(f"foot{n} wm{w}")
    d.save(dst, garbage=3, deflate=True)
    return log

if __name__ == "__main__":
    print(clean(sys.argv[1], sys.argv[2]))
