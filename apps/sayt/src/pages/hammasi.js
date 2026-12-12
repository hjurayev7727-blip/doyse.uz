// 12.12 (Sultan, Z10): «Hammasi» sahifasi Qidiruv ichiga ko'chdi — eski havola /qidiruv ga o'tadi.
import { bor } from '../core/router.js';

export default function hammasi() {
  bor('/qidiruv', { almashtir: true });
  return { title: 'Qidiruv', node: document.createElement('div') };
}
