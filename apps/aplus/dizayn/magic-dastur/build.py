# MAGIC guruhi dasturi (kunma-kun) — A+ brendi, A4 PDF + Telegram uchun PNG sahifalar
import json, re, datetime as dt
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image, KeepTogether
from reportlab.lib.styles import ParagraphStyle
S="/private/tmp/claude-501/-Users-sultan-CLAUDE-AI/28ad05dd-342e-4766-91ac-28994131dc44/scratchpad/"
pdfmetrics.registerFont(TTFont("U","/System/Library/Fonts/Supplemental/Arial Unicode.ttf"))
pdfmetrics.registerFont(TTFont("UB","/System/Library/Fonts/Supplemental/Arial Bold.ttf"))
NAVY=colors.HexColor("#002C86"); DARK=colors.HexColor("#001633"); GOLD=colors.HexColor("#F6C163"); CYAN=colors.HexColor("#00EAFC"); SOFT=colors.HexColor("#FFF6E0"); LINE=colors.HexColor("#D9DEEA"); GREY=colors.HexColor("#5B6475")
rows=json.load(open(S+"dastur-rows.json"))
UZM=["","yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"]
WD=["Du","Se","Ch","Pa","Ju","Sh","Ya"]
p=lambda t,sz=8.2,f="U",c=colors.black,l=None: Paragraph(t,ParagraphStyle("x",fontName=f,fontSize=sz,leading=l or sz*1.25,textColor=c))
def short_darslik(blok):
    out={}
    for a,_ in blok:
        m=re.match(r"(\d+)-sinf darsligi\s*—\s*([\d–\-,\s§]+)-?(dars|§)?",a)
        if m: out.setdefault(m.group(1),[]).append(m.group(2).strip(" .-"))
    res=[]
    for k,v in out.items():
        par=any("§" in x for x in v); v=[x.replace("-§","").replace("§","").strip(" ,-") for x in v]
        res.append(f"{k}-sinf: {', '.join(v)}-{'§' if par else 'dars'}")
    return "; ".join(res)
def docs(blok):
    r=[]
    for a,b in blok:
        if a.startswith("№"): r.append(re.sub(r"\s+"," ",a).replace("“","«").replace("”","»"))
    return "<br/>".join(r)
def kitob(r):
    if r.get("kitob"): return ", ".join(f"{s}–{e}" for s,e in r["kitob"])+"-bet"
    n=sum(int(b.split()[0]) for a,b in r["blok"] if a.startswith("№"))
    return f"{n} bet" if n else "—"
def vaz(r):
    k=r["kinds"]
    if "modul" in k and "vazifa" not in k: return "<b>Modul yakuniy testi</b><br/>35 test + 10 yozma · 90 daqiqa"
    if "haftalik" in k: return "<b>Haftalik test</b><br/>35 test + 10 yozma · 90 daqiqa"
    if "modul" in k: return "<b>Yakuniy nazorat</b> (1–3-kun)<br/>+ uy vazifasi 50 test + 20 yozma"
    if "quiz" in k: return "Kunlik test — 35<br/>Uy vazifasi — 50 test + 20 yozma"
    return "Takrorlash vazifasi<br/>50 test + 20 yozma"
def mavzu(r):
    k=r["kinds"]
    if any(x in("haftalik","modul") for x in k) and "vazifa" not in k:
        t=re.sub(r"\s*\(sertifikat formati\)","",r["title"])
        return "<b>"+("Haftalik test" if re.match(r"\d+-hafta testi",t) else t)+"</b>"
    if "modul" in k: return "<b>Takrorlash + yakuniy nazorat</b><br/>№2, №3, №4, №6, №5"
    d=docs(r["blok"])
    if d: return d
    m=re.search(r"\((№[^)]*)\)",r["title"])
    return "<b>Takrorlash:</b> "+(m.group(1) if m else re.sub(r"^Uy vazifasi:\s*","",r["title"]))
data=[r for r in rows if r["day"]!="2026-10-09"]
# hafta bloklari (Du–Sha)
weeks={}
for r in data:
    d=dt.date.fromisoformat(r["day"]); mon=d-dt.timedelta(d.weekday()); weeks.setdefault(mon,[]).append(r)
