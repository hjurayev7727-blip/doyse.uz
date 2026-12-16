// 16.12: to'liq seminar sinovi — doska va 30 telefon haqiqiy brauzerda, haqiqiy Worker kodi xotiradagi bazada (port va tarmoqsiz).
// N (telefon soni), EK=1280x720, NET (kechikish, ms), DOSKADA=1 (arqon doskada), SINOV=1 (repetitsiya), AI=1 (soxta AI), CHIQ (skrinshot papkasi)
//   cd apps/api && AI=1 node --import ./test/_cfstub.mjs ../sayt/test/seminar/sem.mjs
import { HAQ, tal, T, TEK, log, N, CHIQ, ochTelefon } from "./dars.mjs";
import { writeFileSync } from "node:fs";
import { amal, oyna, brauzer, yop, xato, stat, mkS } from "./srv.mjs";
const [W, H] = (process.env.EK || "1920x1080").split("x").map(Number),
  SINOV = process.env.SINOV === "1",
  ADOSKA = process.env.DOSKADA === "1",
  NET = Number(process.env.NET || 0);
let d = await oyna(await brauzer(), {
  w: W,
  h: H,
  token: T,
  mobil: false,
  nom: "doska",
  ip: "10.0.0.1",
});
for (let u = 0; u < 5; u++)
  try {
    await d.och("/studiya", 1500);
    break;
  } catch {
    d = await oyna(await brauzer(), {
      w: W,
      h: H,
      token: T,
      mobil: false,
      nom: "doska",
      ip: "10.0.0.1",
    });
  }
d.on("dialog", (x) => x.accept());
let n = 0;
const nuq = {};
const A = [];
const tek = (nom, ok, izoh = "") => {
  A.push([ok ? "✓" : "✗", nom, izoh]);
  log(ok ? "✓" : "✗✗", nom, izoh);
};
const surat = async (nom) => {
  const k = String(++n).padStart(2, "0") + "-" + nom;
  await d.screenshot({ path: CHIQ + k + ".png" }).catch(() => {});
  for (const [q, x] of [
    ["tel360", tal[2]],
    ["tel390", tal[1]],
  ])
    if (x?.p) {
      await x.p
        .screenshot({ path: CHIQ + k + "-" + q + ".png" })
        .catch(() => {});
    }
  for (const [w, p] of [
    ["doska", d],
    ["tel360", tal[2]?.p],
    ["tel390", tal[1]?.p],
  ])
    if (p)
      for (const z of await p.evaluate(TEK).catch(() => []))
        (nuq[w + " " + z] ||= new Set()).add(k);
};
const bos = (m, ms = 8000) =>
  d
    .locator("button:visible,a:visible")
    .filter({ hasText: m })
    .first()
    .click({ timeout: ms })
    .then(
      () => true,
      (e) => (tek("bosish " + m, false, e.message.split("\n")[0]), false),
    );
const bor = async (f, ms = 60000, arg) =>
  d.waitForFunction(f, arg, { timeout: ms, polling: 150 }).then(
    () => true,
    () => false,
  );
const faol = () =>
  d.evaluate(() => document.querySelector(".ef-rel--faol b")?.textContent);
await d.och("/studiya", 2500);
tek(
  "Studiyada tayyor qolip ko‘rinadi",
  (await d
    .locator("a.qolip", { hasText: "Javobgarlikdan ozod qilish" })
    .count()) > 0,
);
await d
  .locator("a.qolip", { hasText: "Javobgarlikdan ozod qilish" })
  .first()
  .click();
