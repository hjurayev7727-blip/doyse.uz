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
    .replace(/[ \t]+/g, ' ')
    .trim();

/** HTML dan postlar: { id, url, matn, ts, rasm } — eng yangisi birinchi. */
export function postlarParse(html, kanal = KANAL) {
  const out = [];
  for (const blok of String(html || '')
    .split('<div class="tgme_widget_message_wrap')
    .slice(1)) {
    const id = /data-post="[^"/]+\/(\d+)"/.exec(blok)?.[1];
    if (!id) continue;
    const m = /<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/.exec(blok);
    const matn = m ? ent(m[1]) : '';
    const ts = Date.parse(/<time[^>]*datetime="([^"]+)"/.exec(blok)?.[1] || '') || 0;
    const rasm = /tgme_widget_message_photo_wrap[^>]*background-image:url\('([^']+)'\)/.exec(blok)?.[1] || '';
    if (!matn && !rasm) continue;
    out.push({ id: Number(id), url: `https://t.me/${kanal}/${id}`, matn: matn.slice(0, 280), ts, rasm });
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
  return { foto: /^https:\/\//.test(foto) ? foto : '', nom };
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
