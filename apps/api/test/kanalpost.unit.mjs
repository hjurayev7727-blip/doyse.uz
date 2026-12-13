// Q35 (12.12) + M1-M5 (13.12): kanal oldindan ko'rish sahifasidan postlarni ajratish
import { postlarParse, kanalInfo, mazmunli, proksi } from '../src/kanalpost.mjs';
const post = (id, ichi) =>
  `<div class="tgme_widget_message_wrap js-widget_message_wrap"><div class="tgme_widget_message" data-post="huquq_juraev/${id}">${ichi}<time datetime="2026-12-1${id % 10}T10:00:00+00:00"></time></div></div>\n`;
const matn = t => `<div class="tgme_widget_message_text js-message_text" dir="auto">${t}</div>`;
const html =
  post(101, matn('Salom &quot;do&#39;stlar&quot;<br/>bugun yangi dars bor')) +
  post(
    102,
    `<a class="tgme_widget_message_photo_wrap" style="width:100px;background-image:url('https://cdn4.telesco.pe/file/x.jpg')"></a>` +
      matn('Bosma nusxa tayyor&#33; Bu safar ulgurib qoling'),
  ) +
  post(
    103,
    `<a class="tgme_widget_message_photo_wrap" style="background-image:url('https://cdn4.telesco.pe/file/y.jpg')"></a>` +
      matn('100-68=<br/>100-68=<br/>100-42=<br/>...'),
  ) +
  post(104, matn('<a href="https://mini.doyse.uz/duel/DUVBRC3C">https://mini.doyse.uz/duel/DUVBRC3C</a>')) +
  post(
    105,
    matn(
      'Duelga chaqiraman, kim tayyor? <a href="https://mini.doyse.uz/duel/AB12CD34">https://mini.doyse.uz/duel/AB12CD34</a>',
    ),
  );
const L = postlarParse(html);
const byId = Object.fromEntries(L.map(p => [p.id, p]));
const xato = [];
const t = (shart, nom) => shart || xato.push(nom);
t(L.length === 3, 'faqat 3 ta mazmunli post (103 va 104 chiqmaydi)');
t(L[0].id === 105, 'eng yangisi birinchi');
t(byId[102]?.matn === 'Bosma nusxa tayyor! Bu safar ulgurib qoling', '&#33; -> !');
t(byId[102]?.rasm === '/api/kr?u=' + encodeURIComponent('https://cdn4.telesco.pe/file/x.jpg'), 'rasm proksi orqali');
t(byId[101]?.matn === 'Salom "do\'stlar"\nbugun yangi dars bor', 'oddiy matn');
t(byId[101]?.url === 'https://t.me/huquq_juraev/101' && byId[101]?.ts > 0, 'url va vaqt');
t(byId[105]?.duel === 'AB12CD34' && !/https?:/.test(byId[105]?.matn), 'duel havolasi tugmaga, matndan olib tashlanadi');
t(
  !mazmunli('https://mini.doyse.uz/duel/X') &&
    !mazmunli('100-68=\n100-42=') &&
    mazmunli('Bugun soat 20:00 da jonli dars'),
  'mazmunli()',
);
t(
  proksi('https://evil.com/a.jpg') === '' && proksi('https://cdn1.telesco.pe/a.jpg').startsWith('/api/kr?u='),
  'proksi faqat telesco.pe',
);
const inf = kanalInfo(
  '<div class="tgme_channel_info_header"><i class="tgme_page_photo_image"><img src="https://cdn4.telesco.pe/file/a.jpg"></i><div class="tgme_channel_info_header_title"><span dir="auto">Sulton Juraev | Huquq</span></div></div><div class="tgme_channel_info_counters">',
);
t(
  inf.foto === '/api/kr?u=' + encodeURIComponent('https://cdn4.telesco.pe/file/a.jpg') &&
    inf.nom === 'Sulton Juraev | Huquq',
  'kanal rasmi proksi',
);
if (xato.length) {
  console.error('kanalpost.unit: YIQILDI —', xato.join('; '), JSON.stringify(L), JSON.stringify(inf));
  process.exit(1);
}
console.log('kanalpost.unit: 10/10 OK');
