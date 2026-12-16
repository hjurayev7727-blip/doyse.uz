// Ilova qobig'i (12.12.2026, v26 — Sultan tasdiqladi):
//  · kompyuter — chap tomonda suzuvchi shisha menyu: tepada burger + logo, nomlari bilan ochiq (G3); burger uni belgilarga yig'adi,
//    tanlov eslab qolinadi; 1280 px dan tor ekranda o'zi yig'iladi (G5). Yuqorida shisha panel: qidiruv, Kod, Chat, qo'ng'iroq,
//    coin (+), avatar menyusi (G11–G13, H5, J2, J15). Pastki o'ng burchakda «Murojaat» (H1, H21).
//  · telefon va mini app — yuqorida menyu/logo/coin/qo'ng'iroq/avatar, pastda suzuvchi shisha tablar (Bosh · Sertifikat · Fanlar · Dars · Chat).
// Bir marta chiziladi, sahifa almashganda faqat faol band va foydalanuvchi qismi yangilanadi.
import { h, mount, son, ism } from "../core/dom.js";
import { bayrammi, girlyanda } from "../core/bayram.js";
import { api } from "../core/api.js";
import { S, kirganmi, chiqish, kuzat } from "../core/sessiya.js";
import { ikon } from "./ikon.js";
import { PANEL, TABLAR, faolmi } from "./nav.js";
import { ota, otaNomi, orqagaQayt } from "../core/orqaga.js";
import { bor } from "../core/router.js";

let el = {};
const tabJoy = {}; // K5: tab → oxirgi sahifa
const K_MENYU = "dy_menyu"; // 'yigiq' | 'ochiq' (kompyuterda foydalanuvchi tanlovi)
const ol = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const yoz = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};

