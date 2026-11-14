# Ko'p PDF'li kun uchun bitta jamlangan fayl: 1-bet mundarija (bosiladigan havolalar), keyin materiallar, yon panelda xatcho'plar.
import fitz,os,sys,json
def local(p):
    for b in ("out2/","out/","rest/"):
        if os.path.exists(b+p): return b+p
    raise FileNotFoundError(p)
def merge(title,sub,mats,dst):
    out=fitz.open(); toc=[]
    for m in mats:
        d=fitz.open(local(m["path"])); toc.append((m["title"],len(out)+2,len(d))); out.insert_pdf(d)
    font=fitz.Font(fontfile="/System/Library/Fonts/Supplemental/Times New Roman.ttf"); fb=fitz.Font(fontfile="/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf")
    per=34; pages=(len(toc)+per-1)//per
    for k in range(pages):
        pg=out.new_page(k,width=595.28,height=841.89); tw=fitz.TextWriter(pg.rect); y=60
        if k==0:
            tw.append((50,y),title,font=fb,fontsize=22); y+=24; tw.append((50,y),sub,font=font,fontsize=12); y+=26
        for i,(t,start,n) in enumerate(toc[k*per:(k+1)*per],k*per+1):
            s=f"{i}. {t}"; s=s if len(s)<78 else s[:76]+"…"
            tw.append((50,y),s,font=font,fontsize=12); tw.append((500,y),f"{start+pages-1} bet",font=font,fontsize=12)
            pg.insert_link({"kind":fitz.LINK_GOTO,"page":start+pages-2,"from":fitz.Rect(48,y-11,545,y+3)}); y+=19
        tw.write_text(pg,color=(0.48,0.12,0.17) if False else (0.11,0.1,0.1))
    out.set_toc([[1,t,s+pages-1] for t,s,n in toc])
    out.save(dst,garbage=3,deflate=True); return len(out)
if __name__=="__main__":
    P=json.load(open("plan.json")); mats=P["1"]["2026-12-12"]["hw"]["materials"]
    print(merge("12-dekabr · haftalik test materiallari","2- va 3-modul · shu haftaning barcha o‘qish materiallari bitta faylda",mats,"namuna/12-dek_JAMLANGAN.pdf"))

LIMIT=45e6  # Telegram bot yuklash chegarasi 50 MB
def parts(mats):
    out=[[]]; size=0
    for m in mats:
        s=os.path.getsize(local(m["path"]))
        if out[-1] and size+s>LIMIT: out.append([]); size=0
        out[-1].append(m); size+=s
    return out
