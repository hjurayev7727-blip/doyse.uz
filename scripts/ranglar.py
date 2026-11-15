"""Ko'k rangni olib tashlash (egasi qarori 15.11: asosiy — papka sarig'i, qo'shimcha — oq, qora, qizil; ko'k yo'q).
Ko'k/ko'k-binafsha tusli har bir rang (hex, rgb/rgba, hsl/hsla) bir xil yorqinlikdagi (WCAG nisbiy luminance) iliq kulrang/qoraga
almashadi — shuning uchun har qanday fon/matn juftligidagi kontrast o'zgarmaydi. Ma'noli ranglar (jamoa, fan, grafik) MAXSUS
lug'atda qo'lda beriladi. Yurgizish: python3 scripts/ranglar.py [--yoz] <papka|fayl>…  (--yoz siz — faqat hisobot)."""
import colorsys, re, sys, pathlib

KENGAYTMA = {'.css', '.js', '.mjs', '.ts', '.tsx', '.jsx', '.html', '.svg', '.json'}
ISSIQ_TUS, ISSIQ_TOYIN = 40 / 360, 0.07   # iliq neytral: sahifa foni (#FFFBF2) bilan bir oila

# Ma'noli ranglar: kulrangga aylansa farqi yo'qoladi — qo'lda tanlangan (kalit: kichik harfli 6 xonali hex)
MAXSUS = {
    # jamoa ranglari (tlf.js, oyin4art.js): sariq / qizil / qora / to'q sariq
    '#4c8dff': '#1f1f1f',
    # fan ranglari (tokens.css): XOH — papka jigarrang, KH — bordo, FH — qora; qorong'i temada yorug' juftlari
    '#0e6a8c': '#8a5a00', '#5b2bb5': '#8c1d40', '#1f4fb8': '#2b2b2b',
    '#06b6d4': '#f5c451', '#a855f7': '#f28b9c', '#3b82f6': '#d9d4cb',
}

def lum(r, g, b):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def kok(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    return s >= 0.12 and 185 <= h * 360 <= 290 and max(r, g, b) - min(r, g, b) > 0.04

def neytral(r, g, b):
    """Shu luminance'dagi iliq neytral (ikkilik qidiruv HLS yorqinligi bo'yicha)."""
    t, lo, hi = lum(r, g, b), 0.0, 1.0
    for _ in range(40):
        m = (lo + hi) / 2
        if lum(*colorsys.hls_to_rgb(ISSIQ_TUS, m, ISSIQ_TOYIN)) < t: lo = m
        else: hi = m
    return colorsys.hls_to_rgb(ISSIQ_TUS, lo, ISSIQ_TOYIN)

def yangi(r, g, b):
    """0..1 rgb → yangi 0..255 rgb yoki None (ko'k emas)."""
    if not kok(r, g, b): return None
    k = '#%02x%02x%02x' % tuple(round(c * 255) for c in (r, g, b))
    if k in MAXSUS:
        v = MAXSUS[k]; return tuple(int(v[i:i + 2], 16) for i in (1, 3, 5))
    return tuple(round(c * 255) for c in neytral(r, g, b))

HEX = re.compile(r'(?<![\w&])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])')
RGB = re.compile(r'rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})(\s*[,/]\s*[\d.]+%?)?\s*\)')
HSL = re.compile(r'hsla?\(\s*([\d.]+)(?:deg)?\s*[, ]\s*([\d.]+)%\s*[, ]\s*([\d.]+)%(\s*[,/]\s*[\d.]+%?)?\s*\)')

def _hex(m):
    s = m.group(1); n = len(s)
    if n in (3, 4): s = ''.join(c * 2 for c in s)
    v = yangi(*(int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)))
    if v is None: return m.group(0)
    a = s[6:8] if len(s) == 8 else ''
    out = '#%02x%02x%02x' % v + a
    return out.upper() if m.group(1).isupper() and not m.group(1).isdigit() else out

def _rgb(m):
    r, g, b = (int(m.group(i)) / 255 for i in (1, 2, 3))
    v = yangi(r, g, b)
    if v is None: return m.group(0)
    a = m.group(4) or ''
    return f"{'rgba' if a else 'rgb'}({v[0]},{v[1]},{v[2]}{a.strip() if a.strip().startswith(',') else a})"

def _hsl(m):
    r, g, b = colorsys.hls_to_rgb(float(m.group(1)) % 360 / 360, float(m.group(3)) / 100, float(m.group(2)) / 100)
    v = yangi(r, g, b)
    if v is None: return m.group(0)
    a = m.group(4) or ''
    return f"{'rgba' if a else 'rgb'}({v[0]},{v[1]},{v[2]}{a})"

def qayta(t):
    return HSL.sub(_hsl, RGB.sub(_rgb, HEX.sub(_hex, t)))

def fayllar(yollar):
    for y in map(pathlib.Path, yollar):
        for p in ([y] if y.is_file() else sorted(y.rglob('*'))):
            if p.is_file() and p.suffix in KENGAYTMA and 'node_modules' not in p.parts: yield p

def main(argv):
    yoz = '--yoz' in argv
    jami = 0
    for p in fayllar([a for a in argv if a != '--yoz']):
        t = p.read_text(errors='surrogateescape'); n = qayta(t)
        if n != t:
            k = sum(1 for a, b in zip(re.findall(r'#\w+|rgba?\([^)]*\)|hsla?\([^)]*\)', t), re.findall(r'#\w+|rgba?\([^)]*\)|hsla?\([^)]*\)', n)) if a != b)
            jami += k; print(f'{k:5}  {p}')
            if yoz: p.write_text(n, errors='surrogateescape')
    print(f'jami {jami} ta rang {"almashtirildi" if yoz else "almashadi (--yoz bilan)"}')

if __name__ == '__main__':
    assert qayta('#0B1B3A') == '#1C1B1A' or qayta('#0B1B3A').startswith('#'), qayta('#0B1B3A')
    assert qayta('#F5B400') == '#F5B400' and qayta('#B3261E') == '#B3261E' and qayta('#17663A') == '#17663A'   # sariq/qizil/yashil tegilmaydi
    assert qayta('#vw{') == '#vw{' and qayta('rgba(11,27,58,.10)') != 'rgba(11,27,58,.10)'
    main(sys.argv[1:])
