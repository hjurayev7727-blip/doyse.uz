// 25.12 (Sultan): bot xabaridagi «🎁 Bonusni olish» — t.me/doyse_uz_bot?startapp=instagram → shu sahifa.
// Kirmagan — avval kirish; kirgan — Instagram qadami (igSahifa), «Kuzatdim» dan keyin bosh sahifa.
import { h } from '../core/dom.js';
import { bor } from '../core/router.js';
import { kirganmi, tayyorKut } from '../core/sessiya.js';
import { igSahifa } from '../core/darvoza.js';

export default async function instagram() {
  await tayyorKut();
  if (!kirganmi()) {
    bor('/kirish?qayt=' + encodeURIComponent('/instagram'), { almashtir: true });
    return { title: 'Instagram', node: h('div') };
  }
  return { title: 'Instagram', node: igSahifa(() => bor('/', { almashtir: true }), { qadam: false }) };
}
