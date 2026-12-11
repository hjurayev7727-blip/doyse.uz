// doyse.uz yangi frontend (K3): vanilla JS modullari + Vite. Fayl nomlarida tarkib hashi — eski fayl keshda qolmaydi.
// Lokal ko'rish (K12–K14): `npm run dev` → http://localhost:5173 (sayt) va http://localhost:5173/korish.html (telefon + kompyuter yonma-yon).
// /api so'rovlari DOYSE_API ga uzatiladi; sukut bo'yicha lokal sinov serveri (wrangler dev, sinov bazasi — K13).
import { defineConfig } from 'vite';
import { resolve, join, extname } from 'node:path';
import { existsSync, statSync, createReadStream } from 'node:fs';

const API = process.env.DOYSE_API || 'http://127.0.0.1:8787';

// N2 (11.12): lokal ko'rishda eski dvigatellar (/ilova.html, o'yin fayllari, /fan/*.json) — `npm run eski:dev` yig'adigan .eski papkasidan.
// Faqat .eski da bor va yangi saytda yo'q fayllar beriladi; yangi sahifa yo'llari (/fanlar, /oyinlar...) tegilmaydi.
const ESKI = resolve(import.meta.dirname, '.eski');
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json' };
const eskiFayllar = () => ({
  name: 'eski-dvigatel',
  configureServer(s) {
    s.middlewares.use((req, res, next) => {
      const yol = decodeURIComponent((req.url || '/').split('?')[0]);
      if (yol === '/' || yol.includes('..') || /^\/(@|src\/|node_modules|assets\/)/.test(yol)) return next();
      let f = join(ESKI, yol);
      if (!extname(yol) && existsSync(f + '.html') && /^\/(maxfiylik|shartlar|diploma|panel|doska|shtab|talaba|r)$/.test(yol)) f += '.html'; // Cloudflare toza URL
      if (!existsSync(f) || !statSync(f).isFile() || existsSync(join(import.meta.dirname, 'public', yol))) return next();
      res.setHeader('Content-Type', TUR[extname(f)] || 'application/octet-stream');
      createReadStream(f).pipe(res);
    });
  },
});

export default defineConfig({
  appType: 'spa',
  plugins: [eskiFayllar()],
  server: {
    port: 5173,
    proxy: { '/api': { target: API, changeOrigin: true, ws: true } },
  },
  preview: { port: 4173, proxy: { '/api': { target: API, changeOrigin: true, ws: true } } },
  build: {
    outDir: 'dist',
    emptyOutDir: true, // K8: har buildda papka noldan — eski fayl qolmaydi
    target: 'es2020',
    cssCodeSplit: true,
    assetsInlineLimit: 2048,
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html') },
    },
  },
});
