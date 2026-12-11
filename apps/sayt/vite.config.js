// doyse.uz yangi frontend (K3): vanilla JS modullari + Vite. Fayl nomlarida tarkib hashi — eski fayl keshda qolmaydi.
// Lokal ko'rish (K12–K14): `npm run dev` → http://localhost:5173 (sayt) va http://localhost:5173/korish.html (telefon + kompyuter yonma-yon).
// /api so'rovlari DOYSE_API ga uzatiladi; sukut bo'yicha lokal sinov serveri (wrangler dev, sinov bazasi — K13).
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const API = process.env.DOYSE_API || 'http://127.0.0.1:8787';

export default defineConfig({
  appType: 'spa',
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
