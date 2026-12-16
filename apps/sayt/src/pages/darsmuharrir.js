// Studiya · Darslarim va dars muharriri (11.12.2026): eski #/ustoz konstruktori o'rniga yangi dizaynda.
// /studiya/darslar — ro'yxat; /studiya/dars/yangi?set&tpl&n&pre — mavzudan yig'ib saqlaydi; /studiya/dars/:id — muharrir (avtosaqlash).
// Server o'zgarmaydi: web.dars.list / save / del. Har bosqich mazmuni shu yerda (kazus, metodika, video, taqdimot, javob turlari); doska — /studiya/dars/:id/efir.
import "./darsmuharrir.css";
import { h, sana, mount } from "../core/dom.js";
import { api, apiGet, xatoMatni } from "../core/api.js";
import { S, kirganmi } from "../core/sessiya.js";
import { fanlar } from "../core/malumot.js";
import { bor } from "../core/router.js";
import {
  sarlavha,
  kirishKerak,
  bosh,
  xato,
  tugma,
  xabarnoma,
} from "../ui/komponent.js";
import { ikon } from "../ui/ikon.js";
import {
  DOSKA_NOM,
  TURLAR,
  OZ_K,
  oyinTanlovi,
  oyinNomi,
  sinovda,
  daqiqa,
  jamiDaqiqa,
  darsYasash,
  nomYangila,
} from "../core/darsQurish.js";
import { coinYangila } from "../ui/qobiq.js";
import { ulashish } from "../ui/ulashish.js";
import { savolYozish } from "./savol-yozish.js";
import { darsTekshir, rasmlar } from "../core/savol-tekshir.js";

const YOL = [
  { nom: "Bosh", url: "/" },
  { nom: "Studiya", url: "/studiya" },
];
const XATO = {
  noust: "Hisobingiz bloklangan. Admin bilan bog‘laning.",
  max: "Darslar soni chegaraga yetdi (120). Keraksizini o‘chiring.",
  mavzu: "Bu mavzuda savollar topilmadi. Boshqa mavzuni tanlang.",
};
const xm = (e) => XATO[e] || xatoMatni(e);

export default async function darsMuharrir({ p, query }) {
  if (!kirganmi())
    return {
      title: "Darslarim",
      node: h(
        "div.sahifa",
        sarlavha({ yol: YOL, nom: "Darslarim" }),
        kirishKerak("Dars tuzish"),
      ),
    };
  if (p.id === "yangi") return yangi(query);
  const r = await api("web.dars.list", { token: S.token });
  if (r.err)
    return {
      title: "Darslarim",
      node: h(
        "div.sahifa",
        sarlavha({ yol: YOL, nom: "Darslarim" }),
        xato(r.err, () => location.reload()),
      ),
    };
  if (!p.id) return royxat(r.les || []);
  const l = nomYangila((r.les || []).find((x) => x.id === p.id));
  if (!l) return (await import("./topilmadi.js")).default();
  const F = await fanlar().catch(() => ({ fans: [] }));
  return muharrir(l, F.fans || [], query);
}

/** H12: Studiya «interaktiv» kartasi → shu element qo'shilgan yangi dars. */
const ELEMENT = {
  sorov: () => ({ t: "sorov", name: "Kirish so'rovi", n: 3 }),
  tekshir: () => ({ t: "sorov", name: "Tekshiruv savoli", n: 3 }),
  yakuniy: () => ({ t: "sorov", name: "Yakuniy savol", n: 3 }),
  kazus: () => ({ t: "kazus", name: "Kazus", n: 12 }),
  notes: () => ({ t: "notes", name: "Qoidalar", n: 10 }),
  video: () => ({ t: "video", name: "Video", n: 10 }),
  taqdim: () => ({ t: "taqdim", name: "Taqdimot", n: 15 }),
  metod: () => ({ t: "metod", name: "Metodika", n: 15 }),
  bulut: () => ({ t: "bulut", name: "So'z buluti", n: 3, q: "" }),
  ovoz: () => ({
    t: "ovoz",
    name: "Ovoz berish",
    n: 2,
    q: "",
    o: ["Ha", "Yo‘q"],
  }),
  zanjir: () => ({ t: "zanjir", name: "Viktorina", n: 10, k: "quiz" }),
  blits: () => ({ t: "zanjir", name: "Blits turnir", n: 10, k: "race" }),
  nazorat: () => ({ t: "nazorat", name: "Nazorat testi", n: 10 }),
  uy: () => ({ t: "uy", name: "Uyga vazifa", n: 10 }),
  sem: () => ({ t: "sem", name: "Klassik seminar", n: 1 }),
};
const AI_XATO = {
  coins: "Coin yetmaydi: AI dars — 100 coin (Premium va ustozlarga bepul).",
  off: "AI hozir o‘chiq. Shablondan yig‘ib ko‘ring.",
  goal: "Dars maqsadini batafsilroq yozing (kamida 10 belgi).",
  month: "Bu oylik AI limiti tugadi.",
  budget: "Bu oy AI byudjeti tugadi. Shablondan yig‘ing.",
  limit: "Biroz kuting va qayta urining.",
  ai: "AI javob bermadi, coin qaytarildi. Qayta urinib ko‘ring.",
};