let qidT;
export function qobiqYasash(ildiz) {
  const asosiy = h("main#main.asosiy", { tabindex: "-1" });
  const qidiruv = h(
    "form.qidir",
    {
      role: "search",
      action: "/qidiruv",
      onsubmit: (e) => (
        e.preventDefault(),
        bor("/qidiruv?q=" + encodeURIComponent(e.target.q.value.trim()))
      ),
    },
    ikon("qidiruv", { o: 20 }),
    h("input", {
      name: "q",
      type: "search",
      placeholder: "Fan, mavzu, o‘yin, qonun moddasi…",
      "aria-label": "Butun sayt bo‘yicha qidirish",
      autocomplete: "off",
      // P31/P32 (12.12): bitta qidiruv maydoni — yozayotganda natijalar jonli chiqadi (/qidiruv sahifasida)
      oninput: (e) => {
        clearTimeout(qidT);
        const v = e.target.value;
        qidT = setTimeout(() => {
          if (location.pathname === "/qidiruv")
            dispatchEvent(new CustomEvent("dy-qidir", { detail: v }));
          else if (v.trim().length >= 2)
            bor("/qidiruv?q=" + encodeURIComponent(v.trim()));
        }, 180);
      },
    }),
  );
  const yuqori = h(
    "header.yuqori.shisha",
    h(
      "a.ibtn.yuqori__menyu",
      { href: "/qidiruv", "aria-label": "Qidiruv va barcha bo‘limlar" },
      ikon("qidiruv"),
    ),
    // K1/K6: ichki sahifada tepada chapda «← Ota bo'lim» (telefonda logotip o'rnida)
    (el.orqaga = h(
      "a.yuqori__orqaga",
      {
        href: "/",
        hidden: true,
        onclick: (e) => (e.preventDefault(), orqagaQayt()),
      },
      ikon("chap", { o: 22 }),
      h("span"),
    )),
    h(
      "a.logo.yuqori__logo",
      { href: "/", "aria-label": "Doyse — bosh sahifa" },
      logo(32),
      h("span.logo__soz", "doyse", h("span.logo__uz", ".uz")),
    ),
    qidiruv,
    h("span.yuqori__bosh"),
    h(
      "nav.yuqori__ong",
      { "aria-label": "Tezkor amallar" },
      h(
        "a.htug.yuqori__kod",
        {
          href: "/kod",
          "aria-label": "Kod bilan kirish: seminar yoki jonli o'yin",
          onclick: (e) => (
            e.preventDefault(),
            import("../pages/kod.js").then((m) => m.kodOyna())
          ),
        },
        h("span.htug__doira", ikon("qr", { o: 16 })),
        h("span", "Kod"),
      ),
      h(
        "a.ibtn.yuqori__qidtel",
        { href: "/qidiruv", "aria-label": "Qidiruv" },
        ikon("qidiruv"),
      ),
      (el.chat = h(
        "a.ibtn.yuqori__chat",
        { href: "/chat", "aria-label": "Chat" },
        ikon("chat"),
        h("span.nishon", { hidden: true }),
      )),
      (el.qongiroq = h(
        "a.ibtn.yuqori__qong",
        { href: "/kabinet/bildirishnomalar", "aria-label": "Bildirishnomalar" },
        ikon("qongiroq"),
      )),
      (el.coin = h("span.coin", { hidden: true })),
      (el.foyd = h("div.foyd")),
    ),
  );
  const panel = h(
    "nav.panel.shisha",
    { "aria-label": "Asosiy menyu" },
    h(
      "div.panel__bosh",
      h(
        "button.burger",
        {
          type: "button",
          "aria-label": "Menyuni yig‘ish yoki ochish",
          "aria-expanded": "true",
          onclick: menyuAlmashtir,
        },
        ikon("menyu"),
      ),
      h(
        "a.logo.panel__logo",
        { href: "/", "aria-label": "Doyse — bosh sahifa" },
        logo(30),
        h("span.logo__soz", "doyse", h("span.logo__uz", ".uz")),
      ),
    ),
    ...PANEL.map(guruh),
  );
  const tablar = h(
    "nav.tablar.shisha",
    { "aria-label": "Bo‘limlar" },
    ...TABLAR.map((t) =>
      h(
        "a.tab",
        { href: t.url, dataset: { url: t.url } },
        h(
          "span.tab__ik",
          ikon(t.ikon, { o: 22 }),
          t.url === "/chat" && h("span.nishon", { hidden: true }),
        ),
        h("span", t.nom),
      ),
    ),
  );
  el = { ...el, asosiy, panel, tablar, yuqori };
  // Y10 (15.12): Yangi yil mavsumida sarlavha ostida girlyanda chiroqlari
  const gir = () => {
    yuqori.querySelector(":scope > .girlyanda")?.remove();
    if (bayrammi()) yuqori.append(girlyanda(48));
  };
  gir();
  addEventListener("dy-bayram", gir);
  // P27 (12.12): suzuvchi «Murojaat» tugmasi yo'q — Murojaat va AI ustoz Chat ichida
  // Footer: bitta qator (Sultan 16.12: "hamma saytda 1 qator")
  const fa = (href, t) =>
    h(
      "a",
      href.startsWith("http")
        ? { href, target: "_blank", rel: "noopener" }
        : { href },
      t,
    );
  const footer = h(
    "footer.futer",
    h(
      "nav.futer__ichi",
      { "aria-label": "Sayt ostki menyusi" },
      h("span", "© " + new Date().getFullYear() + " Doyse"),
      fa("/tariflar", "Tariflar"),
      fa("/shartlar", "Oferta"),
      fa("/maxfiylik", "Maxfiylik"),
      fa("/chat/yordam", "Murojaat"),
      fa("https://t.me/doyse_uz_bot", "Telegram"),
    ),
  );
  mount(ildiz, panel, yuqori, h("div.sahna", asosiy, footer), tablar);
  menyuHolat();
  addEventListener("resize", menyuHolat, { passive: true });
  // shisha: sahifa aylantirilganda panel va tablar shaffof oyna bo'ladi (H4)
  const aylan = () =>
    document.documentElement.classList.toggle("aylangan", scrollY > 8);
  addEventListener("scroll", aylan, { passive: true });
  aylan();
  foydalanuvchi();
  chatKuzat();
  return asosiy;
}

