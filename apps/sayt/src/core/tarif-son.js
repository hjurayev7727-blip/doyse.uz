// 18.12 (Sultan 14:39): O'yinlarda bir ishlashdagi savollar soni tarifga bog'liq.
// VIP (va admin) — bazada shu mavzuda nechta bo'lsa hammasi; Premium — 20; bepul — 5 (Sultan kartasi, 18.12).
import { S } from './sessiya.js';

export const oyinSonLimit = () => (S.vip || S.rol === 'admin' ? Infinity : S.premium ? 20 : 5);
