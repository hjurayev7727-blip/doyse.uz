/* ---------- 13.11 8-poll: Ekspert kurs muqovasi — o'zim chizgan SVG illyustratsiya + natija gapi («… o'rganasiz»).
   Har kurs: [natija, rasm]. Rasm 320×180 maydonning o'ng yarmida; oq chiziq, .f — yarim shaffof to'ldirish, .y — sariq urg'u. ---------- */
const AK2EN = (x, y) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" text-anchor="middle" font-size="16" font-weight="800" fill="#111" stroke="none" font-family="sans-serif">EN</text>';
const AK2V = {
  'ai-yurist': [
    'AI bilan xavfsiz va tez ishlashni o‘rganasiz',
    '<rect class="f" x="196" y="52" width="72" height="72" rx="12"/><path d="M208 52V40M232 52V40M256 52V40M208 136v-12M232 136v-12M256 136v-12M196 70h-12M196 106h-12M268 70h12M268 106h12"/><path d="M232 72v36M214 80h36M214 80l-8 16h16zM250 80l-8 16h16zM222 108h20"/><circle class="y" cx="232" cy="70" r="5"/>',
  ],
  'it-yurist': [
    'IT loyihalarni huquqiy kuzatib borasiz',
    '<rect class="f" x="190" y="50" width="96" height="62" rx="6"/><path d="M176 126h124l-10-14H186z"/><path d="M214 72l-10 9 10 9M262 72l10 9-10 9M244 68l-12 28"/><circle class="y" cx="292" cy="44" r="8"/>',
  ],
  'shaxsga-doir-malumotlar': [
    'Ma’lumotni qonuniy ishlaysiz',
    '<path class="f" d="M238 34l44 16v32c0 28-20 46-44 54-24-8-44-26-44-54V50z"/><circle cx="238" cy="74" r="12"/><path d="M216 112c4-14 14-20 22-20s18 6 22 20"/><rect class="y" x="270" y="28" width="22" height="18" rx="4"/>',
  ],
  lokalizatsiya: [
    'Bazani lokalizatsiyaga moslaysiz',
    '<rect class="f" x="188" y="54" width="68" height="24" rx="5"/><rect class="f" x="188" y="86" width="68" height="24" rx="5"/><rect class="f" x="188" y="118" width="68" height="24" rx="5"/><circle cx="202" cy="66" r="3"/><circle cx="202" cy="98" r="3"/><circle cx="202" cy="130" r="3"/><path class="y" d="M282 40c-12 0-20 9-20 20 0 15 20 34 20 34s20-19 20-34c0-11-8-20-20-20z"/><circle cx="282" cy="60" r="6" fill="#fff" stroke="none"/>',
  ],
  'ai-tartibga-solish': [
    'AI tizimlarini huquqiy baholaysiz',
    '<rect class="f" x="186" y="58" width="64" height="54" rx="12"/><circle cx="204" cy="82" r="6"/><circle cx="232" cy="82" r="6"/><path d="M206 100h24M218 58V46"/><circle class="y" cx="218" cy="40" r="6"/><path d="M262 120l22-22M280 78l-16 16 22 22 16-16z"/><path d="M256 140h46"/>',
  ],
  blokcheyn: [
    'Kripto-bitimni huquqiy tahlil qilasiz',
    '<rect class="f" x="180" y="80" width="36" height="36" rx="6"/><rect class="f" x="228" y="56" width="36" height="36" rx="6"/><rect class="f" x="276" y="80" width="36" height="36" rx="6"/><path d="M216 92l12-8M264 76l12 12M198 116v18M294 116v18M246 92v42"/><rect class="y" x="238" y="66" width="16" height="16" rx="3"/>',
  ],
  'e-tijorat': [
    'Onlayn savdoni qonunga moslaysiz',
    '<rect class="f" x="262" y="40" width="40" height="72" rx="8"/><path d="M276 100h12M178 60h14l12 48h44l8-34H200"/><circle cx="212" cy="124" r="7"/><circle cx="242" cy="124" r="7"/><circle class="y" cx="282" cy="62" r="8"/>',
  ],
  'internet-reklama': [
    'Reklamani jarimasiz chiqarasiz',
    '<path class="f" d="M188 84l60-26v68l-60-26z"/><path d="M188 84v16M200 104l8 30h12l-6-26M262 78c8 6 8 22 0 28M274 70c14 10 14 34 0 44"/><circle class="y" cx="292" cy="46" r="12"/><path d="M285 39l14 14" stroke="#111"/>',
  ],
  'intellektual-mulk': [
    'Brend, kod va kontentni himoya qilasiz',
    '<path class="f" d="M226 40c-22 0-38 16-38 36 0 14 8 24 16 30v14h44v-14c8-6 16-16 16-30 0-20-16-36-38-36z"/><path d="M210 132h32M214 144h24M216 80l10 12 10-12"/><circle class="y" cx="284" cy="104" r="20"/><path d="M290 98a9 9 0 1 0 0 12" stroke="#111"/>',
  ],
  shartnoma: [
    'Puxta shartnoma tuzishni o‘rganasiz',
    '<path class="f" d="M196 34h56l22 22v92h-78z"/><path d="M252 34v22h22M210 72h44M210 88h44M210 104h30M212 128c8-8 14 6 22-2s10 2 18-2"/><path class="y" d="M292 70l10 10-44 44-14 4 4-14z"/>',
  ],
  'korporativ-ma': [
    'M&A bitimini boshidan oxirigacha yuritasiz',
    '<rect class="f" x="182" y="66" width="40" height="72" rx="4"/><rect class="f" x="270" y="54" width="40" height="84" rx="4"/><path d="M194 82h16M194 98h16M194 114h16M282 70h16M282 86h16M282 102h16M282 118h16M226 92h40M256 82l10 10-10 10"/><circle class="y" cx="246" cy="126" r="10"/>',
  ],
  'xalqaro-tuzilma': [
    'Biznesga xalqaro tuzilma tanlaysiz',
    '<circle class="f" cx="236" cy="90" r="48"/><path d="M188 90h96M236 42c-16 16-16 80 0 96M236 42c16 16 16 80 0 96M282 52l-14 12M194 132l14-12"/><circle class="y" cx="290" cy="46" r="8"/><circle class="y" cx="186" cy="138" r="8"/>',
  ],
  'tif-bojxona': [
    'Eksport-importni rasmiylashtirasiz',
    '<path class="f" d="M180 70h70v52h-70z"/><path d="M250 86h30l16 18v18h-46zM180 70l18-20h70l-18 20"/><circle cx="200" cy="128" r="9"/><circle cx="276" cy="128" r="9"/><rect class="y" x="204" y="80" width="22" height="22" rx="3"/>',
  ],
  soliq: [
    'Biznesning soliq xavfini kamaytirasiz',
    '<ellipse class="f" cx="212" cy="122" rx="30" ry="10"/><path d="M182 122v-14c0 6 13 10 30 10s30-4 30-10v14M182 108V94c0 6 13 10 30 10s30-4 30-10v14"/><ellipse cx="212" cy="94" rx="30" ry="10"/><circle class="y" cx="276" cy="60" r="26"/><path d="M265 73l22-26" stroke="#111"/><circle cx="266" cy="52" r="3" fill="#111" stroke="none"/><circle cx="286" cy="68" r="3" fill="#111" stroke="none"/>',
  ],
  'korrupsiya-komplayens': [
    'Korrupsiyaga qarshi tizim quraysiz',
    '<rect class="f" x="182" y="64" width="64" height="44" rx="6"/><path d="M182 68l32 22 32-22M176 124l76-72"/><path class="f" d="M276 50l26 10v20c0 18-12 28-26 34-14-6-26-16-26-34V60z"/><path d="M266 82l8 8 14-16" stroke="#F5B400" stroke-width="4"/>',
  ],
  'sanksiya-komplayens': [
    'Kontragentni sanksiyaga tekshirasiz',
    '<rect class="f" x="186" y="40" width="64" height="96" rx="6"/><path d="M198 60h40M198 76h40M198 92h28M198 108h34M260 112h48"/><path class="y" d="M272 66h24v18l10 14h-44l10-14z"/>',
  ],
  'mehnat-komplayens': [
    'Mehnat hujjatlarini tartiblaysiz',
    '<path class="f" d="M190 108c0-26 18-44 42-44s42 18 42 44z"/><path d="M182 108h100M232 64V52M216 70l-6-14M248 70l6-14M196 128h72"/><rect class="y" x="222" y="80" width="20" height="16" rx="3"/>',
  ],
  'ichki-hujjatlar': [
    'Ichki hujjatlarni o‘zingiz yozasiz',
    '<path class="f" d="M184 58h34l8 10h56v74h-98z"/><path d="M196 48h34l8 10M202 92h52M202 108h52M202 124h34"/><circle class="y" cx="286" cy="58" r="9"/>',
  ],
  bankrotlik: [
    'Bankrotlik ishini yuritasiz',
    '<path d="M182 140h120M188 140V40M196 56l26 22 22-12 22 34 22 14"/><rect class="f" x="200" y="104" width="16" height="36"/><rect class="f" x="226" y="96" width="16" height="44"/><circle class="y" cx="288" cy="114" r="7"/>',
  ],
  'sud-yuristi': [
    'Nizoni sudda yuritishni o‘rganasiz',
    '<path d="M200 112l40-40M232 48l-24 24 34 34 24-24zM184 142h126"/><rect class="f" x="226" y="124" width="70" height="16" rx="4"/><circle class="y" cx="198" cy="56" r="10"/>',
  ],
  arbitraj: [
    'Xalqaro arbitrajda ish yuritasiz',
    '<path d="M236 62v74M200 140h72M196 66h80"/><path class="f" d="M196 66l-16 32h32zM276 66l-16 32h32z"/><circle class="y" cx="236" cy="50" r="12"/><path d="M224 50h24M236 38c-6 6-6 18 0 24" stroke="#111" stroke-width="2"/>',
  ],
  'legal-english-shartnoma': [
    'Ingliz tilida shartnoma yozasiz',
    '<path class="f" d="M196 44h52l20 20v80h-72z"/><path d="M248 44v20h20M210 78h40M210 94h40M210 110h26"/><rect class="y" x="252" y="28" width="50" height="34" rx="8"/>' +
      AK2EN(277, 51),
  ],
  'legal-english-korporativ': [
    'Korporativ ishni inglizcha yuritasiz',
    '<rect class="f" x="190" y="56" width="62" height="86" rx="4"/><path d="M202 72h14M226 72h14M202 90h14M226 90h14M202 108h14M226 108h14M214 142v-18h14v18"/><rect class="y" x="252" y="34" width="50" height="34" rx="8"/>' +
      AK2EN(277, 57),
  ],
  muzokara: [
    'Muzokarada pozitsiyangizni himoya qilasiz',
    '<path class="f" d="M184 50h70v44h-46l-16 14V94h-8z"/><path class="f" d="M300 84h-70v44h46l16 14v-14h8z"/><path d="M198 66h42M198 78h26M244 100h42M260 112h26"/><circle class="y" cx="270" cy="56" r="8"/>',
  ],
  'legal-design': [
    'Hujjatni tushunarli va chiroyli qilasiz',
    '<rect class="f" x="184" y="42" width="92" height="100" rx="8"/><rect x="196" y="54" width="34" height="28" rx="4"/><path d="M240 58h24M240 70h18M196 96h68M196 110h54M196 124h40"/><path class="y" d="M296 60l8 8-36 36-12 4 4-12z"/>',
  ],
  excel: [
    'Ma’lumotni Excel’da tahlil qilasiz',
    '<rect class="f" x="184" y="44" width="96" height="96" rx="8"/><path d="M184 68h96M184 92h96M184 116h96M216 44v96M248 44v96"/><path d="M262 132l14-22 14 8 14-30" stroke="#F5B400" stroke-width="4"/>',
  ],
  karyera: [
    'Yurist karyerangizni rejalashtirasiz',
    '<path d="M184 140h36v-28h36V84h36V56"/><rect class="f" x="268" y="28" width="36" height="26" rx="4"/><path d="M278 28v-6h16v6"/><circle class="y" cx="202" cy="124" r="8"/>',
  ],
  'yuridik-biznes': [
    'O‘z yuridik firmangizni qurasiz',
    '<rect class="f" x="186" y="70" width="58" height="72" rx="4"/><path d="M200 86h10M222 86h10M200 104h10M222 104h10M208 142v-18h14v18M256 130l44-60M284 70h16v16"/><circle class="y" cx="272" cy="110" r="8"/>',
  ],
  'kelajak-yuristi': [
    'Yuristlik kasbini bepul tanib olasiz',
    '<path class="f" d="M236 50l64 26-64 26-64-26z"/><path d="M204 90v24c16 12 48 12 64 0V90M300 76v34"/><circle class="y" cx="300" cy="114" r="7"/>',
  ],
};
function ak2Ill(kod) {
  const v = AK2V[kod] || [
    '',
    '<path d="M236 40v96M200 140h72M196 60h80"/><path class="f" d="M196 60l-16 34h32zM276 60l-16 34h32z"/><circle class="y" cx="236" cy="50" r="8"/>',
  ];
  return [
    v[0],
    '<svg class="ak2-ill" viewBox="160 20 160 140" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
      v[1] +
      '</svg>',
  ];
}
