# 04.11 polli: LEADER test kunlariga testdagi hujjatlarning OQISH PDF'lari; 3 tadan ko'p PDF'li kun — bitta jamlangan fayl (45 MB qismlar).
import json,os,re,sys,hashlib,urllib.request
from merge import merge,parts,local
DRY="--dry" in sys.argv
env=dict(l.strip().split("=",1) for l in open(sys.argv[1]) if "=" in l and not l.startswith("#"))
URL=env["NEXT_PUBLIC_SUPABASE_URL"].strip('"'); KEY=env["SUPABASE_SECRET_KEY"].strip('"')
def req(method,path,body=None,ctype="application/json",extra={}):
    r=urllib.request.Request(URL+path,data=body,method=method,headers={"Authorization":f"Bearer {KEY}","apikey":KEY,"Content-Type":ctype,**extra})
    return urllib.request.urlopen(r,timeout=300).read()
P=json.load(open("plan.json")); K=json.load(open("kalit.json"))
MON=["yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"]
paths={l.split("/")[-1][:6]:l for l in open("list.txt").read().split() if l.endswith("OQISH.pdf")}
bydoc={}
for name,x in K.items():
    for n in x["docs"]: bydoc.setdefault(n,[]).append(name)
GID={"1":1,"3":3,"4":4,"5":5}
changes=[]
for g in ("1","3","4","5"):
    for day,v in sorted(P[g].items()):
        if day<"2026-11-05" or not v["hw"]: continue
        mats=list(v["hw"]["materials"] or []); topic=v["hw"]["topic"] or ""
        test=[i for i in v["items"] if i["kind"] in("haftalik","modul")]
        if g=="5" and test and day<="2026-12-05":
            have={m["path"] for m in mats}
            for n in sorted({n for t in test for n in t["doc_numbers"]}):
                for name in bydoc.get(n,[]):
                    p=paths[name]
                    if p not in have: have.add(p); mats.append({"path":p,"title":f"{', '.join('№'+str(d) for d in K[name]['docs'])} — test uchun takrorlash"})
        if len(mats)>3 and not any(m["path"].startswith("jamlangan/") for m in mats):
            ch=parts(mats); h=hashlib.sha1("|".join(m["path"] for m in mats).encode()).hexdigest()[:10]
            d=int(day[8:]); lab=f"{d}-{MON[int(day[5:7])-1]}"
            new=[]
            for i,c in enumerate(ch,1):
                key=f"jamlangan/{h}-{i}.pdf"; suf=f" ({i}/{len(ch)})" if len(ch)>1 else ""
                new.append({"path":key,"title":f"{lab} · barcha o‘qish materiallari{suf}","_src":c,"_t":f"{lab} · o‘qish materiallari{suf}","_s":re.sub(r'^[★ ]+','',topic)[:90]})
            mats=new
        if mats!=(v["hw"]["materials"] or []): changes.append((GID[g],day,mats))
done={}
for gid,day,mats in changes:
    print(gid,day,len(mats),[m["path"] for m in mats][:3])
    if DRY: continue
    for m in mats:
        if "_src" in m and m["path"] not in done:
            tmp="tmp_join.pdf"; n=merge(m["_t"],m["_s"],m["_src"],tmp)
            req("POST",f"/storage/v1/object/materials/{m['path']}",open(tmp,"rb").read(),"application/pdf",{"x-upsert":"true"})
            done[m["path"]]=round(os.path.getsize(tmp)/1e6,1); os.remove(tmp); print("  yuklandi",m["path"],n,"bet",done[m["path"]],"MB")
    clean=[{k:v for k,v in m.items() if not k.startswith("_")} for m in mats]
    req("PATCH",f"/rest/v1/group_homeworks?group_id=eq.{gid}&day=eq.{day}",json.dumps({"materials":clean}).encode())
print("o'zgargan kunlar:",len(changes))
