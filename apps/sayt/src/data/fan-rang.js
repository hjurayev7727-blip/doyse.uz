// 15.12 (Sultan): har fanga o'z yumshoq rangi va belgisi. Rang — tokens.css dagi --p1…--p6 (p1 qizil, p2 ko'k, p3 yashil, p4 sariq, p5 binafsha, p6 moviy).
const FAN = {
  jh: [1, 'bolga'],
  dhn: [5, 'ustunlar'],
  xoh: [2, 'globus'],
  kh: [4, 'kitob'],
  fh: [3, 'odamlar'],
  mol: [4, 'tanga'],
  mul: [6, 'bosh'],
  mh: [2, 'portfel'],
  dht: [4, 'soat'],
  hat: [6, 'monitor'],
  hkm: [5, 'qalam'],
  mah: [2, 'ustunlar'],
  koh: [3, 'grafik'],
  ekh: [3, 'barg'],
  ih: [1, 'yurak'],
  jph: [1, 'qidiruv'],
  fph: [3, 'maqola'],
  kos: [4, 'tarozi'],
  iph: [6, 'grafik'],
  maj: [5, 'vazifa'],
  msi: [2, 'tarozi'],
  kih: [6, 'qalqon'],
  asm: [5, 'qulf'],
  kjh: [1, 'monitor'],
  rde: [6, 'qidiruv'],
  yt: [4, 'qalam'],
  shh: [3, 'maqola'],
  xxh: [2, 'globus'],
  xkr: [5, 'globus'],
};
const belgi = ([n, ikon]) => ({ ikon, uslub: { '--p': `var(--p${n})`, '--pt': `var(--p${n}-t)` } });
export const fanBelgi = id => belgi(FAN[id] || [4, 'fanlar']);

/** Tayyor dars qoliplari (Studiya): rang, belgi, filtr turi va 2–3 ta qisqa chip. */
export const QOLIPLAR = [
  // 17.12: tayyor ma'ruzalar (Ma'ruza vositalari bilan) — hamma ustozga
  { id: 'kazus13', nom: 'Kazus yechish san’ati: IRAC', tur: 'maruza', chip: ['2 video', '18 so‘rov', 'AI baho'], ...belgi([2, 'maqola']) },
  { id: 'm13', nom: 'Javobgarlikdan ozod qilish · ma’ruza', tur: 'maruza', chip: ['4 video', '37 so‘rov', 'Duel turnir'], ...belgi([3, 'tarozi']) },
  { id: 'm11', nom: 'Jazo tizimi · ma’ruza', tur: 'maruza', chip: ['8 video', '22 so‘rov', 'Duel turnir'], ...belgi([2, 'tarozi']) },
  { id: 'm12', nom: 'Jazo tayinlash · ma’ruza', tur: 'maruza', chip: ['4 video', '24 so‘rov', 'Duel turnir'], ...belgi([5, 'tarozi']) },
  { id: 'ozod', nom: 'Javobgarlikdan ozod qilish', tur: 'seminar', chip: ['67 savol', '3 kazus', '80 daqiqa'], ...belgi([6, 'tarozi']) },
  { id: 'jazo', nom: 'Jazo tayinlash darsi', tur: 'seminar', chip: ['80 daq', '6 bo‘lim', 'Kazus'], ...belgi([1, 'tarozi']) },
  { id: 'tergov', nom: 'Tergov seminari', tur: 'seminar', chip: ['Dalillar', 'Ekspertiza', 'Verdikt'], ...belgi([2, 'qidiruv']) },
  { id: 'maruza-savol', nom: "Ma'ruza + savollar", tur: 'seminar', chip: ['Slaydlar', '5 savol', 'So‘z buluti'], ...belgi([5, 'dars']) },
  { id: 'oyinli', nom: "O'yinli dars", tur: 'oyin', chip: ['3 o‘yin', 'Jamoalar'], ...belgi([4, 'kubok']) },
  { id: 'kazus', nom: 'Kazus darsi', tur: 'seminar', chip: ['Ochiq javob', 'Bahs', 'AI baho'], ...belgi([6, 'maqola']) },
  { id: 'mini-sud', nom: 'Mini sud', tur: 'oyin', chip: ['Rollar', '2 daq nutq', 'Ovoz'], ...belgi([1, 'bolga']) },
  { id: 'nazorat', nom: 'Nazorat darsi', tur: 'nazorat', chip: ['10 savol', 'Baho jurnalga'], ...belgi([3, 'tasdiq']) },
  { id: 'telefonsiz', nom: 'Telefonsiz dars', tur: 'telefonsiz', chip: ['Doska', 'Ism g‘ildiragi', 'Taymer'], ...belgi([2, 'monitor']) },
];