async function yangi(q) {
  const set = q.get("set") || "";
  const goal = q.get("ai") || "";
  const el = q.get("el") || "";
  // S17 (12.12): AI ishlayotganda qadamlar ko'rinadi (bo'sh aylana o'rniga)
  const QADAM = goal
    ? [
        "Mavzu o‘rganilmoqda",
        "Dars maqsadi yozilmoqda",
        "Bosqichlar tuzilmoqda",
        "Savollar bazadan tanlanmoqda",
        "O‘yinlar joylanmoqda",
        "Dars saqlanmoqda",
      ]
    : [
        "Savollar olinmoqda",
        "Kazus va o‘yinlar tanlanmoqda",
        "Dars saqlanmoqda",
      ];
  const qadamlar = h(
    "ol.dm-qadamlar",
    ...QADAM.map((t, i) =>
      h("li", { class: i ? "" : "faol" }, h("span.dm-qadamlar__b"), t),
    ),
  );
  let qi = 0;
  const qt = setInterval(
    () => {
      if (!qadamlar.isConnected && qi) return clearInterval(qt);
      if (qi >= QADAM.length - 2) return;
      qadamlar.children[qi].className = "tayyor";
      qadamlar.children[++qi].className = "faol";
    },
    goal ? 3500 : 900,
  );
  const kut = h(
    "div.sahifa",
    sarlavha({ yol: YOL, nom: "Dars yig'ilmoqda" }),
    h("div.dm-yuk", h("span.dm-aylana"), qadamlar),
  );
  const qayt = (nom, matn, ...t) =>
    kut.replaceChildren(
      sarlavha({ yol: YOL, nom }),
      xabarnoma(matn, "xato"),
      h(
        "div.qator-amal",
        ...t,
        tugma("Studiyaga qaytish", {
          href: "/studiya?tur=dars#st-gen",
          tur: "oq",
        }),
      ),
    );
  (async () => {
    let l;
    if (el && ELEMENT[el])
      l = {
        nm: "Yangi dars",
        set: SET_RE.test(set) ? set : "",
        fanN: "",
        tags: [],
        sg: [ELEMENT[el]()],
      };
    else {
      let sgAI, nom;
      if (goal) {
        const a = await api("web.dars.ai", {
          token: S.token,
          goal: goal === "-" ? "" : goal,
          title: q.get("mavzu") || "",
          dur: Number(q.get("dur")) || 80,
        });
        if (a.err)
          return qayt(
            "AI dars tuzilmadi",
            AI_XATO[a.err] || xm(a.err),
            a.err === "coins"
              ? tugma("Coin olish", { href: "/coin/olish" })
              : tugma("Shablondan yig‘ish", {
                  href:
                    "/studiya/dars/yangi?set=" +
                    encodeURIComponent(set) +
                    "&tpl=toliq",
                }),
          );
        if (a.paid) coinYangila(Math.max(0, (S.tanga || 0) - a.paid));
        sgAI = a.sg;
        nom = a.title;
      }
      // 16.12: konstruktor (kon=1) — tanlangan o'yinlar tartibi, darsga umumiy sozlama (vaqt, reyting, musiqa)
      const o = {};
      for (const k of ["tm", "lb"])
        if (q.get(k) != null && q.get(k) !== "") o[k] = Number(q.get(k));
      if (q.get("mus") != null) o.mus = q.get("mus");
      l = await darsYasash({
        set,
        tpl: q.get("tpl") || "toliq",
        oyinlar: (q.get("oyin") || "").split(",").filter(Boolean),
        qs: q.get("oz") === "1" ? ozOl() : null,
        sgAI,
        nom,
        kon: q.get("kon") === "1",
        o,
        uy: q.get("uy") !== "0",
      });
      if (l.err) return qayt("Dars yig'ilmadi", xm(l.err));
    }
    const F = await fanlar().catch(() => ({ fans: [] }));
    l.fanN = (F.fans || []).find((f) => f.id === l.set.split("-")[0])?.n || "";
    const r = await api("web.dars.save", { token: S.token, les: l });
    if (!r.ok) return qayt("Dars saqlanmadi", xm(r.err));
    bor("/studiya/dars/" + r.les.id, { almashtir: true });
  })();
  return { title: "Dars yig'ilmoqda", node: kut };
}
function ozOl() {
  try {
    return JSON.parse(sessionStorage.getItem(OZ_K) || "[]");
  } catch {
    return [];
  }
}
const SET_RE = /^[a-z0-9]{1,8}-[a-z0-9_]{1,24}$/;

/** 15.12: darsni boshqa ustozga havola bilan berish — havola faqat shu bosilgach ishlaydi. */
export const darsUlash = (l) =>
  ulashish(l.nm, "/studiya/dars/" + l.id + "/nusxa", {
    oldin: async () => {
      const r = await api("web.dars.ulash", { token: S.token, id: l.id });
      if (!r.ok) xabarnoma(xm(r.err), "xato");
      return !!r.ok;
    },
  });