/* ---------- chap menyu: ochiq / yig'iq ---------- */
let vaqtinchaOchiq = false;
function menyuHolat() {
  const tor = innerWidth < 1280;
  const yigiq = tor ? !vaqtinchaOchiq : ol(K_MENYU) === "yigiq";
  document.documentElement.classList.toggle("menyu-yigiq", yigiq);
  document.documentElement.classList.toggle(
    "menyu-ustida",
    tor && vaqtinchaOchiq,
  );
  el.panel
    ?.querySelector(".burger")
    ?.setAttribute("aria-expanded", String(!yigiq));
}
function menyuAlmashtir() {
  if (innerWidth < 1280) vaqtinchaOchiq = !vaqtinchaOchiq;
  else yoz(K_MENYU, ol(K_MENYU) === "yigiq" ? "ochiq" : "yigiq");
  menyuHolat();
}

function guruh(g) {
  return h(
    "div.panel__guruh",
    {
      class: [
        g.chiziq && "panel__guruh--chiziq",
        g.pastda && "panel__guruh--past",
      ]
        .filter(Boolean)
        .join(" "),
      role: "group",
      "aria-label": g.guruh || "Boshqa",
    },
    ...g.bandlar.map((b) =>
      h(
        "a.band",
        {
          href: b.url,
          title: b.nom,
          dataset: {
            url: b.url,
            ruxsat: b.ruxsat || "",
            kirish: b.kirish ? "1" : "",
          },
        },
        h(
          "span.band__ik",
          ikon(b.ikon, { o: 22 }),
          b.nishon && h("span.nishon", { hidden: true }),
        ),
        h("span.band__nom", b.nom),
        b.ruxsat &&
          h(
            "span.band__qulf",
            { "aria-hidden": "true" },
            ikon("qulf", { o: 12 }),
          ),
      ),
    ),
  );
}

/** Sahifa almashganda: faol band, menyu qulflari, bosh sahifa rejimi. */
export function qobiqYangila(path) {
  document.body.classList.toggle(
    "chat-sahifa",
    path === "/chat" || path.startsWith("/chat/"),
  ); // P39: chatda footer yo'q
  document.body.classList.toggle("uy-sahifa", path === "/");
  const o = ota(path);
  el.orqaga.hidden = !o;
  document.body.classList.toggle("ichkarida", !!o);
  // P23 (12.12): Kabinet ichida kompyuterda strelka yo'q — yon menyu + non yo'li yetarli
  document.body.classList.toggle(
    "kabinet-ichi",
    /^\/(kabinet|profil)(\/|$)/.test(path),
  );
  if (o) {
    el.orqaga.href = o;
    el.orqaga.lastChild.textContent = otaNomi(o);
    el.orqaga.setAttribute("aria-label", "Orqaga: " + otaNomi(o));
  }
  avatarYop();
  if (vaqtinchaOchiq) ((vaqtinchaOchiq = false), menyuHolat());
  for (const a of el.panel.querySelectorAll(".band")) {
    const faol = faolmi(a.dataset.url, path);
    a.classList.toggle("faol", faol);
    faol
      ? a.setAttribute("aria-current", "page")
      : a.removeAttribute("aria-current");
    a.classList.toggle(
      "qulfli",
      a.dataset.ruxsat === "ustoz" && !S.ustoz && S.rol !== "admin",
    );
  }
  // K5: har tab oxirgi ochilgan joyini eslaydi; faol tabni yana bosish — bo'lim boshiga
  const joy = TABLAR.find((x) => x.mos(path));
  if (joy) tabJoy[joy.url] = path + location.search;
  for (const a of el.tablar.querySelectorAll(".tab")) {
    const t = TABLAR.find((x) => x.url === a.dataset.url);
    const faol = t.mos(path);
    a.href = faol ? t.url : tabJoy[t.url] || t.url;
    a.classList.toggle("faol", faol);
    faol
      ? a.setAttribute("aria-current", "page")
      : a.removeAttribute("aria-current");
  }
  foydalanuvchi();
}

