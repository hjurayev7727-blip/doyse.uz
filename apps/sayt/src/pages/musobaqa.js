// 18.12 17:06 (Sultan): Yakshanba chempionati — har yakshanba 20:00, 90 daqiqa, A+ sertifikat formatida (/imtihon/chempionat).
// Eski haftalik fanlar musobaqasi (contest.get, 20 savol, 20 daqiqa) yo'q; eski havolalar /chempionat sahifasiga o'tadi.
import { h } from '../core/dom.js';
import { bor } from '../core/router.js';

export default function musobaqa() {
  bor('/chempionat', { almashtir: true });
  return { title: 'Yakshanba chempionati', node: h('div') };
}