/** Ulashilgan dars: tarkibi va «O'zimga nusxalash». */
export async function nusxaSahifa({ p }) {
  const bosh0 = (nom) => sarlavha({ yol: YOL, nom });
  if (!kirganmi())
    return {
      title: "Ulashilgan dars",
      node: h(
        "div.sahifa",
        bosh0("Ulashilgan dars"),
        kirishKerak("Darsni nusxalash"),
      ),
    };
  const r = await api("web.dars.korish", { token: S.token, id: p.id });
  if (r.err)
    return {
      title: "Ulashilgan dars",
      node: h(
        "div.sahifa",
        bosh0("Ulashilgan dars"),
        bosh({
          ikonka: "dars",
          nom: "Dars topilmadi",
          matn: "Ustoz darsni o‘chirgan bo‘lishi mumkin.",
          amal: tugma("Studiya", { href: "/studiya" }),
        }),
      ),
    };
  const nusxa = async (e) => {
    e.currentTarget.disabled = true;
    const n = await api("web.dars.nusxa", { token: S.token, id: p.id });
    if (n.ok) return bor("/studiya/dars/" + n.id);
    e.target.closest("button").disabled = false;
    xabarnoma(xm(n.err), "xato");
  };
  return {
    title: r.les.nm,
    node: h(
      "div.sahifa",
      bosh0(r.les.nm),
      h(
        "section.dm-karta",
        h(
          "p.dm-meta",
          [
            r.by && "Ustoz: " + r.by,
            r.les.fanN,
            jamiDaqiqa(r.les) + " daqiqa",
            r.les.qs ? r.les.qs + " ta o‘z savoli" : "",
          ]
            .filter(Boolean)
            .join(" · "),
        ),
        h(
          "ol.dm-ulash",
          ...r.les.sg.map((s, i) =>
            h(
              "li",
              h("span.dm-raqam", String(i + 1)),
              h("strong", s.name),
              h("small", daqiqa(s) + " daqiqa"),
            ),
          ),
        ),
        r.ozi
          ? tugma("Tahrirlash", { href: "/studiya/dars/" + p.id })
          : tugma("O‘zimga nusxalash", { ikonka: "plus", onclick: nusxa }),
      ),
    ),
  };
}

function royxat(L) {
  const qatorlar = L.map((l) =>
    h(
      "a.dm-qator",
      { href: "/studiya/dars/" + l.id },
      h("span.dm-qator__ikon", ikon("dars", { o: 22 })),
      h(
        "span.dm-qator__matn",
        h("strong", l.nm),
        h(
          "small",
          [l.fanN, l.sg.length + " bosqich", jamiDaqiqa(l) + " daqiqa"]
            .filter(Boolean)
            .join(" · "),
        ),
      ),
      h("span.dm-qator__sana", l.ts ? sana(l.ts) : ""),
      ikon("ong", { o: 18 }),
    ),
  );
  const node = h(
    "div.sahifa",
    sarlavha({
      yol: YOL,
      nom: "Darslarim",
      izoh: L.length + " ta dars",
      amal: tugma("Yangi dars", {
        href: "/studiya?tur=dars#st-gen",
        ikonka: "plus",
      }),
    }),
    L.length
      ? h("div.dm-royxat", ...qatorlar)
      : bosh({
          ikonka: "dars",
          nom: "Hali dars yo‘q",
          matn: "Generatorda mavzu va formatni tanlang — dars bir bosishda yig‘iladi.",
          amal: tugma("Dars yig'ish", { href: "/studiya?tur=dars#st-gen" }),
        }),
  );
  return { title: "Darslarim", node };
}

/** 16.12: boshlashdan oldingi tekshiruv — rasmlar haqiqatan yuklanadimi, shu yerda sinaladi (muharrir va doska uchun bitta). */
export async function tekshiruv(l) {
  const yiq = new Set();
  await Promise.all(
    rasmlar(l).map(
      (u) =>
        new Promise((ok) => {
          const r = new Image();
          r.onload = ok;
          r.onerror = () => (yiq.add(u), ok());
          setTimeout(ok, 5000); // sekin tarmoq — xato emas
          r.src = /^(\/|https?:|data:)/.test(u) ? u : "/api/tq/" + u;
        }),
    ),
  );
  return darsTekshir(l, yiq);
}
export const tekshirRoyxati = (R, och) =>
  h(
    "ul.dm-tek",
    R.map((x) =>
      h(
        "li",
        h(
          och ? "button.dm-tek__b" : "a.dm-tek__b",
          {
            class: "dm-tek__b--" + x.daraja,
            ...(och
              ? { type: "button", onclick: () => och(x) }
              : { href: x.url }),
          },
          h("span", x.matn),
          ikon("ong", { o: 18 }),
        ),
      ),
    ),
  );