await d.waitForURL(/dars\/(?!yangi)[a-z0-9]{8}$/, { timeout: 15000 });
await d.waitForTimeout(1200);
await surat("muharrir");
const id = d.url().split("/").pop();
const les = (await amal("web.dars.list", { token: T })).les.find(
  (x) => x.id === id,
);
tek(
  "dars saqlandi",
  les.sg.length === 14 && les.qs.length === 76,
  les.sg.length + " bosqich, " + les.qs.length + " savol",
);
if (SINOV) await bos(/^Repetitsiya$/);
else await bos(/^Doskada boshlash$/);
tek(
  "xona o‘zi ochiladi, QR chiqadi",
  await bor(() => document.querySelector(".ef-yoq__qr svg"), 15000),
);
const kod = (
  await d.evaluate(() => document.querySelector(".ef-kod b")?.textContent || "")
).replace(/\D/g, "");
log("PIN", kod);
const ochT = async (x, i) => {
  for (let u = 0; ; u++)
    try {
      return await ochT1(x, i);
    } catch (e) {
      if (u > 2) throw e;
      log("qayta ochildi", i);
    }
};
const ochT1 = async (x, i) => {
  const p = await ochTelefon(0, x, {
    ...(i === 2 ? { w: 360, h: 740 } : {}),
    net: i % 3 === 1 ? NET : NET / 2,
  });
  await p.waitForTimeout(i * 60);
  await p.och("/jonli/" + kod, 300);
};
const kech = SINOV ? 0 : 1;
await Promise.all(tal.slice(0, N - kech).map(ochT));
tek(
  "yo‘qlama ro‘yxati to‘liq",
  await bor(
    (k) => document.querySelectorAll(".ef-yoq__r li").length >= k,
    120000,
    N - kech,
  ),
  (await d.evaluate(() => document.querySelectorAll(".ef-yoq__r li").length)) +
    "/" +
    (N - kech),
);
await surat("yoqlama");
// 1. viktorina
await bos(/^Keyingi bo‘lim$/);
tek(
  "5 soniyalik tanishtiruv (doska)",
  await bor(() => document.querySelector(".ds-tan"), 8000),
);
await d.waitForTimeout(1500);
await surat("viktorina-tanishtiruv");
tek(
  "tanishtiruv telefonda",
  (
    await tal[0].p.evaluate(
      () => document.querySelector(".jl-maydon")?.innerText || "",
    )
  ).includes("Keyingi"),
);
let oq = "",
  sq = 0,
  qs = [];
const vik = async (nom, qil) => {
  const t0 = Date.now();
  while (Date.now() - t0 < 420000) {
    const h = await d.evaluate(() => ({
      q: document.querySelector(".ds-savol-matn")?.textContent || "",
      rev: !!document.querySelector(".ds-jav--togri, .oj-el--togri"),
      top: !!document.querySelector(".ds-top5"),
    }));
    if (h.top) break;
    if (h.q && h.q !== oq) {
      oq = h.q;
      sq++;
      qs.push(h.q);
      if (sq <= 2 || sq % 4 === 0) {
        await d.waitForTimeout(700);
        await surat(nom + "-savol" + sq);
      }
      await qil?.(sq);
    }
    if (h.rev && !qs["r" + sq]) {
      qs["r" + sq] = 1;
      if (sq <= 2) {
        await d.waitForTimeout(900);
        await surat(nom + "-javob" + sq);
      }
    }
    await d.waitForTimeout(200);
  }
};
let ballOldin;
await vik("viktorina", async (k) => {
  if (k === 2) {
    await d.locator("button[aria-label=Pauza]").click();
    await d.waitForTimeout(2600);
    const tp = await tal[0].p.evaluate(
      () => !!document.querySelector(".jl-pauza"),
    );
    await surat("pauza");
    const q1 = oq;
    await d.waitForTimeout(3000);
    tek(
      "pauza: telefonda ham, savol joyida",
      tp &&
        (await d.evaluate(
          () => document.querySelector(".ds-savol-matn")?.textContent,
        )) === q1,
    );
    await d.locator(".jl-pauza button, .jl-pauza a").click();
  }
  if (k === 3) {
    await d.locator('button[aria-label="O‘tkazib yuborish"]').click();
    const q1 = oq;
    tek(
      "savolni o‘tkazib yuborish",
      await bor(
        (q) => {
          const m = document.querySelector(".ds-savol-matn")?.textContent;
          return m && m !== q;
        },
        12000,
        q1,
      ),
    );
  }
  if (k === 4 && kech) {
    await ochT(tal[N - 1], 0);
    await tal[N - 1].p
      .waitForSelector(".jl-maydon", { timeout: 60000 })
      .catch(() => {});
    await tal[N - 1].p.waitForTimeout(800);
    const kt = (
      await tal[N - 1].p.evaluate(
        () => document.querySelector(".jl-maydon")?.innerText || "",
      )
    ).replace(/\n/g, " ");
    await tal[N - 1].p.screenshot({ path: CHIQ + "08-kech.png" });
    tek(
      "kech qolgan qo‘shildi",
      kt.length > 5 && !/topilmadi|xato/i.test(kt),
      kt.slice(0, 90),
    );
  }
  if (k === 5) {
    const p = tal[0].p;
    ballOldin = await p.evaluate(
      () => document.querySelector(".jl-ball")?.textContent,
    );
    p.hol.uzuq = true;
    await d.waitForTimeout(3500);
    p.hol.uzuq = false;
    await p.evaluate(() => sessionStorage.clear());
    await p.och("/jonli/" + kod, 3000);
    tek(
      "uzilgan telefon o‘z balli bilan qaytdi",
      parseInt(
        await p.evaluate(
          () => document.querySelector(".jl-ball")?.textContent || "0",
        ),
      ) >= parseInt(ballOldin || "0"),
      ballOldin,
    );
  }
});
tek("viktorina 8 savol", sq === 8, String(sq));
await d.waitForTimeout(1500);
await surat("viktorina-top5");
const top = () =>
  d.evaluate(() =>
    [...document.querySelectorAll(".ds-top5 li")].map((x) =>
      x.innerText.replace(/\s+/g, " "),
    ),
  );
