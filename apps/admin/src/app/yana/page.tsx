// v3 «Yana» (Mini App adminidagi kabi): seminar va pult, ommaviy xabar, shikoyatlar, doska, sozlama, texnik — va panelning qolgan bo'limlari
import Link from "next/link";
import { BOLIMLAR } from "@/lib/sections.ts";
import { Ic } from "../_c/Ic.tsx";

type T = [string, string, string, string, "" | "k" | "r" | "w"];
const ASOSIY: T[] = [
  ["/seminar", "Seminar va pult", "jonli seminarlar, kirish so'rovlari, pult", "play", "r"],
  ["/xabarlar", "Ommaviy xabar", "hammaga yoki guruhga bot xabari, tarix", "send", ""],
  ["/kontent?t=shikoyatlar", "Shikoyatlar", "savol va o'yin shikoyatlari", "flag", "r"],
  ["/seminar?t=doska", "Doska", "ulangan proyektorlar va doska pulti", "board", "k"],
  ["/amal/doyse/shop.view", "Do'kon va poyga", "sovg'alar, buyurtmalar, mavsum, chat, yopiq kazus (Mini App'dan ko'chdi)", "star", "k"],
  ["/amal/doyse/coin.log", "Tanga jurnali", "stavka, bozor, ustoz mukofoti, sovg'alar; bloklanganlar", "list", "r"],
  ["/amal/doyse/coin.ban", "Tanga bloki", "pk bo'yicha stavka/bozor/sovg'adan bloklash (off=1 — ochish)", "flag", "r"],
  ["/matnlar", "Sozlama", "tariflar, to'lov, bot matnlari, promo-kodlar", "gear", "k"],
  ["/statistika?t=server", "Texnik", "server holati, xatolar, zaxira", "wrench", "w"],
];
const QOLGAN: T[] = [
  ["/guruhlar", "Guruhlar va ustozlar", "a'zolar, jamoalar, arizalar, ulushlar", "group", ""],
  ["/statistika", "Statistika", "faollik, manbalar, liga va arxiv", "chart", "w"],
  ["/jurnal", "Jurnal", "kim, qachon, nima qildi", "list", "w"],
  ["/amal/doyse/leads.list", "Lidlar", "bot foydalanuvchilari ro'yxati (telefonlar bilan)", "user", "k"],
  ["/amal/doyse/bk.export", "Xom eksport", "baza qismlarini yuklab olish", "key", "k"],
];
const Tiles = ({ L }: { L: T[] }) => (
  <div className="tiles">{L.map(([h, t, s, ic, c]) => <Link key={h} href={h} className="card tile"><Ic n={ic} c={c} lg /><div><b>{t}</b><span>{s}</span></div></Link>)}</div>
);

export default function Yana() {
  return (
    <>
      <div><h1>Yana</h1><p className="sub">Mini App adminidagi «Yana» bo&apos;limi va panelning qolgan sahifalari.</p></div>
      <Tiles L={ASOSIY} />
      <h2>Boshqa sahifalar</h2>
      <Tiles L={QOLGAN} />
      <h2>Boshqa amallar (umumiy forma)</h2>
      <Tiles L={BOLIMLAR.map((b) => [`/b/${b.s}`, b.t, "ekranga chiqmagan kam ishlatiladigan amallar", "more", "w"] as T)} />
    </>
  );
}