function muharrir(l, fans, query) {
  let vaqt;
  let oqim = Promise.resolve(); // saqlashlar ketma-ket: kechikkan eski so'rov yangisini bosib ketmasin
  const holat = h("span.dm-holat", { "aria-live": "polite" }, "Saqlangan");
  const saqla = () => {
    holat.textContent = "Saqlanmoqda…";
    clearTimeout(vaqt);
    vaqt = setTimeout(yoz, 600);
    if (tek.childElementCount) tekshir(); // ochiq ro'yxat tuzatish bilan birga qisqaradi
  };
  const yoz = () => {
    clearTimeout(vaqt);
    return (oqim = oqim.then(async () => {
      const r = await api("web.dars.save", { token: S.token, les: l });
      holat.textContent = r.ok ? "Saqlandi" : "Saqlanmadi: " + xm(r.err);
      holat.classList.toggle("dm-holat--xato", !r.ok);
      return !!r.ok;
    }));
  };
  // 16.12: dars xatosi doskada emas, shu yerda ko'rinadi. Jiddiysi boshlashni to'sadi, har qator o'sha savolga olib boradi.
  const tek = h("section.dm-tek-joy", { "aria-live": "polite" });
  let boshla = null; // tekshiruvdan keyin bajariladigan ish: doska, repetitsiya yoki ko'rik
  // tayyor() matnsiz kartochkani tashlab yuboradi — o'rni yo'qolmasin, ro'yxat kartochkalardan yig'iladi
  const kartalar = () => [...ozSavol.node.querySelectorAll(".jy-savol")];
  const hammaSavol = () => {
    const T = ozSavol.tayyor();
    return kartalar().map((k) =>
      k.querySelector(".jy-q").value.trim().length >= 3
        ? T.shift()
        : {
            q: "",
            o: [...k.querySelectorAll(".jy-var input.kiritma")].map(
              (x) => x.value,
            ),
          },
    );
  };
  const och = ({ joy, i }) => {
    const el = joy === "savol" ? kartalar()[i] : ro.children[i];
    if (!el) return;
    if (joy === "savol") el.closest("details").open = true;
    const d = el.querySelector("details.dm-mazmun");
    if (d) d.open = true;
    el.scrollIntoView({ block: "center" });
    el.classList.add("dm-tek-nishon");
    setTimeout(() => el.classList.remove("dm-tek-nishon"), 2500);
    (joy === "savol"
      ? el.querySelector(".jy-q")
      : d?.querySelector("input, textarea, select") || el.querySelector("input")
    )?.focus({ preventScroll: true });
  };
  let tekN = 0;
  async function tekshir() {
    const n = ++tekN;
    const R = await tekshiruv({ ...l, qs: hammaSavol() });
    if (n !== tekN) return null;
    const j = R.filter((x) => x.daraja === "jiddiy").length;
    mount(
      tek,
      R.length
        ? h(
            "div.dm-karta",
            h("h2.dm-sar", j ? "Avval tuzating" : "Boshlashdan oldin qarang"),
            tekshirRoyxati(R, och),
            !j && boshla
              ? h(
                  "div.qator-amal",
                  tugma("Baribir boshlash", { onclick: () => boshla() }),
                )
              : null,
          )
        : null,
    );
    return R;
  }
  const boshlash = (ish) => async () => {
    boshla = ish;
    if (!(await yoz()))
      return xabarnoma("Dars saqlanmadi. Internetni tekshiring.", "xato");
    const R = await tekshir();
    if (R && !R.length) return ish();
    tek.scrollIntoView({ block: "center" });
  };
  const meta = h("p.dm-meta");
  const metaYangila = () =>
    meta.replaceChildren(
      [
        l.fanN || fans.find((f) => f.id === l.set.split("-")[0])?.n,
        l.sg.length + " bosqich",
        jamiDaqiqa(l) + " daqiqa",
      ]
        .filter(Boolean)
        .join(" · "),
    );
  const nom = h("input.kiritma.dm-nom", {
    value: l.nm,
    maxlength: 80,
    "aria-label": "Dars nomi",
    oninput: (e) => ((l.nm = e.target.value.trim() || "Nomsiz dars"), saqla()),
  });

  const ro = h("ol.dm-bosqichlar");
  const chiz = () => {
    ro.replaceChildren(...l.sg.map((s, i) => bosqich(s, i)));
    metaYangila();
  };
  const ozgar = () => (chiz(), saqla());
  const bosqich = (s, i) => {
    const [tnom, birlik, min, maks] = TURLAR[s.t] || [s.t, "", 1, 1];
    const qadam = (d) => () => {
      s.n = Math.max(min, Math.min(maks, s.n + d));
      ozgar();
    };
    const sur = (d) => () => {
      const j = i + d;
      if (j < 0 || j >= l.sg.length) return;
      [l.sg[i], l.sg[j]] = [l.sg[j], l.sg[i]];
      ozgar();
    };
    const kichik = (ik, label, fn, off, sinf = "") =>
      h(
        "button.dm-kichik" + sinf,
        {
          type: "button",
          "aria-label": label,
          title: label,
          onclick: fn,
          disabled: off,
        },
        ik.length === 1 ? h("b", ik) : ikon(ik, { o: 18 }),
      );
    return h(
      "li.dm-bosqich",
      h("span.dm-raqam", String(i + 1)),
      h(
        "div.dm-bosqich__asos",
        h("input.kiritma.dm-bosqich__nom", {
          value: s.name,
          maxlength: 60,
          "aria-label": i + 1 + "-bosqich nomi",
          oninput: (e) => ((s.name = e.target.value.trim() || tnom), saqla()),
        }),
        h(
          "div.dm-bosqich__tur",
          h("span.dm-teg", tnom),
          s.t === "zanjir" &&
            h(
              "select.kiritma.dm-oyin",
              {
                "aria-label": "O'yin turi",
                onchange: (e) => (
                  (s.k = e.target.value),
                  (s.name = oyinNomi(s.k)),
                  ozgar()
                ),
              },
              ...oyinTanlovi().map(([k, n]) =>
                h(
                  "option",
                  { value: k, selected: k === s.k },
                  n + (sinovda(k) ? " (sinovda)" : ""),
                ),
              ),
            ),
          s.t === "doska" &&
            h(
              "select.kiritma.dm-oyin",
              {
                "aria-label": "Doska o'yini",
                onchange: (e) => (
                  (s.g = e.target.value),
                  (s.name = DOSKA_NOM.find(([k]) => k === s.g)[1]),
                  ozgar()
                ),
              },
              ...DOSKA_NOM.map(([k, n]) =>
                h("option", { value: k, selected: k === s.g }, n),
              ),
            ),
        ),
      ),
      birlik
        ? h(
            "div.dm-son",
            kichik("−", "Kamaytirish", qadam(-1), s.n <= min),
            h("span", h("b", String(s.n)), " " + birlik),
            kichik("+", "Ko‘paytirish", qadam(1), s.n >= maks),
          )
        : h("div.dm-son", h("span", daqiqa(s) + " daqiqa")),
      h(
        "div.dm-amallar",
        MAZMUN[s.t] &&
          kichik(
            "qalam",
            "Mazmunini tahrirlash",
            (e) => {
              const d = e.currentTarget
                .closest("li")
                .querySelector("details.dm-mazmun");
              d.open = !d.open;
            },
            false,
            ".dm-qalam",
          ),
        kichik("strelka", "Yuqoriga", sur(-1), i === 0, ".dm-yuq"),
        kichik("strelka", "Pastga", sur(1), i === l.sg.length - 1, ".dm-past"),
        kichik("yop", "O‘chirish", () => (l.sg.splice(i, 1), ozgar())),
      ),
      MAZMUN[s.t] &&
        h(
          "details.dm-mazmun",
          h("summary", "Mazmuni"),
          h("div.dm-mazmun__ichi", MAZMUN[s.t](s, saqla, chiz)),
        ),
    );
  };

  const turTanla = h(
    "select.kiritma",
    { "aria-label": "Bosqich turi" },
    ...Object.keys(TURLAR).map((t) => h("option", { value: t }, TURLAR[t][0])),
  );
  const qosh = h(
    "div.dm-qosh",
    turTanla,
    tugma("Bosqich qo‘shish", {
      tur: "oq",
      ikonka: "plus",
      onclick: () => {
        if (l.sg.length >= 20)
          return (holat.textContent = "Ko‘pi bilan 20 bosqich");
        const t = turTanla.value;
        const [n, , min] = TURLAR[t];
        l.sg.push(
          t === "zanjir"
            ? { t, name: "Viktorina", n: 10, k: "quiz" }
            : {
                t,
                name: n,
                n: Math.max(min, t === "kazus" ? 12 : t === "notes" ? 10 : 3),
                ...(BOSH[t] ? BOSH[t]() : {}),
              },
        );
        ozgar();
      },
    }),
  );

  const ochir = async () => {
    if (!confirm("«" + l.nm + "» darsi o‘chirilsinmi?")) return;
    const r = await api("web.dars.del", { token: S.token, id: l.id });
    if (r.ok) bor("/studiya/darslar", { almashtir: true });
    else holat.textContent = "O‘chirilmadi: " + xm(r.err);
  };

  // 15.12: yozilgan bo'lsa, darsning hamma o'yinlari mavzu banki o'rniga shu savollar bilan o'tadi
  const ozSavol = savolYozish({
    saqlangan: l.qs,
    turlar: ["test", "tf"],
    ozgar: () => ((l.qs = ozSavol.tayyor()), saqla()),
  });
  const efirUrl = "/studiya/dars/" + encodeURIComponent(l.id) + "/efir";
  chiz();
  const node = h(
    "div.sahifa.dm",
    sarlavha({
      yol: [...YOL, { nom: "Darslarim", url: "/studiya/darslar" }],
      nom: l.nm,
    }),
    h(
      "section.dm-bosh",
      h(
        "div.dm-bosh__chap",
        nom,
        h("p.dm-meta-qator", meta, holat),
        !l.set && mavzuTanla(l, fans, () => (metaYangila(), saqla())),
      ),
      h(
        "div.dm-bosh__amal",
        tugma("Boshlash", {
          onclick: boshlash(() => bor(efirUrl)),
          ikonka: "oyinlar",
        }),
        tugma("Repetitsiya", {
          onclick: boshlash(() => bor(efirUrl + "?sinov=1")),
          tur: "oq",
          ikonka: "monitor",
        }),
        h(
          "details.dm-yana",
          h(
            "summary.btn.btn--oq",
            { "aria-label": "Boshqa amallar" },
            ikon("menyu", { o: 18 }),
            h("span", "Yana"),
          ),
          h(
            "div.dm-yana__menyu",
            tugma("Talaba ko‘zi bilan", {
              onclick: boshlash(async () =>
                (await import("./dars-korik.js")).korik(l),
              ),
              tur: "oq",
              ikonka: "odamlar",
            }),
            tugma("Uyga vazifa", {
              href: "/studiya/vazifa?les=" + encodeURIComponent(l.id),
              tur: "oq",
              ikonka: "vazifa",
            }),
            tugma("Varaqa (PDF)", {
              href: "/studiya/varaq?les=" + encodeURIComponent(l.id),
              tur: "oq",
              ikonka: "hujjat",
            }),
            tugma("Natijalar", {
              href: "/studiya/natija",
              tur: "oq",
              ikonka: "grafik",
            }),
            darsUlash(l),
            tugma("Darsni o‘chirish", {
              tur: "oq",
              ikonka: "yop",
              onclick: ochir,
            }),
          ),
        ),
      ),
    ),
    tek,
    h("section.dm-karta", h("h2.dm-sar", "Bosqichlar"), ro, qosh),
    h(
      "section.dm-karta",
      h(
        "details.dm-oz",
        { open: !!l.qs?.length },
        h("summary.dm-sar", "O‘z savollarim (ixtiyoriy)"),
        ozSavol.node,
      ),
    ),
  );
  // doskadagi tekshiruvdan kelgan havola: ?savol=3 yoki ?bosqich=2
  for (const joy of ["savol", "bosqich"])
    if (query?.get(joy))
      setTimeout(() => och({ joy, i: query.get(joy) - 1 }), 300);
  return { title: l.nm, node };
}

