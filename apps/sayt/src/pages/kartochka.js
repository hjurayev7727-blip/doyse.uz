// 18.12 (Sultan): Kartochkalar olib tashlandi — ko'p fanlarda kartochka yo'q edi va sahifa «ochilmadi» deb chiqardi.
// Eski havolalar (/kartochka, /oyinlar/kartochka) O'yinlar ro'yxatiga yo'naltiriladi.
import { h } from '../core/dom.js';

export default async function kartochka() {
  location.replace('/oyinlar');
  return { title: "O'yinlar", node: h('div.sahifa') };
}