/* P92 (12.12): telefonda coin bosilsa — to'liq sahifa emas, pastdan varaq (J22) */
function coinVaraq(e) {
  if (matchMedia("(min-width: 1024px)").matches) return;
  e.preventDefault();
  const d = h(
    "dialog.coin-varaq",
    { "aria-label": "Doyse coin" },
    h(
      "div.coin-varaq__bosh",
      tangaBelgi(40),
      h(
        "div",
        h("span.kichik", "Balansingiz"),
        h("strong.h2", son(S.tanga) + " coin"),
      ),
      h(
        "button.ibtn",
        { type: "button", "aria-label": "Yopish", onclick: () => d.close() },
        ikon("yop"),
      ),
    ),
    h(
      "div.coin-varaq__amal",
      ...[
        ["/coin/olish", "plus", "Olish"],
        ["/coin/shop", "hamyon", "Do'kon"],
        ["/coin/bozor", "tarozi", "Bozor"],
        ["/coin/auksion", "soat", "Auksion"],
      ].map(([url, ik, nom]) =>
        h(
          "a.coin-varaq__k",
          { href: url },
          h("span", ikon(ik, { o: 22 })),
          nom,
        ),
      ),
    ),
    h("a.btn.btn--oq.btn--keng", { href: "/coin#tarix" }, "Hamyon va tarix"),
  );
  d.addEventListener(
    "click",
    (x) => (x.target === d || x.target.closest("a")) && d.close(),
  );
  d.addEventListener("close", () => d.remove());
  document.body.append(d);
  d.showModal();
}

/* ---------- foydalanuvchi: coin, avatar, avatar menyusi ---------- */
export function foydalanuvchi() {
  if (!el.foyd) return;
  if (!S.tayyor || (S.token && S.tarmoqXato && !kirganmi())) {
    el.coin.hidden = true;
    return mount(el.foyd, h("span.skelet.skelet--doira"));
  }
  if (!kirganmi()) {
    el.coin.hidden = true;
    el.chat.hidden = true;
    el.qongiroq.hidden = true;
    return mount(
      el.foyd,
      h("a.btn.btn--sariq.yuqori__kirish", { href: "/kirish" }, "Kirish"),
    );
  }
  el.chat.hidden = false;
  el.qongiroq.hidden = true; // P33 (12.12): qo'ng'iroqcha yo'q — bildirishnomalar Chat ichida
  el.coin.hidden = false;
  mount(
    el.coin,
    h(
      "a.coin__asos",
      {
        href: "/coin",
        "aria-label": son(S.tanga) + " coin — Doyse coin markazi",
        title: son(S.tanga) + " coin",
        dataset: { coin: "" },
        onclick: coinVaraq,
      },
      tangaBelgi(20),
      h("strong", qisqaSon(S.tanga)),
    ),
    h(
      "a.coin__plus",
      { href: "/coin/olish", "aria-label": "Coin olish" },
      ikon("plus", { o: 14 }),
    ),
  );
  const tugma = h(
    "button.avatar.avatar--tugma",
    {
      type: "button",
      "aria-label": "Profil menyusi: " + S.ism,
      "aria-haspopup": "menu",
      "aria-expanded": "false",
      title: S.ism,
      onclick: avatarAlmashtir,
      dataset: { fr: S.uy?.fr || "" },
    },
    harflar(S.ism),
  );
  el.avatarTugma = tugma;
  mount(el.foyd, tugma);
}