/* ---------- bosqich mazmuni (eski «kengaytirilgan muharrir» o'rniga) ---------- */
const BOSH = {
  doska: () => ({ g: "omad", name: "Omad g‘ildiragi", n: 6 }),
  ovoz: () => ({ q: "", o: ["Ha", "Yo‘q"] }),
  ochiq: () => ({ q: "" }),
  bulut: () => ({ q: "" }),
  belgi: () => ({ q: "", txt: "", ok: [] }),
  jadval: () => ({ q: "", cats: ["Ha", "Yo‘q"], it: [] }),
  taqdim: () => ({ sl: [{ k: "t", h: "", txt: "" }] }),
};
const qatorlar = (v) =>
  String(v || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
const gaplar = (t) =>
  String(t || "")
    .split(/(?<=[.!?;])\s+/)
    .filter(Boolean);
const maydon = (nom, el) => h("label.maydon", h("span", nom), el);
const kir = (s, k, saqla, o = {}) =>
  h(o.ko ? "textarea.kiritma" : "input.kiritma", {
    value: s[k] ?? "",
    rows: o.ko || undefined,
    maxlength: o.max || 300,
    placeholder: o.ph || "",
    oninput: (e) => ((s[k] = e.target.value), saqla()),
  });
const getJ = (u) =>
  fetch(u)
    .then((r) => r.json())
    .catch(() => null);
let KZ = null;
let MK = null;

const MAZMUN = {
  kazus: (s, saqla) => {
    const tanla = h(
      "select.kiritma",
      { onchange: (e) => ((s.ref = e.target.value || undefined), saqla()) },
      h("option", { value: "" }, "O‘z matnim (pastda)"),
    );
    (KZ ||= getJ("/data/kazus.json")).then((L) =>
      tanla.append(
        ...(L || []).map((k) =>
          h("option", { value: k.id, selected: k.id === s.ref }, k.title),
        ),
      ),
    );
    return [
      maydon("Doyse kazusi", tanla),
      maydon(
        "Kazus matni",
        kir(s, "txt", saqla, { ko: 6, max: 1500, ph: "Holat: … Savol: …" }),
      ),
    ];
  },
  metod: (s, saqla) => {
    const tanla = h(
      "select.kiritma",
      { onchange: (e) => ((s.ref = e.target.value), saqla()) },
      h("option", { value: "" }, "Metodikani tanlang"),
    );
    (MK ||= getJ("/data/metodika.json")).then((M) =>
      tanla.append(
        ...(M?.metod || []).map((m) =>
          h("option", { value: m.id, selected: m.id === s.ref }, m.nom),
        ),
      ),
    );
    return [maydon("Metodika", tanla)];
  },
  video: (s, saqla) => [
    maydon(
      "YouTube havolasi",
      h("input.kiritma", {
        value: s.yt ? "https://youtu.be/" + s.yt : "",
        placeholder: "https://youtu.be/… (bo‘sh — mavzu videosi)",
        oninput: (e) => {
          const m =
            /(?:v=|youtu\.be\/|embed\/|^)([A-Za-z0-9_-]{11})(?:$|[?&/])/.exec(
              e.target.value.trim(),
            );
          s.yt = m ? m[1] : undefined;
          saqla();
        },
      }),
    ),
  ],
  // S19 (12.12): qoidalar bosqichi — o'z matnini yozish mumkin (bo'sh bo'lsa mavzu bazasidan)
  notes: (s, saqla) => [
    maydon(
      "O‘z qoidalaringiz (har qatorda bittasi, ko‘pi bilan 5 ta)",
      h("textarea.kiritma", {
        rows: 5,
        maxlength: 2000,
        value: s.txt || "",
        placeholder: "Bo‘sh qolsa — mavzu bazasidan 5 ta qoida",
        oninput: (e) => ((s.txt = e.target.value.trim() || undefined), saqla()),
      }),
    ),
  ],
  uy: (s, saqla) => [
    maydon(
      "Topshiriq izohi (ixtiyoriy)",
      h("textarea.kiritma", {
        rows: 3,
        maxlength: 600,
        value: s.txt || "",
        placeholder: "Masalan: 2-kazusni yeching va javobni yozma topshiring",
        oninput: (e) => ((s.txt = e.target.value.trim() || undefined), saqla()),
      }),
    ),
  ],
  ochiq: (s, saqla) => [
    maydon(
      "Kazus matni (ixtiyoriy)",
      kir(s, "txt", saqla, { ko: 5, max: 1500 }),
    ),
    maydon(
      "Savol",
      kir(s, "q", saqla, {
        ph: "Masalan: Sudlanuvchining harakatida qasd bormi? Asoslang.",
      }),
    ),
    maydon(
      "Namunaviy javob (baholash uchun, talabaga ko‘rinmaydi)",
      kir(s, "mez", saqla, { ko: 4, max: 1500 }),
    ),
  ],
  bulut: (s, saqla) => [
    maydon(
      "Savol",
      kir(s, "q", saqla, {
        ph: "Masalan: «Adolat» so‘zini bir so‘z bilan izohlang",
      }),
    ),
  ],
  ovoz: (s, saqla, chiz) => [
    maydon(
      "Savol",
      kir(s, "q", saqla, { ph: "Masalan: Sud kimni haq deb topadi?" }),
    ),
    maydon(
      "Variantlar (har qatorda bittasi, 2–6 ta)",
      h("textarea.kiritma", {
        rows: 4,
        value: (s.o || []).join("\n"),
        oninput: (e) => ((s.o = qatorlar(e.target.value).slice(0, 6)), saqla()),
        onchange: chiz,
      }),
    ),
    maydon(
      "To‘g‘ri yechim (ixtiyoriy)",
      h(
        "select.kiritma",
        {
          onchange: (e) => (
            (s.c = e.target.value === "" ? undefined : +e.target.value),
            saqla()
          ),
        },
        h("option", { value: "" }, "Yo‘q"),
        (s.o || []).map((o, j) =>
          h("option", { value: j, selected: s.c === j }, o),
        ),
      ),
    ),
  ],
  belgi: (s, saqla, chiz) => {
    const ok = h("fieldset.dm-ok", h("legend", "To‘g‘ri gaplar"));
    const yangila = () =>
      mount(
        ok,
        h("legend", "To‘g‘ri gaplar"),
        gaplar(s.txt).length
          ? gaplar(s.txt).map((g, j) =>
              h(
                "label",
                h("input", {
                  type: "checkbox",
                  checked: (s.ok || []).includes(j),
                  onchange: (e) => (
                    (s.ok = e.target.checked
                      ? [...new Set([...(s.ok || []), j])]
                      : (s.ok || []).filter((x) => x !== j)),
                    saqla()
                  ),
                }),
                " ",
                g,
              ),
            )
          : h("small", "Matn yozing — keyin to‘g‘ri gaplarni belgilaysiz."),
      );
    yangila();
    const matn = h("textarea.kiritma", {
      rows: 5,
      maxlength: 1200,
      value: s.txt || "",
      oninput: (e) => ((s.txt = e.target.value), (s.ok = []), saqla()),
      onchange: yangila,
    });
    return [
      maydon(
        "Savol",
        kir(s, "q", saqla, {
          ph: "Masalan: Ayblovni tasdiqlovchi gaplarni belgilang",
        }),
      ),
      maydon("Matn (kazus yoki modda)", matn),
      ok,
    ];
  },
  jadval: (s, saqla) => [
    maydon(
      "Savol",
      kir(s, "q", saqla, { ph: "Masalan: Aybning shaklini aniqlang" }),
    ),
    maydon(
      "Ustunlar (har qatorda bittasi, 2–4 ta)",
      h("textarea.kiritma", {
        rows: 3,
        value: (s.cats || []).join("\n"),
        oninput: (e) => (
          (s.cats = qatorlar(e.target.value).slice(0, 4)),
          saqla()
        ),
      }),
    ),
    maydon(
      "Bandlar: «matn | ustun raqami» (12 tagacha)",
      h("textarea.kiritma", {
        rows: 6,
        placeholder: "Oqibatini ko‘zlagan | 1",
        value: (s.it || []).map((y) => y.x + " | " + (y.c + 1)).join("\n"),
        oninput: (e) => {
          s.it = qatorlar(e.target.value)
            .slice(0, 12)
            .map((x) => {
              const [a, b] = x.split("|");
              return {
                x: a.trim(),
                c: Math.max(0, (parseInt(b, 10) || 1) - 1),
              };
            });
          saqla();
        },
      }),
    ),
  ],
  taqdim: (s, saqla, chiz) => {
    s.sl ||= [];
    const ro = h("ol.dm-slaydlar");
    const qayta = () =>
      mount(
        ro,
        s.sl.map((g, j) => slayd(g, j)),
      );
    const slayd = (g, j) => {
      const ochir = h(
        "button.dm-kichik",
        {
          type: "button",
          "aria-label": j + 1 + "-slaydni o‘chirish",
          onclick: () => (s.sl.splice(j, 1), saqla(), qayta()),
        },
        ikon("yop", { o: 16 }),
      );
      if (g.k === "p" || g.img)
        return h(
          "li.dm-slayd",
          h(
            "span",
            j +
              1 +
              ". " +
              (g.k === "p" ? "PDF slayd" : "Rasmli slayd") +
              (g.h ? ": " + g.h : ""),
          ),
          ochir,
        );
      const turSel = h(
        "select.kiritma",
        {
          "aria-label": "Slayd turi",
          onchange: (e) => (
            (s.sl[j] =
              e.target.value === "q"
                ? { k: "q", q: "", o: ["", ""], c: 0 }
                : { k: "t", h: "", txt: "" }),
            saqla(),
            qayta()
          ),
        },
        h("option", { value: "t", selected: g.k === "t" }, "Matn"),
        h("option", { value: "q", selected: g.k === "q" }, "Savol"),
      );
      const ichi =
        g.k === "q"
          ? [
              kir(g, "q", saqla, { ph: "Savol" }),
              h("textarea.kiritma", {
                rows: 3,
                placeholder: "Variantlar, har qatorda bittasi",
                value: (g.o || []).join("\n"),
                oninput: (e) => (
                  (g.o = qatorlar(e.target.value).slice(0, 6)),
                  saqla()
                ),
                onchange: qayta,
              }),
              h(
                "select.kiritma",
                {
                  "aria-label": "To‘g‘ri javob",
                  onchange: (e) => ((g.c = +e.target.value), saqla()),
                },
                (g.o || []).map((o, k) =>
                  h(
                    "option",
                    { value: k, selected: g.c === k },
                    "To‘g‘ri: " + o,
                  ),
                ),
              ),
            ]
          : [
              kir(g, "h", saqla, { ph: "Sarlavha", max: 120 }),
              kir(g, "txt", saqla, { ko: 3, ph: "Matn", max: 900 }),
            ];
      return h(
        "li.dm-slayd",
        h("div.dm-slayd__bosh", h("b", j + 1 + "."), turSel, ochir),
        ...ichi,
      );
    };
    qayta();
    return [
      ro,
      h(
        "button.btn.btn--oq.btn--kichik",
        {
          type: "button",
          onclick: () =>
            s.sl.length < 40
              ? (s.sl.push({ k: "t", h: "", txt: "" }), saqla(), qayta())
              : null,
        },
        ikon("plus", { o: 16 }),
        h("span", "Slayd qo‘shish"),
      ),
    ];
  },
};

/** Mavzusiz dars (masalan, interaktiv kartadan): o'yin va savollar olinadigan mavzuni tanlash. */
function mavzuTanla(l, fans, ozgar) {
  const mavzu = h(
    "select.kiritma",
    {
      "aria-label": "Mavzu",
      disabled: true,
      onchange: (e) => (
        (l.set = e.target.value),
        (l.fanN = fans.find((f) => f.id === l.set.split("-")[0])?.n || ""),
        ozgar(),
        (quti.hidden = !!l.set)
      ),
    },
    h("option", { value: "" }, "Avval fanni tanlang"),
  );
  const fan = h(
    "select.kiritma",
    {
      "aria-label": "Fan",
      onchange: async (e) => {
        const R = await apiGet("oyinlar", {}, { ttl: 3600_000 }).catch(
          () => ({}),
        );
        const kor = new Set();
        const L = (R.list || []).filter(
          (g) => g.fan === e.target.value && !kor.has(g.t) && kor.add(g.t),
        );
        mavzu.replaceChildren(
          h(
            "option",
            { value: "" },
            L.length ? "Mavzuni tanlang" : "Bu fanda mavzu yo‘q",
          ),
          ...L.map((g) => h("option", { value: g.fan + "-" + g.t }, g.title)),
        );
        mavzu.disabled = !L.length;
      },
    },
    h("option", { value: "" }, "Fan"),
    ...fans
      .filter((f) => f.st !== "soon")
      .map((f) => h("option", { value: f.id }, f.n)),
  );
  const quti = h(
    "div.dm-mavzu",
    h("span.kichik", "Savollar qaysi mavzudan olinsin?"),
    h("div.dm-mavzu__q", fan, mavzu),
  );
  return quti;
}
