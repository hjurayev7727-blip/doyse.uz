# Modul memorikasi va imtihon arafasi memorikasi (04.11 polli): kalit raqamlar + o'zini tekshirish, A+ bannersiz.
import json,re,fitz,sys
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle,KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily
F="/System/Library/Fonts/Supplemental/Times New Roman"
for a,b in [("S",""),("S-B"," Bold"),("S-I"," Italic"),("S-BI"," Bold Italic")]: pdfmetrics.registerFont(TTFont(a,f"{F}{b}.ttf"))
registerFontFamily("S",normal="S",bold="S-B",italic="S-I",boldItalic="S-BI")
BORDO=colors.HexColor("#7B1E2B"); INK=colors.HexColor("#1C1A1B"); MUTE=colors.HexColor("#6E6467")
W,H=A4; LM=18*mm; CW=W-2*LM
st_t=ParagraphStyle("t",fontName="S-B",fontSize=24,leading=30,textColor=BORDO)
st_s=ParagraphStyle("s",fontName="S-I",fontSize=13,leading=17,textColor=MUTE,spaceAfter=4)
st_h=ParagraphStyle("h",fontName="S-B",fontSize=15,leading=19,textColor=BORDO,spaceBefore=8,spaceAfter=4)
st_li=ParagraphStyle("li",fontName="S",fontSize=13,leading=17.5,textColor=INK,leftIndent=4,spaceAfter=1.5)
st_n=ParagraphStyle("n",fontName="S-I",fontSize=12,leading=15,textColor=MUTE)
esc=lambda s:s.replace("&","&amp;").replace("<","&lt;")
def box(cells,bg,br,pad=8):
    inner=Table([[c] for c in cells],colWidths=[CW-2*pad])
    inner.setStyle(TableStyle([("LEFTPADDING",(0,0),(-1,-1),0),("RIGHTPADDING",(0,0),(-1,-1),0),("TOPPADDING",(0,0),(-1,-1),1),("BOTTOMPADDING",(0,0),(-1,-1),1)]))
    o=Table([[inner]],colWidths=[CW])
    o.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,-1),bg),("BOX",(0,0),(-1,-1),0.6,br),("LEFTPADDING",(0,0),(-1,-1),pad),("RIGHTPADDING",(0,0),(-1,-1),pad),("TOPPADDING",(0,0),(-1,-1),pad),("BOTTOMPADDING",(0,0),(-1,-1),pad),("ROUNDEDCORNERS",[7,7,7,7])]))
    return o
KBG,KBR=colors.HexColor("#FDF7E8"),colors.HexColor("#E9D5A0"); TBG,TBR=colors.HexColor("#EDF7F1"),colors.HexColor("#CFE6D8")
def kv(k,v): return Paragraph(f"<b><font color='#7B1E2B'>{esc(k)}</font></b>&nbsp;&nbsp;{esc(v)}",st_li)
def clean(v): return re.sub(r"\s*O.qib\sbo.lgach.*$","",v,flags=re.S).strip()

K=json.load(open("kalit.json")); DOCS={d["number"]:d["short_title"] for d in json.load(open("plan.json"))["docs"]}
MOD={1:["07-sen","08-sen","09-sen","14-sen","15-sen","16-sen"],
     2:["21-sen","22-sen","23-sen","28-sen","29-sen","30-sen","05-okt","06-okt","07-okt"],
     3:["12-okt","13-okt","14-okt","19-okt","20-okt","21-okt","26-okt","27-okt","28-okt"],
     4:["02-noy","03-noy","04-noy","09-noy","10-noy","11-noy","16-noy","17-noy","18-noy"]}
