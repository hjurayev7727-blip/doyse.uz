"""GIPER kun fayllarini R2 ga tayyorlaydi (A+ apps/aplus/src/lib/giper-yubor.ts o'qiydi): giper/NN/kun.json va PDF'lar.
  python3 scripts/giper-kunlar-r2.py "<GIPER-2511 papkasi>" <chiqish papkasi> [birinchi kun] [oxirgi kun]
Keyin: sh scripts/giper-kunlar-r2.sh <chiqish papkasi>
ARALASH-0812 dagi kunlarda test va kalit o'sha papkadan olinadi. Bot kaliti bilan mos kelmasa to'xtaydi.
"""
import json, os, pathlib, shutil, sys

G, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
A, B = int(sys.argv[3]) if len(sys.argv) > 3 else 17, int(sys.argv[4]) if len(sys.argv) > 4 else 28
KALIT = json.load(open(pathlib.Path(__file__).parent.parent / "apps/aplus/src/lib/giper-kalit.json"))

for n in range(A, B + 1):
    nn = f"{n:02d}"
    asl, aralash, d = G / f"kun-{nn}", G / "ARALASH-0812" / f"kun-{nn}", OUT / nn
    d.mkdir(parents=True, exist_ok=True)
    quiz = json.load(open(asl / f"{nn}-quiz.json"))
    material = [f"{nn}-{x}.pdf" for x in ("material", "darslik", "qonun") if (asl / f"{nn}-{x}.pdf").exists()]
    for f in material:
        shutil.copy(asl / f, d / f)
    variant = None
    src = aralash if aralash.exists() else asl
    if (src / f"{nn}-test.json").exists():
        t = json.load(open(src / f"{nn}-test.json"))
        variant = t["variant"]
        k = KALIT[variant]
        assert t["sana"] == quiz["sana"] == k["sana"], f"{nn}: sana mos emas"
        assert [i["javob"] for i in t["items"][:35]] == k["k"][:35], f"{nn}: bot kaliti testga mos emas"
        for x in ("test", "javob-varaqasi", "kalit"):
            shutil.copy(src / f"{nn}-{x}.pdf", d / f"{nn}-{x}.pdf")
    for w in quiz["waves"]:
        assert len(w["items"]) == 25, nn
        for it in w["items"]:
            assert len(it["o"]) == 4 and all(0 < len(o) <= 100 for o in it["o"]) and 0 <= it["c"] < 4, (nn, it["n"])
    kun = {"sana": quiz["sana"], "mavzu": quiz.get("mavzu", ""), "variant": variant, "material": material,
           "waves": [{"vaqt": w["vaqt"], "items": [{x: it[x] for x in ("n", "q", "o", "c", "e")} for it in w["items"]]} for w in quiz["waves"]]}
    (d / "kun.json").write_text(json.dumps(kun, ensure_ascii=False))
    print(nn, kun["sana"], variant, "aralash" if src == aralash else "asl", *sorted(os.listdir(d)))
