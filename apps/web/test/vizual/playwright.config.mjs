// 0-bosqich (18.11, optimizatsiya): vizual darvoza — har sahifa × rol skrinshoti bazaviy surat bilan solishtiriladi.
// Worker (W) va urug'langan baza gate.sh dan keladi; sayt fayllari devserver.mjs orqali (VP portida) beriladi.
// Bazaviy suratni yangilash: VIZ_YANGILA=1 sh apps/api/test/gate.sh  (faqat ko'rinish ataylab o'zgarganda)
import { defineConfig } from '@playwright/test';

const VP = Number(process.env.VP || 8838),
  W = process.env.W || 'http://127.0.0.1:8847';

export default defineConfig({
  testDir: '.',
  timeout: 60_000,
  retries: 1, // lahzalik tarmoq kechikishi — bir marta qayta uriniladi; ikkinchi marta ham farq bo'lsa — haqiqiy farq
  globalTimeout: 25 * 60_000, // darvoza hech qachon cheksiz osilib qolmasin (18.11: barqarorlashmagan surat 10+ daqiqa kutdirgan)
  fullyParallel: false, // rol fayllari parallel, fayl ichida ketma-ket
  workers: Number(process.env.VIZ_WORKERS || 4), // 6 ta Chrome ~110 testdan keyin xotirani tugatib, macOS ularni o'ldirardi (18.11)
  reporter: [['list']], // html hisobot (296 katta surat) tugashda Playwright'ni osib qo'yardi; farqlar natija/farq da
  outputDir: 'natija/farq',
  globalSetup: './kirish.mjs',
  snapshotPathTemplate: '{testDir}/suratlar/{arg}{ext}', // platforma qo'shimchasisiz — bitta Mac uchun bitta to'plam
  updateSnapshots: process.env.VIZ_YANGILA ? 'all' : 'none',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled', caret: 'hide', scale: 'css' } },
  use: {
    baseURL: `http://127.0.0.1:${VP}`,
    channel: 'chrome',
    serviceWorkers: 'block',
    locale: 'uz-UZ',
    timezoneId: 'Asia/Tashkent',
  },
  webServer: {
    command: 'node server.mjs', // yo'lda bo'sh joy bor — shell buyrug'iga yo'l yozilmaydi
    cwd: decodeURIComponent(new URL('.', import.meta.url).pathname),
    url: `http://127.0.0.1:${VP}/`,
    env: { PORT: String(VP), UP: new URL(W).port, ...(process.env.VIZ_SITE ? { SITE: process.env.VIZ_SITE } : {}) }, // VIZ_SITE: boshqa build (masalan eski kod bazasi uchun)
    reuseExistingServer: false,
  },
});