M5=[36,37,38,40,51,39,43,52,44,45,48,46,42,47,49,50,41]
def m5rows(n,lim):
    d=fitz.open(f"rest/modul5/{n}.pdf")
    for p in d:
        if "MUHIM RAQAMLAR" in p.get_text():
            rows=[r for t in p.find_tables().tables for r in t.extract()[1:] if r and r[0] and r[1]]
            rows=[(re.sub(r"\s+"," ",r[1]), re.sub(r"\s+"," ",r[0])+(f" ({re.sub(chr(10),' ',r[2]).strip()})" if len(r)>2 and r[2] else "")) for r in rows]
            short=[r for r in rows if len(r[0])<=40]  # raqam/qisqa qiymat bold bo'ladi; uzun ta'riflar memorikaga sig'maydi
            return (short+[r for r in rows if r not in short])[:lim]
    return []
def sections(m,lim=None):
    if m==5: return [(f"№{n}. {DOCS[n]}",m5rows(n,lim or 6),[]) for n in M5]
    out=[]
    for day in MOD[m]:
        x=K[day]; laws=[f"№{n}. {DOCS[n]}" for n in x["docs"]]; dars=[s.split(" — ")[0] for s in x["nomi"] if "darsligi" in s]
        title=" · ".join(laws+sorted(set(dars)))
        out.append((title,[(k,clean(v)) for k,v in x["kalit"] if not re.match(r"O.qib bo.lgach",k)][:lim],x["tekshir"]))
    return out
def build(fn,title,sub,secs,questions=True):
    S=[Paragraph(esc(title),st_t),Paragraph(esc(sub),st_s),Spacer(1,2*mm)]
    allq=[]
    for h,kk,qq in secs:
        if not kk: continue
        S.append(KeepTogether([Paragraph(esc(h),st_h),box([kv(k,v) for k,v in kk],KBG,KBR)]))
        allq+=qq
    if questions and allq:
        S.append(Paragraph("O‘ZINGIZNI TEKSHIRING",st_h))
        qs=[Paragraph(f"{i}. {esc(q)}",st_li) for i,q in enumerate(allq,1)]
        for j in range(0,len(qs),20): S += [box(qs[j:j+20],TBG,TBR), Spacer(1,2*mm)]  # bitta quti sahifadan oshmasin
    S.append(Spacer(1,4*mm)); S.append(Paragraph("Raqamlarni yopib, xotirangizdan tiklab ko‘ring. Qiynalgan joyingizni o‘sha kungi o‘qish materialidan qayta oching.",st_n))
    def foot(cv,doc):
        cv.setFont("S",10); cv.setFillColor(MUTE); cv.drawCentredString(W/2,9*mm,str(doc.page))
    SimpleDocTemplate(fn,pagesize=A4,leftMargin=LM,rightMargin=LM,topMargin=13*mm,bottomMargin=16*mm,title=title,author="Sulton Jurayev").build(S,onFirstPage=foot,onLaterPages=foot)

if __name__=="__main__":
    import os; os.makedirs("namuna",exist_ok=True)
    n={1:"2–8, 11",2:"1, 19–20, 23–25, 27–28, 34–35",3:"10, 12, 17–18, 21–22, 29, 31–33",4:"9, 13–16, 26, 30",5:"36–52"}
    build("namuna/16-dek_1-MODUL.pdf","1-modul · yakuniy takror",f"16-dekabr · sertifikat sinovi kuni · hujjatlar №{n[1]} va 8-sinf darsligi",sections(1))
    fin=[]
    for m in (1,2,3,4,5):
        for h,kk,_ in sections(m,3 if m<5 else 3): fin.append((f"{m}-modul · {h}",kk,[]))
    build("namuna/22-dek_IMTIHON-ARAFASI.pdf","Imtihon arafasi · kalit raqamlar","22-dekabr · 52 hujjat va 4 darslikning eng muhim raqamlari. Ertaga imtihon — bugun faqat shu varaqlar.",fin,questions=False)
    for f in ("namuna/16-dek_1-MODUL.pdf","namuna/22-dek_IMTIHON-ARAFASI.pdf"): print(f,len(fitz.open(f)))
