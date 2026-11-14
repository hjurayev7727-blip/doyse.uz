import { htmlToCyrillic, latinToCyrillicSafe } from "../src/lib/translit";
console.log(htmlToCyrillic('✅ To‘lovingiz tasdiqlandi — <b>Premium yoqildi</b>. Do‘stlar: /dost · <a href="https://t.me/aplushuquq_bot?start=x">bot</a> @Sulton_Jurayev'));
console.log(latinToCyrillicSafe("Aqlli mashq · 10 savol · Konstitutsiya · Bugun: 14/20 savol · 3 500+"));
