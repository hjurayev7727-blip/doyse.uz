// Q35 (12.12): Bosh sahifada @huquq_juraev kanalining oxirgi 3 ta posti. Manba — kanalning ochiq oldindan ko'rish sahifasi
// (t.me/s/<kanal>); bot API kanal postlarini Doyse webhookiga yubormaydi. Natija edge keshida 30 daqiqa (index.mjs).
export const KANAL = 'huquq_juraev';

const ent = s =>
  s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    // 13.12 (M2): &#33; kabi raqamli belgilar ham harfga aylanadi
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/[ \t]+/g, ' ')
    .trim();

/** 13.12 (M1, M5): Telegram CDN (telesco.pe) foydalanuvchida ochilmaydi — rasm o'z serverimiz orqali (/api/kr). */
export const RASM_HOST = /^cdn\d*\.(telesco\.pe|telegram-cdn\.org)$/;
export const proksi = url => {
  try {
    return RASM_HOST.test(new URL(url).host) ? '/api/kr?u=' + encodeURIComponent(url) : '';
  } catch {
    return '';
  }
};
const HAVOLA = /(https?:\/\/|\b(?:mini\.)?doyse\.uz\/|\bt\.me\/)\S+/gi;
const DUEL = /(?:https?:\/\/)?(?:mini\.)?doyse\.uz\/duel\/([A-Za-z0-9]{4,16})/i;
/** 13.12 (M3): mazmunli post — havolalarsiz kamida 4 ta so'z ("100-68=" qatorlari, yolg'iz havolalar chiqmaydi). */
export const mazmunli = matn =>
  (
    String(matn)
      .replace(HAVOLA, ' ')
      .match(/\p{L}{2,}/gu) || []
  ).length >= 4;

/** HTML dan postlar: { id, url, matn, ts, rasm, duel? } — eng yangisi birinchi. */
export function postlarParse(html, kanal = KANAL) {
  const out = [];
  for (const blok of String(html || '')
    .split('<div class="tgme_widget_message_wrap')
    .slice(1)) {
    const id = /data-post="[^"/]+\/(\d+)"/.exec(blok)?.[1];
    if (!id) continue;
    const m = /<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/.exec(blok);
    const xom = m ? ent(m[1]) : '';
    const duel = DUEL.exec((m ? m[1] : '') + ' ' + xom)?.[1] || '';
    const ts = Date.parse(/<time[^>]*datetime="([^"]+)"/.exec(blok)?.[1] || '') || 0;
    const rasm = proksi(/tgme_widget_message_photo_wrap[^>]*background-image:url\('([^']+)'\)/.exec(blok)?.[1] || '');
    if (!mazmunli(xom)) continue;
    const matn = xom
      .replace(HAVOLA, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    out.push({
      id: Number(id),
      url: `https://t.me/${kanal}/${id}`,
      matn: matn.slice(0, 280),
      ts,
      rasm,
      ...(duel ? { duel } : {}),
    });
  }
  return out.sort((a, b) => b.id - a.id);
}

/** Q34 (12.12): ustoz yuzi — kanal rasmi va nomi (oldindan ko'rish sahifasining sarlavhasidan). */
export function kanalInfo(html) {
  const bosh =
    /tgme_channel_info_header([\s\S]*?)tgme_channel_info_counters|tgme_channel_info_header([\s\S]*?)<\/div>\s*<\/div>/.exec(
      String(html || ''),
    );
  const q = bosh ? bosh[1] || bosh[2] || '' : '';
  const foto = /<img src="([^"]+)"/.exec(q)?.[1] || '';
  const nom = ent(/tgme_channel_info_header_title[^>]*>([\s\S]*?)<\/div>/.exec(q)?.[1] || '');
  return { foto: proksi(foto), nom };
}

export async function kanalPostlar() {
  try {
    const r = await fetch(`https://t.me/s/${KANAL}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DoyseBot/1.0)' },
      cf: { cacheTtl: 900 },
    });
    if (!r.ok) return { ok: 1, list: [], kanal: KANAL };
    const html = await r.text();
    return { ok: 1, list: postlarParse(html).slice(0, 3), kanal: KANAL, ...kanalInfo(html) };
  } catch {
    return { ok: 1, list: [], kanal: KANAL };
  }
}

/** 13.12 (M1, M5): GET /api/kr?u=<telesco.pe rasm> — kanal rasmlarini o'z domenimizdan beradi (1 kun kesh). */
export async function kanalRasm(u) {
  const src = u.searchParams.get('u') || '';
  let host = '';
  try {
    const x = new URL(src);
    host = x.protocol === 'https:' ? x.host : '';
  } catch {}
  if (!RASM_HOST.test(host)) return new Response('nf', { status: 404 });
  try {
    const r = await fetch(src, { cf: { cacheTtl: 86400, cacheEverything: true } });
    const tur = r.headers.get('Content-Type') || '';
    if (!r.ok || !/^image\//.test(tur)) return new Response('nf', { status: 404 });
    return new Response(r.body, {
      headers: { 'Content-Type': tur, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch {
    return new Response('nf', { status: 404 });
  }
}