story=[]
logo=Image("/Users/sultan/CLAUDE AI/APLUS/public/brand/v5/logo/logo-oq-fon-uchun.png",width=42*mm,height=14*mm,kind="proportional")
head=Table([[logo,p("<b>FAQAT A+ MAGIC GROUP</b><br/>Kurs dasturi · 9-oktabr – 22-dekabr 2026",11,"UB",NAVY,14)]],colWidths=[48*mm,None])
head.setStyle(TableStyle([("VALIGN",(0,0),(-1,-1),"MIDDLE"),("LINEBELOW",(0,0),(-1,0),2,GOLD),("BOTTOMPADDING",(0,0),(-1,-1),6)]))
story+= [head,Spacer(1,4*mm),
 p("Dushanba–juma — yangi mavzu: 06:00 o‘qish (qonun + darslik betlari), 09:00 kunlik test, 14:00 uy vazifasi, 21:00 jonli quiz. "
   "<b>Shanba — haftalik / modul testi</b> (sertifikat formati). Yakshanba — dam. Har topshiriq o‘sha kuni 23:59 gacha.",8.6,l=11.5),
 Spacer(1,2*mm),
 p("<b>9-oktabr, juma</b> — tanishuv: bilim darajasi quizi (21:00). Kurs oxirida xuddi shu savollar bilan o‘sishingizni o‘lchaymiz.",8.6,c=NAVY,l=11.5),
 Spacer(1,3*mm)]
W=[19*mm,62*mm,35*mm,22*mm,42*mm]
for i,(mon,rs) in enumerate(sorted(weeks.items()),0):
    sat=mon+dt.timedelta(5)
    hdr=f"Boshlanish · {sat.day}-{UZM[sat.month]}, shanba" if i==0 else f"{i}-hafta · {mon.day}-{UZM[mon.month]} – {sat.day}-{UZM[sat.month]}"
    t=[[p(hdr,9,"UB",colors.white)]+[""]*4,
       [p("<b>Sana</b>",7.5,"UB",GREY),p("<b>Mavzu (qonun)</b>",7.5,"UB",GREY),p("<b>Darslik</b>",7.5,"UB",GREY),p("<b>Kitob</b>",7.5,"UB",GREY),p("<b>Topshiriq</b>",7.5,"UB",GREY)]]
    style=[("SPAN",(0,0),(-1,0)),("BACKGROUND",(0,0),(-1,0),NAVY),("GRID",(0,1),(-1,-1),0.4,LINE),("VALIGN",(0,0),(-1,-1),"TOP"),
           ("TOPPADDING",(0,0),(-1,-1),3),("BOTTOMPADDING",(0,0),(-1,-1),3)]
    for j,r in enumerate(rs,2):
        d=dt.date.fromisoformat(r["day"])
        t.append([p(f"<b>{d.day}-{UZM[d.month][:3]}</b><br/>{WD[d.weekday()]}"),p(mavzu(r)),p(short_darslik(r["blok"]) or "—"),p(kitob(r)),p(vaz(r))])
        if any(x in("haftalik","modul") for x in r["kinds"]): style.append(("BACKGROUND",(0,j),(-1,j),SOFT))
    tb=Table(t,colWidths=W,repeatRows=0); tb.setStyle(TableStyle(style))
    story+=[KeepTogether([tb]),Spacer(1,3*mm)]
# yakuniy takrorlash
fin=[[p("<b>Yakuniy takrorlash</b> · 14–22-dekabr",9,"UB",colors.white)]+[""]*4,
     [p("<b>14–22-dek</b><br/>Du–Sha",8),p("<b>Har kuni:</b> to‘liq sinov imtihoni (45 savol, 90 daqiqa) · shaxsiy xatolar to‘plami · 2–3 modul bo‘yicha blits",8),"","",""]]
ft=Table(fin,colWidths=W); ft.setStyle(TableStyle([("SPAN",(0,0),(-1,0)),("SPAN",(1,1),(-1,1)),("BACKGROUND",(0,0),(-1,0),DARK),("BACKGROUND",(0,1),(-1,1),SOFT),("GRID",(0,1),(-1,-1),0.4,LINE),("VALIGN",(0,0),(-1,-1),"TOP")]))
story+=[KeepTogether([ft]),Spacer(1,4*mm),p("23-dekabr — Milliy sertifikat imtihoni. Omad, A+ chilar! 💪".replace("💪",""),10,"UB",NAVY)]
def foot(c,d):
    c.saveState(); c.setFont("U",7); c.setFillColor(GREY); c.drawString(14*mm,8*mm,"A+ Huquqshunoslik kursi · FAQAT A+ MAGIC GROUP"); c.drawRightString(A4[0]-14*mm,8*mm,f"{d.page}-bet"); c.restoreState()
doc=SimpleDocTemplate("MAGIC_DASTUR.pdf",pagesize=A4,leftMargin=12*mm,rightMargin=12*mm,topMargin=12*mm,bottomMargin=14*mm,title="A+ MAGIC — kurs dasturi")
doc.build(story,onFirstPage=foot,onLaterPages=foot)
import fitz
d=fitz.open("MAGIC_DASTUR.pdf")
for i,pg in enumerate(d): pg.get_pixmap(dpi=150).save(f"dastur-{i+1}.png")
print("sahifalar:",len(d))
