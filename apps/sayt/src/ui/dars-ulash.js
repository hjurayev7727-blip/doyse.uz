// Dars havolasi (17.12): doyse.uz/<fan>/<nom> — server nomni o'zi beradi (web.dars.ulash), Telegram matni: nom · fan · daqiqa.
import { api, xatoMatni } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { jamiDaqiqa } from '../core/darsQurish.js';
import { xabarnoma } from './komponent.js';

export const darsUlashOldin = l => async () => {
  const r = await api('web.dars.ulash', { token: S.token, id: l.id });
  if (!r.ok) {
    xabarnoma(r.err === 'yopiq' ? 'Dars «Yopiq» — avval ochiqlikni o‘zgartiring' : xatoMatni(r.err), 'xato');
    return false;
  }
  const yol = r.fk && r.sl ? '/' + r.fk + '/' + r.sl : '/studiya/dars/' + l.id + '/nusxa';
  const daq = jamiDaqiqa(l);
  return { yol, matn: [l.nm, l.fanN, daq ? daq + ' daqiqa' : ''].filter(Boolean).join(' · ') };
};
