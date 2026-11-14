// A'lobek ikonkasidan favicon, PWA va apple-icon PNG'larini yasaydi (sharp — next bilan birga o'rnatilgan).
// Ishga tushirish: node scripts/brand-icons.mjs
import sharp from "sharp";

const D = decodeURIComponent(new URL("../public/brand/v6/", import.meta.url).pathname);
const svg = `${D}icon.svg`;
const BG = "#1D5CFF";
const png = (s) => sharp(svg, { density: 300 }).resize(s, s).png();

for (const s of [32, 192, 512]) await png(s).toFile(`${D}icon-${s}.png`);
// iOS burchaklarni o'zi yumaloqlaydi — fon to'liq kvadrat
await sharp({ create: { width: 180, height: 180, channels: 4, background: BG } })
  .composite([{ input: await png(180).toBuffer() }]).png().toFile(`${D}apple-icon-180.png`);
// maskable: belgi xavfsiz zonada (80%)
await sharp({ create: { width: 512, height: 512, channels: 4, background: BG } })
  .composite([{ input: await png(410).toBuffer(), gravity: "center" }]).png().toFile(`${D}icon-maskable-512.png`);
// Next fayl konvensiyasi: src/app/icon.png (favicon) va apple-icon.png
const APP = decodeURIComponent(new URL("../src/app/", import.meta.url).pathname);
await png(64).toFile(`${APP}icon.png`);
await sharp(`${D}apple-icon-180.png`).toFile(`${APP}apple-icon.png`);
console.log("brand/v6 ikonkalari tayyor");