function avatarAlmashtir(e) {
  e?.stopPropagation();
  if (el.ochma) return avatarYop();
  const tarif = S.vip ? "VIP" : S.premium ? "Premium" : "Bepul tarif";
  el.ochma = h(
    "div.ochma.shisha",
    { role: "menu", "aria-label": "Profil" },
    h(
      "a.ochma__bosh",
      { href: "/kabinet", role: "menuitem" },
      h("span.avatar", { dataset: { fr: S.uy?.fr || "" } }, harflar(S.ism)),
      h(
        "span",
        h("strong", S.ism),
        h("small", tarif + " · " + son(S.tanga) + " coin"),
      ),
    ),
    // U6 (13.12): avatar menyusi — 6 band: Profil, Ustoz kabineti, Doyse coin, To'lovlar va tarif, Sozlamalar, Chiqish
    ...[
      { nom: "Profil", ikon: "profil", url: "/kabinet" },
      { nom: "Ustoz kabineti", ikon: "ustoz", url: "/ustoz" },
      { nom: "Doyse coin", ikon: "tanga", url: "/coin" },
      { nom: "To'lovlar va tarif", ikon: "hamyon", url: "/kabinet/tolovlar" },
      { nom: "Sozlamalar", ikon: "sozlama", url: "/kabinet/sozlamalar" },
    ].map((k) =>
      h(
        "a.band",
        { href: k.url, role: "menuitem" },
        h("span.band__ik", ikon(k.ikon, { o: 20 })),
        h("span.band__nom", k.nom),
      ),
    ),
    h("hr.ochma__chiziq"),
    h(
      "button.band.ochma__chiq",
      {
        type: "button",
        role: "menuitem",
        onclick: async () => (await chiqish(), location.assign("/")),
      },
      h("span.band__ik", ikon("chiqish", { o: 20 })),
      h("span.band__nom", "Chiqish"),
    ),
  );
  document.body.append(el.ochma);
  el.avatarTugma?.setAttribute("aria-expanded", "true");
  el.ochma.querySelector("a")?.focus({ preventScroll: true });
  setTimeout(() => {
    document.addEventListener("click", tashqariBosildi);
    document.addEventListener("keydown", escBosildi);
  });
}
const tashqariBosildi = (e) => !el.ochma?.contains(e.target) && avatarYop();
const escBosildi = (e) =>
  e.key === "Escape" && (avatarYop(), el.avatarTugma?.focus());
function avatarYop() {
  el.ochma?.remove();
  el.ochma = null;
  el.avatarTugma?.setAttribute("aria-expanded", "false");
  document.removeEventListener("click", tashqariBosildi);
  document.removeEventListener("keydown", escBosildi);
}

/* ---------- o'qilmagan chat xabarlari (J2, J5): yuqori panel, chap menyu va pastki tabda son ---------- */
export const K_KORILGAN = "dy_chat_korildi"; // { xona: oxirgi ko'rilgan vaqt }
export const korilganlar = () => {
  try {
    return JSON.parse(ol(K_KORILGAN) || "{}") || {};
  } catch {
    return {};
  }
};
export function korildi(xona, ts = Date.now()) {
  const k = korilganlar();
  k[xona || "all"] = Math.max(Number(k[xona || "all"]) || 0, ts);
  yoz(K_KORILGAN, JSON.stringify(k));
}
let chatVaqt = null;
export async function chatSoni() {
  if (!kirganmi() || !S.stok) return nishonQoy(0);
  const r = await api("y9.rooms", { stok: S.stok, seen: korilganlar() });
  if (r.ok) nishonQoy((r.rooms || []).reduce((s, x) => s + (x.unread || 0), 0));
}
function nishonQoy(n) {
  for (const b of document.querySelectorAll(
    ".yuqori__chat .nishon, .tab .nishon, .band .nishon",
  )) {
    b.hidden = !n;
    b.textContent = n > 99 ? "99+" : String(n || "");
  }
  el.chat?.setAttribute(
    "aria-label",
    n ? `Chat: ${n} ta o‘qilmagan xabar` : "Chat",
  );
}
function chatKuzat() {
  kuzat(() => chatSoni());
  clearInterval(chatVaqt);
  chatVaqt = setInterval(
    () => document.visibilityState === "visible" && chatSoni(),
    120_000,
  ); // 13.12 (D1 limiti): 45 s → 2 daqiqa
  document.addEventListener(
    "visibilitychange",
    () => document.visibilityState === "visible" && chatSoni(),
  );
}

