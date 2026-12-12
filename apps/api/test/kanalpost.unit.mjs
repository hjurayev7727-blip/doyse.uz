// Q35 (12.12): kanal oldindan ko'rish sahifasidan postlarni ajratish
import { postlarParse, kanalInfo } from '../src/kanalpost.mjs';
const html = `<div class="tgme_widget_message_wrap js-widget_message_wrap"><div class="tgme_widget_message" data-post="huquq_juraev/101"><div class="tgme_widget_message_text js-message_text" dir="auto">Salom &quot;do&#39;stlar&quot;<br/>2-qator</div><time datetime="2026-12-10T10:00:00+00:00"></time></div></div>
<div class="tgme_widget_message_wrap js-widget_message_wrap"><div class="tgme_widget_message" data-post="huquq_juraev/102"><a class="tgme_widget_message_photo_wrap" style="width:100px;background-image:url('https://cdn/x.jpg')"></a><div class="tgme_widget_message_text js-message_text">Yangi <b>dars</b></div><time datetime="2026-12-11T10:00:00+00:00"></time></div></div>`;
const L = postlarParse(html);
const ok =
  L.length === 2 &&
  L[0].id === 102 &&
  L[0].rasm === 'https://cdn/x.jpg' &&
  L[0].matn === 'Yangi dars' &&
  L[1].matn === 'Salom "do\'stlar"\n2-qator' &&
  L[1].url === 'https://t.me/huquq_juraev/101' &&
  L[1].ts > 0;
const inf = kanalInfo(
  '<div class="tgme_channel_info_header"><i class="tgme_page_photo_image"><img src="https://cdn/a.jpg"></i><div class="tgme_channel_info_header_title"><span dir="auto">Sulton Juraev | Huquq</span></div></div><div class="tgme_channel_info_counters">',
);
if (!ok || inf.foto !== 'https://cdn/a.jpg' || inf.nom !== 'Sulton Juraev | Huquq') {
  console.error(JSON.stringify(inf));
  console.error('kanalpost.unit: YIQILDI', JSON.stringify(L));
  process.exit(1);
}
console.log('kanalpost.unit: 1/1 OK');