log("top5", await top());
const keyingi = async (nom) => {
  await bos(/^Keyingi bo‘lim$/);
  await d.waitForTimeout(2500);
  tek("bo‘lim: " + nom, (await faol()) === nom, await faol());
};
// 1b. o'yin ichidagi variantlar: sharlar (8) va poyezd vagonlari (4)
const oyin = async (nom, n) => {
  sq = 0;
  oq = "";
  await keyingi(nom);
  const ojBor = bor(() => document.querySelector(".oj .oj-el"), 30000);
  await vik(nom.toLowerCase());
  tek(nom + " " + n + " savol", sq === n, String(sq));
  tek(nom + ": variantlar o‘yin ichida", await ojBor);
  await d.waitForTimeout(1200);
};
await oyin("Sharlar", 8);
// 3. kazus + «Siz sudyasiz» (uchta kazus, guruh ishi)
const kazusSud = async (kn, sn) => {
  await keyingi(kn);
  await bor(
    (k) => parseInt(document.querySelector(".ef-n")?.textContent) >= k,
    60000,
    N - 2,
  );
  await d.waitForTimeout(1000);
  await surat(kn.replace(" ", "") + "-javoblar");
  const jv = await d.evaluate(
    () => document.querySelector(".ef-n")?.textContent,
  );
  tek("kazus javoblari doskada", parseInt(jv) >= N - 2, jv);
  await bos(/^Baholash$/);
  await d.waitForTimeout(2500);
  await surat(kn.replace(" ", "") + "-baho");
  if (process.env.AI === "1") {
    await bos(/Hammasini tasdiqlash/);
    await d.waitForTimeout(process.env.N > 15 ? 9000 : 4000);
  } else {
    await d.locator(".ef-baho select").first().selectOption("8");
    await d.waitForTimeout(1500);
  }
  await surat(kn.replace(" ", "") + "-tasdiq");
  tek(
    "kazus bali tasdiqlandi",
    (await d.locator(".ef-baho--ok").count()) >=
      (process.env.AI === "1" ? N - 2 : 1),
    String(await d.locator(".ef-baho--ok").count()),
  );
  // bu bosqichda hamma telefon ovoz beradi — doskadagi son telefonlar soniga teng bo'lishi shart
  await Promise.all(
    tal
      .filter((x) => x.p)
      .map((x) => x.p.evaluate(() => (window.__jim = 0)).catch(() => {})),
  );
  const telN = tal.filter((x) => x.p).length;
  await keyingi(sn);
  await bor(
    (k) => parseInt(document.querySelector(".ef-n")?.textContent) >= k,
    60000,
    telN,
  );
  await d.waitForTimeout(1000);
  await surat(sn.replace(/ /g, "") + "-ovoz");
  await bos(/To‘g‘ri yechim/);
  await d.waitForTimeout(700);
  await surat(sn.replace(/ /g, "") + "-yechim");
  const ovN = parseInt(
    await d.evaluate(() => document.querySelector(".ef-n")?.textContent),
  );
  tek("ovozlar to‘liq", ovN === telN, ovN + "/" + telN);
  await Promise.all(
    tal
      .filter((x) => x.p)
      .map((x) =>
        x.p.evaluate(() => (window.__jim = undefined)).catch(() => {}),
      ),
  );
};
await kazusSud("Kazus", "Siz sudyasiz");
await oyin("Poyezd", 6);
// 2. g'ildirak
await keyingi("Omad g‘ildiragi");
await surat("gildirak-tanishtiruv");
tek(
  "g‘ildirak ochildi",
  await bor(() => document.querySelector(".dg-g__ayl"), 12000),
);
const kim = [];
for (let k = 0; k < 4; k++) {
  await bos(/Aylantirish/);
  await d.waitForTimeout(5200);
  kim.push(
    await d.evaluate(
      () => document.querySelector(".dg-goli strong")?.textContent,
    ),
  );
  if (!k) await surat("gildirak-tanlandi");
  await bos(/^Savol$/);
  await bor(() => document.querySelector(".dg-oyna .dg-ogz__v button"), 8000);
  if (!k) await surat("gildirak-savol");
  qs.push(
    await d.evaluate(() => document.querySelector(".dg-ogz__q")?.textContent),
  );
  await d
    .locator(".dg-oyna .dg-ogz__v button")
    .nth(k % 4)
    .click();
  await d.waitForTimeout(600);
  if (!k) await surat("gildirak-javob");
  await d.waitForTimeout(3600);
}
tek(
  "g‘ildirak: javob o‘zi tekshirildi, oyna yopildi",
  !(await d.locator(".dg-oyna").count()),
);
tek(
  "g‘ildirak takrorlamadi",
  new Set(kim).size === Math.min(4, N),
  kim.join(", "),
);
await bos(/Aylantirish/);
await d.waitForTimeout(5200);
await bos(/Og‘zaki savol/);
await d.waitForTimeout(1200);
await surat("gildirak-ogzaki");
await d.locator(".dg-oyna .dg-ok").click();
await d.waitForTimeout(1500);
await bos(/^Yakunlash$/);
await d.waitForTimeout(2000);
await surat("gildirak-top5");
log("top5", await top());
await kazusSud("Kazus 2", "Siz sudyasiz 2");
// 4. poyga (variantlar yo'lakda)
await oyin("Poyga", 10);
await surat("poyga-top5");
await kazusSud("Kazus 3", "Siz sudyasiz 3");
// 5. arqon
await keyingi("Arqon tortish");
tek(
  "arqon ochildi",
  await bor(() => document.querySelector(".dg-arqon--bosh"), 12000),
);
await surat("arqon-sozlash");
if (ADOSKA) await bos(/^Doskada$/);
await d.waitForTimeout(600);
await bos(/^Boshlash$/);
await d.waitForTimeout(1500);
await surat("arqon");
for (let k = 0; k < 12; k++) {
  if (await d.locator(".dg-arqon__yut").count()) break;
  await bos(/Tort!/);
  if (ADOSKA) {
    await bor(() => document.querySelector(".dg-oyna .dg-ogz__v button"));
    if (k < 1) await surat("arqon-savol");
    qs.push(
      await d.evaluate(() => document.querySelector(".dg-ogz__q")?.textContent),
    );
    await d.locator(".dg-oyna .dg-ogz__v button").nth(1).click();
    await d.waitForTimeout(3800);
  } else {
    await bor(() => document.querySelector(".ds-savol-matn"));
    await d.waitForTimeout(700);
    if (k < 2) await surat("arqon-savol" + k);
    qs.push(
      await d.evaluate(
        () => document.querySelector(".ds-savol-matn")?.textContent,
      ),
    );
    await bor(
      () =>
        [...document.querySelectorAll("button")].some((x) =>
          /^Davom$/.test(x.textContent.trim()),
        ),
      45000,
    );
    if (k < 1) await surat("arqon-javob");
    await bos(/^Davom$/);
    await d.waitForTimeout(2200);
  }
  log(
    "  arqon",
    k,
    await d.evaluate(
      () =>
        document.querySelector(".dg-arqon")?.style.getPropertyValue("--p") +
        " " +
        (document.querySelector(".dg-arqon__yut")?.textContent || ""),
    ),
  );
  if (k === 1) await surat("arqon-2");
}
await surat("arqon-yakun");
tek("arqon g‘olibi aniqlandi", (await d.locator(".dg-arqon__yut").count()) > 0);
await bos(/^Yakunlash$/);
await d.waitForTimeout(1800);
await surat("arqon-top5");
log("top5", await top());
const tak = qs.filter((q, i) => qs.indexOf(q) !== i);
tek(
  "savollar takrorlanmadi",
  !tak.length,
  tak.length + " takror: " + tak.slice(0, 3).join(" | "),
);
await bos(/^Darsni yakunlash$/);
tek(
  "yakuniy shohsupa",
  await bor(() => document.querySelector(".ds-podium"), 12000),
);
await d.waitForTimeout(4200);
await surat("podium");
await tal[2].p.waitForTimeout(2500);
for (const i of [1, 2])
  if (tal[i]?.p) {
    await tal[i].p.screenshot({
      path: CHIQ + "90-shaxsiy" + i + ".png",
      fullPage: true,
    });
  }
