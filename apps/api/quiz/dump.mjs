// Missiya savollarini ko'rish: node quiz/dump.mjs m01 [m02 …]
const D = await import('../src/data.mjs');
const Q = { ...D.BANK1.Q, ...D.BANK2.Q, ...D.BANK3.Q };
for (const m of process.argv.slice(2))
  for (const [id, q] of Object.entries(Q))
    if (id.startsWith(m)) console.log(JSON.stringify({ id, typ: q.typ, t: q.t, o: q.o, c: q.c, iz: q.iz }));
