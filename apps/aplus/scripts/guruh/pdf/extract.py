import fitz,glob,re,os,json
def src(f):
    p2=f.replace("out/","out2/"); return p2 if os.path.exists(p2) else f
def kalit(d):
    p=d[0]; ys=[b for b in p.get_text("blocks")]
    top=next(b[3] for b in ys if "KALIT RAQAMLAR" in b[4]); end=next((b[1] for b in ys if "O‘qib bo‘lgach" in b[4]),p.rect.height)
    items=[]
    for b in p.get_text("dict")["blocks"]:
        for l in b.get("lines",[]):
            y=l["bbox"][1]
            if not(top<y<end): continue
            for s in l["spans"]:
                t=s["text"].strip()
                if not t: continue
                bold="Bold" in s["font"] or s["flags"]&16
                if bold and s["color"]!=0: items.append([t,""])
                elif items: items[-1][1]=(items[-1][1]+" "+t).strip()
    return items
def tekshir(d):
    t=d[-1].get_text()
    if "O‘ZINI TEKSHIRISH" not in t: return []
    return [re.sub(r"\s+"," ",q).strip() for q in re.findall(r"•\s*(.+?)(?=\n•|\nBeshtasiga|\Z)",t,re.S)]
def nomi(d):
    c=d[0].get_text(); return [re.sub(r"\s+"," ",m).strip() for m in re.findall(r"(№\d{1,2}\..+?|\d+-sinf darsligi — .+?)(?=\n\d+ bet)",c,re.S)]
out={}
for f in sorted(glob.glob("out/magic/*/*OQISH.pdf")):
    d=fitz.open(src(f)); name=f.split("/")[-1][:6]
    out[name]=dict(docs=[int(x) for x in re.findall(r"№\s?(\d{1,2})\.",d[0].get_text())],nomi=nomi(d),kalit=kalit(d),tekshir=tekshir(d))
json.dump(out,open("kalit.json","w"),ensure_ascii=False,indent=1)
x=out["07-sen"]; print(json.dumps(x,ensure_ascii=False,indent=1)[:1500])
print({k:(len(v["kalit"]),len(v["tekshir"])) for k,v in out.items()})
