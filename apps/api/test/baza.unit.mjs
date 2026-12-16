// 17.12: yangi savol bazasi (src/baza.mjs, quiz/baza) — o'yin katalogi va Studiya darsi undan oladi
import assert from 'node:assert/strict';
import { BAZA, bazaDars } from '../src/baza.mjs';
import { topics, oyinGet } from '../src/sayt.mjs';

let n = 0;
for (const [fan, F] of Object.entries(BAZA))
  for (const [t, B] of Object.entries(F)) {
    const T = topics(fan).find(x => x.t === t);
    assert.ok(T, `${fan}-${t}: saytdagi mavzular ro'yxatida bor`);
    assert.equal(T.mc, B.mc, `${fan}-${t}: test savollari bazadan`);
    for (const q of B.mc) assert.equal(q.c, 0, `${fan}-${t}: to'g'ri javob o[0] da (jh yo'llari)`);
    const g = oyinGet(`${fan}-${t}-quiz`, 5);
    assert.equal(g.items.length, 5);
    for (const it of g.items) {
      const src = B.mc.find(q => q.q === it.q);
      assert.equal(it.o[it.c], src.o[0], `${fan}-${t}: aralashtirilgandan keyin to'g'ri javob saqlanadi`);
    }
    const d = bazaDars(`${fan}-${t}`, 30);
    assert.ok(d.qs.length >= 10 && d.qs.length <= 30, `${fan}-${t}: dars savollari`);
    assert.ok(
      d.qs.every(x => x.q.length <= 240),
      'jonli xona chegarasi',
    );
    assert.ok(d.kz?.txt && d.sd?.txt, `${fan}-${t}: kazus va sudya`);
    n++;
  }
assert.ok(n >= 25, 'bazada mavzular: ' + n);
assert.equal(bazaDars('jh-x99'), null);
assert.equal(bazaDars('yoq'), null);
console.log(`baza.unit: ${n} mavzu tekshirildi`);
