# Telefon uchun yirik dastur: har hafta — bitta sahifa (3:4), katta shrift. PDF + PNG (Telegram albomi)
import json, re, datetime as dt
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, Frame
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader

S="/private/tmp/claude-501/-Users-sultan-CLAUDE-AI/28ad05dd-342e-4766-91ac-28994131dc44/scratchpad/"
pdfmetrics.registerFont(TTFont("U","/System/Library/Fonts/Supplemental/Arial Unicode.ttf"))
pdfmetrics.registerFont(TTFont("UB","/System/Library/Fonts/Supplemental/Arial Bold.ttf"))
NAVY=colors.HexColor("#002C86"); DARK=colors.HexColor("#001633"); GOLD=colors.HexColor("#F6C163"); SOFT=colors.HexColor("#FFF3D6"); LINE=colors.HexColor("#E3E7F0"); GREY=colors.HexColor("#4A5366")
UZM=["","yan","fev","mar","apr","may","iyun","iyul","avg","sen","okt","noy","dek"]; UZF=["","yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"]
WD=["Dushanba","Seshanba","Chorshanba","Payshanba","Juma","Shanba","Yakshanba"]
rows=[r for r in json.load(open(S+"dastur-rows.json")) if r["day"]!="2026-10-09"]
src=open("build.py").read()
ns={}; exec("import re\n"+src[src.index("def short_darslik"):src.index("data=[r for r")], ns)
short_darslik,docs,kitob,vaz,mavzu=ns["short_darslik"],ns["docs"],ns["kitob"],ns["vaz"],ns["mavzu"]
def plain(h): return re.sub(r"<br/>","\n",re.sub(r"<(?!br/)[^>]+>","",h))
weeks={}
for r in rows:
    d=dt.date.fromisoformat(r["day"]); mon=d-dt.timedelta(d.weekday())
    if d==dt.date(2026,10,10): mon=dt.date(2026,10,12)   # boshlanish kuni 1-haftaga qo'shiladi
    weeks.setdefault(mon,[]).append(r)
W,H=540,780; M=22
st_t=ParagraphStyle("t",fontName="UB",fontSize=14.5,leading=18,textColor=DARK)
st_s=ParagraphStyle("s",fontName="U",fontSize=11.5,leading=14.5,textColor=GREY)
logo=ImageReader("/Users/sultan/CLAUDE AI/APLUS/public/brand/v5/logo/logo-toq-fon-uchun.png")
c=canvas.Canvas("MAGIC_DASTUR.pdf",pagesize=(W,H)); c.setTitle("A+ MAGIC — kurs dasturi")
pages=sorted(weeks.items())
for n,(mon,rs) in enumerate(pages,1):
    c.setFillColor(DARK); c.rect(0,H-92,W,92,fill=1,stroke=0)
    c.drawImage(logo,M,H-70,width=110,height=50,preserveAspectRatio=True,mask="auto")
    sat=mon+dt.timedelta(5); first=dt.date.fromisoformat(rs[0]["day"])
    c.setFillColor(GOLD); c.setFont("UB",22); c.drawRightString(W-M,H-48,f"{n}-hafta")
    c.setFillColor(colors.white); c.setFont("U",13); c.drawRightString(W-M,H-70,f"{first.day}-{UZF[first.month]} – {sat.day}-{UZF[sat.month]}")
    y=H-104
    items=list(rs)
    if n==len(pages): items.append({"final":True})
    for r in items:
        if r.get("final"):
            title="Yakuniy takrorlash · 14–22-dekabr"; sub="Har kuni: to‘liq sinov (45 savol, 90 daqiqa), shaxsiy xatolar to‘plami, modullar bo‘yicha blits.\n23-dekabr — Milliy sertifikat imtihoni!"
            dl,dn,test=("14–22","dek",True)
        else:
            d=dt.date.fromisoformat(r["day"]); test=any(k in("haftalik","modul") for k in r["kinds"]) and "vazifa" not in r["kinds"]
            qt=next((t for _,k,t in [(None,i[1],i[2]) for i in []]),None)
            title=plain(mavzu(r)).replace("\n"," · ")
            if "quiz" in r["kinds"]: title=re.sub(r"^Kunlik test:\s*","",r["title"])
            title=title.replace("Takrorlash + yakuniy nazorat · ","Takrorlash + yakuniy nazorat: ")
            parts=[]
            ds=short_darslik(r["blok"]); kb=kitob(r)
            if ds: parts.append(f"Darslik: {ds}")
            if kb!="—": parts.append(f"Kitob: {kb}")
            v=plain(vaz(r)).replace("\n"," · ")
            v=v.replace("Yakuniy nazorat (1–3-kun) · + uy vazifasi 50 test + 20 yozma","Yakuniy nazorat: 35 test + 10 yozma · Uy vazifasi — 50 test + 20 yozma")
            parts.append(re.sub(r"^(Haftalik test|Modul yakuniy testi) · ","",v))
            sub="\n".join(parts); dl,dn=str(d.day),f"{UZM[d.month]} · {WD[d.weekday()][:2]}"
        pt=Paragraph(title,st_t); ps=Paragraph(sub.replace("\n","<br/>"),st_s)
        tw=W-2*M-78
        h1=pt.wrap(tw,999)[1]; h2=ps.wrap(tw,999)[1]; h=max(h1+h2+18,62)
        c.setFillColor(SOFT if test else colors.white); c.setStrokeColor(GOLD if test else LINE); c.roundRect(M,y-h,W-2*M,h,10,fill=1,stroke=1)
        c.setFillColor(GOLD if test else NAVY); c.roundRect(M+8,y-h+8,58,h-16,8,fill=1,stroke=0)
        c.setFillColor(DARK if test else colors.white); c.setFont("UB",20 if len(dl)<=2 else 14); c.drawCentredString(M+37,y-h/2+2,dl)
        c.setFont("U",9.5); c.drawCentredString(M+37,y-h/2-12,dn)
        pt.drawOn(c,M+78,y-9-h1); ps.drawOn(c,M+78,y-12-h1-h2)
        y-=h+8
    if y<26: print("SIG'MADI", n, y)
    c.setFillColor(GREY); c.setFont("U",9); c.drawString(M,10,"A+ Huquqshunoslik kursi · FAQAT A+ MAGIC GROUP"); c.drawRightString(W-M,10,f"{n}/{len(pages)}")
    c.showPage()
c.save()
import fitz
d=fitz.open("MAGIC_DASTUR.pdf")
import glob, os
for f in glob.glob("dastur-*.png"): os.remove(f)
for i,pg in enumerate(d): pg.get_pixmap(dpi=144).save(f"dastur-{i+1}.png")
print("sahifalar",len(d), d[0].rect)