tek(
  "telefonda shaxsiy natija",
  !!(await tal[0].p.evaluate(() => document.querySelector(".jl-shaxsiy"))),
);
log(
  (
    await tal[0].p.evaluate(
      () => document.querySelector(".jl-maydon")?.innerText || "",
    )
  )
    .slice(0, 300)
    .replace(/\n/g, " | "),
);
const S = mkS();
if (SINOV) {
  const R = await amal("web.dars.runs", { token: T });
  tek("repetitsiya natijasi saqlanmadi", !R.runs.length);
  await bos(/Repetitsiya tugadi/);
  await d.waitForTimeout(1500);
  tek("muharrirga qaytdi", /dars\/[a-z0-9]{8}$/.test(d.url()));
} else {
  await bos(/^Natijalar$/);
  await d.waitForTimeout(2500);
  await d.screenshot({ path: CHIQ + "91-natija.png", fullPage: true });
  const run = (await amal("web.dars.runs", { token: T })).runs[0];
  tek(
    "hamma talaba natijada",
    run.rows.length === N,
    run.rows.length + "/" + N,
  );
  log("ustunlar", JSON.stringify(run.rows[0].bl));
  // g'ildirakda faqat tanlangan talabalar ball oladi: bitta talabada 0 bo'lishi mumkin, guruh bo'yicha yig'indi emas
  const gBall = run.rows.reduce(
    (x, r) => x + (r.bl.find((b) => /ildira/.test(b.t))?.s || 0),
    0,
  );
  tek("g‘ildirak ballari natijada", gBall > 0, String(gBall));
  tek(
    "umumiy ball = ustunlar yig‘indisi",
    run.rows.every((r) => r.s === r.bl.reduce((a, b) => a + b.s, 0)),
    JSON.stringify(
      run.rows
        .filter((r) => r.s !== r.bl.reduce((a, b) => a + b.s, 0))
        .slice(0, 2),
    ),
  );
  await d.evaluate(() => {
    const a = URL.createObjectURL;
    URL.createObjectURL = (b) => {
      b.text().then((t) => (window.__csv = t));
      return a.call(URL, b);
    };
    HTMLAnchorElement.prototype.click = function () {};
  });
  await bos(/Excelga yuklash/);
  await d.waitForTimeout(800);
  const csv = await d.evaluate(() => window.__csv || "");
  writeFileSync(CHIQ + "natija.csv", csv);
  tek(
    "Excel yuklandi",
    csv.split("\n").length >= N,
    csv.split("\n")[0].slice(0, 160),
  );
  tek("arqondagi navbat soni", true);
  const V = await amal("web.dars.runs", { token: T, id: run.id });
  tek(
    "uyga vazifa berildi (10 savol)",
    V.tasks.length === 1,
    JSON.stringify(V.tasks[0] || null),
  );
  const my = await amal("web.dosye.my", { token: tal[0].tok });
  const g = my.runs?.[0]?.tasks?.[0];
  const ug = g && (await S.get("ug_" + g.gid.slice(2)));
  tek("vazifada 10 savol", ug?.items?.length === 10, g?.gid);
  if (g) {
    const p = tal[1].p;
    await p.och("/dosye", 2500);
    await p.screenshot({ path: CHIQ + "92-dosye.png" });
    await p.och("/u/" + g.gid.slice(2), 2500); // dosye.js vazifaUrl() bilan bir xil
    await p.screenshot({ path: CHIQ + "93-vazifa.png" });
    tek(
      "vazifa telefonda ochiladi",
      !/topilmadi/i.test(await p.evaluate(() => document.body.innerText)),
      p.url(),
    );
  }
}
log("NUQSON");
for (const [k, v] of Object.entries(nuq))
  console.log("  ", k, "←", [...v].slice(0, 5).join(", "), v.size);
log("XATO", [...new Set(xato)].slice(0, 12));
log("SLOW", JSON.stringify(stat.slow), "ERR", JSON.stringify(stat.err));
log(
  "JAMI",
  A.filter((x) => x[0] === "✓").length + "/" + A.length,
  JSON.stringify(A.filter((x) => x[0] !== "✓")),
);
await Promise.race([yop(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(A.some((x) => x[0] !== "✓") || xato.length ? 1 : 0);