/** Coin o'zgardi (J14): yangi son yuqoridagi tangada sanab chiqadi; topilganda kichik tanga uchib keladi. */
export function coinYangila(yangi, { qayerdan } = {}) {
  const eski = Number(S.tanga) || 0;
  S.tanga = Number(yangi) || 0;
  const nishon = el.coin?.querySelector("strong");
  if (!nishon) return;
  const kam = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (kam || S.tanga === eski) return (nishon.textContent = qisqaSon(S.tanga));
  if (S.tanga > eski && qayerdan) {
    const a = qayerdan.getBoundingClientRect(),
      b = nishon.getBoundingClientRect();
    const t = h("span.uchar-tanga", { "aria-hidden": "true" }, tangaBelgi(22));
    Object.assign(t.style, {
      left: a.left + a.width / 2 - 11 + "px",
      top: a.top + a.height / 2 - 11 + "px",
    });
    document.body.append(t);
    t.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        {
          transform: `translate(${b.left - a.left - a.width / 2}px, ${b.top - a.top - a.height / 2}px) scale(.6)`,
          opacity: 0.9,
        },
      ],
      { duration: 700, easing: "cubic-bezier(.5,0,.2,1)" },
    ).onfinish = () => t.remove();
  }
  const t0 = performance.now();
  const qadam = (t) => {
    const p = Math.min(1, (t - t0) / 600);
    nishon.textContent = qisqaSon(
      Math.round(eski + (S.tanga - eski) * (1 - (1 - p) ** 3)),
    );
    if (p < 1) requestAnimationFrame(qadam);
  };
  requestAnimationFrame(qadam);
  el.coin.animate?.(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.08)" },
      { transform: "scale(1)" },
    ],
    { duration: 400, delay: 500 },
  );
}

// 12.12 15:08 (Sultan 4-band): Doyse coin — eski mini app'dagi asl «D» tanga (img/coin3.svg) o'zgarmas reference
export function tangaBelgi(o = 20) {
  return h("img.tanga-belgi", {
    src: "/rasm/coin.svg",
    width: o,
    height: o,
    alt: "",
    "aria-hidden": "true",
    draggable: "false",
  });
}

export const harflar = (s) =>
  String(s || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase() || "?";

/** Brend belgisi (U4, 13.12): sariq yumaloq kvadrat ichida «D». */
export function logo(o = 36) {
  return h(
    "svg",
    {
      class: "logo__belgi",
      width: o,
      height: o,
      viewBox: "0 0 32 32",
      "aria-hidden": "true",
    },
    h("rect", {
      __svg: 1,
      x: 1,
      y: 1,
      width: 30,
      height: 30,
      rx: 9,
      fill: "#FFC800",
    }),
    h("path", {
      __svg: 1,
      d: "M10 8h6.2c5 0 8.3 3.2 8.3 8s-3.3 8-8.3 8H10zm4 3.6v8.8h2c2.7 0 4.4-1.7 4.4-4.4s-1.7-4.4-4.4-4.4z",
      fill: "#1A1A1A",
    }),
  );
}

export { ism };

/** P19 (12.12): yuqoridagi tanga — qisqa: 99,9 mln · 12,3 ming · 950 (bir qatorda sig'adi). */
export function qisqaSon(n) {
  n = Number(n) || 0;
  const k = (x, d) =>
    (Math.floor((x / d) * 10) / 10)
      .toFixed(1)
      .replace(/\.0$/, "")
      .replace(".", ",");
  if (n >= 1e9) return k(n, 1e9) + "B";
  if (n >= 1e6) return k(n, 1e6) + "M";
  if (n >= 1e4) return k(n, 1e3) + "K";
  return son(n);
}
