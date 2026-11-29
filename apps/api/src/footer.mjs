// 21.10 (egasi tasdiqlagan «B2»): ommaviy xabar va guruh e'lonlari oxiridagi havolalar qatori — A+ bilan bir xil.
// Animatsiyali logolar — o'z custom emoji to'plamimiz: t.me/addemoji/huquq_juraev_by_aplushuquq_bot
const LOGO = {
  telegram: ['5388916885293146429', '✈️'],
  instagram: ['5386384486676077961', '📸'],
  aplus: ['5388638476923085424', '🅰️'],
  doyse: ['5388872148913805369', '🎓'],
  ilmiy: ['5388915132946490989', '🔬'],
};
const link = (k, text, url) =>
  `<tg-emoji emoji-id="${LOGO[k][0]}">${LOGO[k][1]}</tg-emoji><a href="${url}"><b>${text}</b></a>`;
export const FOOTER =
  `${link('telegram', 'Sulton Juraev', 'https://t.me/huquq_jurayev')}   ${link('instagram', 'Sulton Juraev', 'https://instagram.com/huquq_juraev')}\n` +
  `${link('aplus', 'A+', 'https://t.me/aplushuquq_bot?startapp=kanal')}   ${link('doyse', 'Doyse', 'https://t.me/doyse_uz_bot?startapp=src_kanal')}   ` +
  link('ilmiy', 'Ilmiy agent', 'https://t.me/ilmiyagentbot?startapp=kanal');

// HTML matn oxiriga qator qo'shadi (4096 belgidan oshsa — qatorsiz)
export const withFooter = (html, limit = 4096) => {
  const out = `${String(html).trimEnd()}\n\n${FOOTER}`;
  return out.replace(/<[^>]+>/g, '').length <= limit ? out : html;
};
