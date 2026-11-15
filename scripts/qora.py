#!/usr/bin/env python3
"""15.11 (egasi, 8-poll): FAQAT QORA tema. Eski CSS qatlamlaridagi qattiq yorug' ranglarni qora tema tokenlariga o'tkazadi.

Xususiyatga qarab (ranglar.py dan farqi — u ko'kni almashtirardi):
  fon (background*):  oq/krem → var(--c-surface|surface-2|p3), och kulrang → var(--c-surface-3), oq rgba(a≥.35) → surface aralashmasi
  matn (color/fill/stroke): to'q → var(--c-text), o'rta kulrang → var(--c-muted) — qoida o'zi yorqin rangli fon bersa (sariq tugma) tegilmaydi
  ramka (border*/outline): och yoki to'q neytral → var(--c-line-2)
  --o'zgaruvchilar: nomi bo'yicha (bg/card/surface… → fon, ink/tx/text… → matn)
Tegilmaydi: html[data-theme=light] qoidalari (endi ishlamaydi), QR, lg-*, rasm.
Ishlatish: python3 scripts/qora.py FAYL... [--yoz]   (--yozsiz — faqat hisobot)
"""
import re
import sys

HEX = re.compile(r'#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b')
RGB = re.compile(r'rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+%?)\s*)?\)')
COL = re.compile(HEX.pattern + '|' + RGB.pattern)
SKIP_SEL = re.compile(r'data-theme=["\']?light|qr|lg-|\bimg\b|@media print', re.I)
BG_VAR = re.compile(r'bg|card|surface|paper|sf\b|soft|glass|panel|sheet', re.I)
TX_VAR = re.compile(r'ink|tx|text|fg|mute|dim|hint|txt', re.I)


def parse(tok):
    m = RGB.fullmatch(tok)
    if m:
        a = m.group(4)
        a = 1 if a is None else (float(a[:-1]) / 100 if a.endswith('%') else float(a))
        return [float(m.group(i)) for i in (1, 2, 3)], a
    h = tok[1:]
    if len(h) in (3, 4):
        h = ''.join(c * 2 for c in h)
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)], (int(h[6:8], 16) / 255 if len(h) == 8 else 1)


def lum(c):
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255


def chroma(c):
    return max(c) - min(c)


def bright(tok):   # sariq/qizil/yashil tugma foni — ustidagi qora matn qoladi
    c, a = parse(tok)
    return a > .5 and chroma(c) >= 70 and lum(c) > .3


NEUTRAL_VAR = re.compile(r'var\(--(?:c-(?:bg|surface|text|muted|subtle|line|glass|p\d)|bg|bg2|card|card2|glass|gl|line|s\d|k\d|t\d|tx|txt|tint|soft|x-bg|x-card|x-sf|x-soft|y-glass|q2\w*)\b')


def bright_val(val):   # literal yorqin rang yoki neytral bo'lmagan o'zgaruvchi (var(--c-brand), var(--c), var(--grad)…)
    if any(bright(t.group(0)) for t in COL.finditer(val)):
        return True
    return any(not NEUTRAL_VAR.match(v.group(0)) for v in re.finditer(r'var\(--[\w-]+', val))


def as_bg(tok):
    c, a = parse(tok)
    L, ch = lum(c), chroma(c)
    if L > .8 and ch < 70:
        if a < .35:
            return None
        base = 'var(--c-surface)' if L >= .985 else ('var(--c-p3)' if ch >= 40 else 'var(--c-surface-2)')
        return base if a >= .97 else f'color-mix(in srgb,{base} {round(a * 100)}%,transparent)'
    if .55 < L <= .8 and ch < 40 and a >= .5:
        return 'var(--c-surface-3)'
    return None


def as_text(tok):
    c, a = parse(tok)
    L, ch = lum(c), chroma(c)
    if L < .22 and ch < 60:
        return 'var(--c-text)' if a >= .6 else 'var(--c-muted)'
    if L < .5 and ch < 50 and a >= .5:
        return 'var(--c-muted)'
    return None


def as_line(tok):
    c, a = parse(tok)
    L, ch = lum(c), chroma(c)
    if ch < 50 and (L > .7 or L < .25):
        return 'var(--c-line-2)'
    return None


def kind(prop):
    p = prop.strip().lower()
    if p.startswith('--'):
        return 'bg' if BG_VAR.search(p) else ('tx' if TX_VAR.search(p) else None)
    if p in ('background', 'background-color', 'background-image'):
        return 'bg'
    if p in ('color', 'fill', 'stroke', '-webkit-text-fill-color', 'caret-color'):
        return 'tx'
    if p.startswith('border') or p.startswith('outline'):
        return 'ln'
    return None


def convert_rule(sel, body, stats):
    if SKIP_SEL.search(sel):
        return body
    decls = body.split(';')
    has_bright = any(kind(d.split(':', 1)[0]) == 'bg' and not d.split(':', 1)[0].strip().startswith('--') and bright_val(d.split(':', 1)[1])
                     for d in decls if ':' in d)
    out = []
    for d in decls:
        if ':' not in d:
            out.append(d)
            continue
        prop, val = d.split(':', 1)
        k = kind(prop)
        if not k or 'url(' in val:
            out.append(d)
            continue
        if k == 'tx' and has_bright:
            out.append(d)
            continue
        fn = {'bg': as_bg, 'tx': as_text, 'ln': as_line}[k]

        def sub(m):
            r = fn(m.group(0))
            if r:
                stats[k] = stats.get(k, 0) + 1
            return r or m.group(0)
        out.append(prop + ':' + COL.sub(sub, val))
    return ';'.join(out)


RULE = re.compile(r'([^{}]+)\{([^{}]*)\}')


def convert(css, stats):
    return RULE.sub(lambda m: m.group(1) + '{' + convert_rule(m.group(1), m.group(2), stats) + '}', css)


if __name__ == '__main__':
    yoz = '--yoz' in sys.argv
    jami = 0
    for f in [a for a in sys.argv[1:] if not a.startswith('--')]:
        s = open(f, encoding='utf-8').read()
        st = {}
        t = convert(s, st)
        n = sum(st.values())
        jami += n
        if n:
            print(f'{f}: {st}')
            if yoz:
                open(f, 'w', encoding='utf-8').write(t)
    print(f'jami {jami} ta rang {"almashtirildi" if yoz else "almashadi"}')
