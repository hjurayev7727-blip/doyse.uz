// Y17 (15.12, Sultan): «Yangi yil marafoni» — 15–31 dekabr, har kuni 10 ta javob = 20 coin; 10 kun = nishon + 200 coin.
// Bayram bezaklari Shopda (Coin markazi → Do'kon). Admin shu sahifada bayram rejimini (Avto / Yoqiq / O'chiq) boshqaradi (Y2).
import { h, mount, son } from '../core/dom.js';
import { api, xatoMatni as xm } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bayramRejim, bayramOrnat, bayrammi, salyut } from '../core/bayram.js';
import { kirishKerak, tugma, xabarnoma, skelet } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

const OY = d => Number(d.slice(8, 10));
const XATO = { kam: 'Avval bugun 10 ta savolga javob bering', oldin: 'Bugungi coin olingan', yopiq: 'Marafon tugagan', slow: 'Biroz kuting' };

export default async function bayramSahifa() {
  const ildiz = h('div.sahifa.mf');
  const bosh = h('header.mf-bosh', h('h1', 'Yangi yil marafoni'), h('p', '15–31 dekabr: har kuni 10 ta savol yeching — har kun uchun coin, 10 kun to‘plasangiz bayram nishoni.'));
  if (!kirganmi()) {
    mount(ildiz, bosh, kirishKerak('Marafonda qatnashish'));
    return { title: 'Yangi yil marafoni', node: ildiz };
  }
  const tana = h('div.mf', skelet('karta', 2));
  mount(ildiz, bosh, tana, S.rol === 'admin' ? adminBlok() : null);

  async function yukla(ol) {
    const r = await api('web.marafon', { stok: S.stok, token: S.token, ...(ol ? { ol: 1 } : {}) });
    if (r.err) {
      if (ol) return xabarnoma(XATO[r.err] || xm(r.err), 'xato');
      return mount(tana, h('p.imt-ogoh', xm(r.err)));
    }
    if (r.olindi) {
      xabarnoma('+' + son(r.olindi) + ' coin' + (r.yangiNishon ? ' va bayram nishoni!' : ''), 'ok');
      if (r.yangiNishon) {
        const c = salyut(5);
        if (c) document.body.append(c);
      }
    }
    chiz(r);
  }
  function chiz(r) {
    const oldi = r.kunlar.filter(k => k.h === 'oldi').length;
    const bugun = r.kunlar.find(k => k.d === r.bugun);
    const foiz = Math.min(100, Math.round((oldi / r.nishon) * 100));
    mount(
      tana,
      h(
        'section.karta.mf-holat',
        h('div.mf-qator', h('strong', oldi + ' / ' + r.nishon + ' kun'), h('span', r.nishonOldi ? 'Nishon olindi 🎄' : 'Nishongacha ' + Math.max(0, r.nishon - oldi) + ' kun')),
        h('div.mf-progress', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': r.nishon, 'aria-valuenow': oldi }, h('i', { style: { width: foiz + '%' } })),
        !r.ochiq
          ? h('p', 'Marafon yakunlandi. Rahmat!')
          : bugun?.h === 'oldi'
            ? h('p', 'Bugungi coin olindi. Ertaga davom eting!')
            : h(
                'div.mf-bugun',
                h('p', 'Bugun: ', h('strong', Math.min(r.javob, r.kerak) + ' / ' + r.kerak), ' javob'),
                r.javob >= r.kerak ? tugma('+' + r.kun + ' coin olish', { ikonka: 'kubok', onclick: () => yukla(true) }) : tugma('Savol yechish', { href: '/sertifikat/kunlik', ikonka: 'strelka' }),
              ),
      ),
      h(
        'div.mf-kunlar',
        { role: 'list', 'aria-label': 'Marafon kunlari' },
        r.kunlar.map(k => h('div.mf-kun', { role: 'listitem', class: 'mf-kun--' + k.h, title: k.d }, h('span', String(OY(k.d))), h('small', k.h === 'oldi' ? '+' + r.kun : k.h === 'tayyor' ? 'oling' : k.h === 'bugun' ? 'bugun' : 'dek')))
      ),
      h('section.karta', h('h2.h3', 'Bayram bezaklari'), h('p', 'Yangi yil ramkasi, «Qor ism» va «Qorbobo» unvoni faqat 15 yanvargacha sotiladi.'), tugma('Do‘konga o‘tish', { href: '/coin/shop', tur: 'oq', ikonka: 'yulduz' })),
    );
  }
  yukla(false);
  return { title: 'Yangi yil marafoni', node: ildiz };
}

/** Y2: admin — bayram rejimi (server kv 'bayram'; saytda 5 daqiqagacha keshlanadi). */
function adminBlok() {
  const N = { auto: 'Avto (15.12–15.01)', on: 'Yoqiq', off: 'O‘chiq' };
  const q = h('div.segment', { role: 'radiogroup', 'aria-label': 'Bayram rejimi' });
  const chizA = () =>
    mount(
      q,
      Object.entries(N).map(([k, n]) =>
        h(
          'button.btn.btn--kichik',
          {
            type: 'button',
            role: 'radio',
            'aria-checked': String(bayramRejim() === k),
            class: bayramRejim() === k ? 'btn--sariq' : 'btn--oq',
            onclick: async () => {
              const r = await bayramOrnat(k, S.token);
              xabarnoma(r?.ok ? 'Saqlandi: ' + n + (bayrammi() ? ' — bayram ko‘rinishi yoqiq' : ' — oddiy ko‘rinish') : xm(r?.err), r?.ok ? 'ok' : 'xato');
              chizA();
            },
          },
          n,
        ),
      ),
    );
  chizA();
  return h('section.karta', h('h2.h3', ikon('sozlama', { o: 18 }), ' Bayram rejimi (admin)'), h('p', 'Butun sayt va mini appdagi Yangi yil ko‘rinishi. O‘zgarish boshqalarda 5 daqiqa ichida ko‘rinadi.'), q);
}
