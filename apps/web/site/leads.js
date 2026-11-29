/* Doyse v11 — shtab «👥 Lidlar»: botdagi barcha foydalanuvchilar, filtrlar, Excel (.xlsx) eksport.
   shtab.html dagi $, esc, adm, uiInfo ishlatiladi. */
let LEADS = [],
  LF = { q: '', gr: '', st: '' };
const lDate = t => {
  if (!t) return '';
  const d = new Date(t + 18e6);
  return d.toISOString().slice(0, 16).replace('T', ' ');
};
async function renderLeads() {
  const el = $('lead');
  el.innerHTML = '<div class="glass card"><div class="dim">Yuklanmoqda…</div></div>';
  const all = [];
  let off = 0;
  for (let g = 0; g < 50 && off != null; g++) {
    let r;
    try {
      r = await adm({ a: 'leads.list', off });
    } catch (e) {
      el.innerHTML = '<div class="glass card">Server bilan aloqa yo‘q.</div>';
      return;
    }
    if (!r || !r.ok) {
      el.innerHTML = '<div class="glass card">Xatolik.</div>';
      return;
    }
    all.push(...r.list);
    off = r.next;
  }
  LEADS = all;
  leadsPaint();
}
// To'lovni boshlab, to'lamagan: onlayn buyurtma «new» yoki qo'lda chek kutilmoqda
const PAYTRY = /(stars|payme|click):new|manual:pending/;
function leadsRows() {
  const q = LF.q.toLowerCase();
  return LEADS.filter(
    x =>
      (!LF.gr || x.gr === LF.gr) &&
      (!LF.st ||
        (LF.st === 'noreg'
          ? !x.reg
          : LF.st === 'trial'
            ? x.prem === 'sinov'
            : LF.st === 'prem'
              ? x.prem === 'premium'
              : LF.st === 'trialend'
                ? x.prem === 'sinov tugagan'
                : LF.st === 'paytry'
                  ? PAYTRY.test(x.pays) && x.prem !== 'premium'
                  : LF.st === 'idle'
                    ? x.reg && (!x.last || Date.now() - Date.parse(x.last) > 3 * 864e5)
                    : true)) &&
      (!q || (x.name + ' ' + x.phone + ' ' + x.tg).toLowerCase().includes(q)),
  );
}
function leadsPaint() {
  const el = $('lead'),
    rows = leadsRows(),
    grs = [...new Set(LEADS.map(x => x.gr).filter(Boolean))].sort();
  const cnt = k => LEADS.filter(x => k(x)).length;
  const sel = (id, opts, v) =>
    '<select id="' +
    id +
    '" data-act-ch="lfSet(\'' +
    id.slice(2) +
    '\',this.value)" style="padding:8px;border-radius:10px;background:var(--glass);color:inherit;border:1px solid var(--line)">' +
    opts
      .map(([k, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(t) + '</option>')
      .join('') +
    '</select>';
  el.innerHTML =
    '<div class="glass card"><h2 style="margin:0">👥 Lidlar</h2>' +
    '<div style="display:flex;gap:16px;flex-wrap:wrap;font-size:14px;margin:8px 0 12px"><span>Jami: <b>' +
    LEADS.length +
    '</b></span><span>Ro‘yxatdan o‘tgan: <b>' +
    cnt(x => x.reg) +
    '</b></span><span>Tugatmagan: <b>' +
    cnt(x => !x.reg) +
    '</b></span><span>Sinovda: <b>' +
    cnt(x => x.prem === 'sinov') +
    '</b></span><span>Premium: <b>' +
    cnt(x => x.prem === 'premium') +
    '</b></span><span>To‘lov urinishi: <b>' +
    cnt(x => PAYTRY.test(x.pays) && x.prem !== 'premium') +
    '</b></span></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="lfq" placeholder="Ism / telefon qidirish" value="' +
    esc(LF.q) +
    '" data-act-in="lfQ(this.value)" style="flex:1;min-width:160px;padding:8px 10px;border-radius:10px;background:var(--glass);color:inherit;border:1px solid var(--line)">' +
    sel('lfgr', [['', 'Barcha guruhlar'], ...grs.map(g => [g, g])], LF.gr) +
    sel(
      'lfst',
      [
        ['', 'Barcha holatlar'],
        ['noreg', 'Ro‘yxatni tugatmagan'],
        ['trial', 'Sinovda'],
        ['trialend', 'Sinovi tugagan'],
        ['prem', 'Premium'],
        ['paytry', 'To‘lovni boshlab, to‘lamagan'],
        ['idle', '3+ kun faolsiz'],
      ],
      LF.st,
    ) +
    '<button class="pill" data-act="campNow(this)" title="Stars/Payme oynasini ochib to‘lamaganlarga: karta + 9 900 (48 soat). Har kishiga bir marta.">📨 Kampaniyani hozir yuborish</button><button class="pill" data-act="leadsXlsx()">⬇ Excel (.xlsx)</button><button class="pill" data-act="renderLeads()">↻</button></div>' +
    '<div style="overflow:auto;margin-top:12px;max-height:65vh"><table style="width:100%;font-size:13px;border-collapse:collapse"><tr style="text-align:left;position:sticky;top:0;background:#11110f"><th>Ism</th><th>Telefon</th><th>Guruh</th><th>Holat</th><th>Ro‘yxat</th><th>Oxirgi faollik</th><th>Javoblar</th><th>Premium</th><th>To‘lov</th><th></th></tr>' +
    rows
      .slice(0, 500)
      .map(
        x =>
          '<tr style="border-top:1px solid var(--line)"><td>' +
          esc(x.name || '—') +
          (x.blocked ? ' 🚫' : '') +
          '</td><td>' +
          esc(x.phone) +
          '</td><td>' +
          esc(x.gr) +
          '</td><td>' +
          (x.reg ? '✅' : '⏳ ' + esc(x.step)) +
          '</td><td>' +
          lDate(x.ts) +
          '</td><td>' +
          esc(x.last || lDate(x.seen).slice(0, 10)) +
          '</td><td>' +
          x.n +
          '</td><td>' +
          esc(x.prem) +
          (x.until && x.prem ? ' <span class="dim">' + lDate(x.until).slice(0, 10) + '</span>' : '') +
          '</td><td class="dim">' +
          esc(x.pays) +
          '</td><td><button class="pill" style="padding:4px 8px;font-size:12px" title="Guruhni qayta tanlash (adashib boshqa guruhga yozilgan bo‘lsa)" data-act="leadRegroup(' +
          x.tg +
          ',this)">↺ Guruh</button></td></tr>',
      )
      .join('') +
    '</table>' +
    (rows.length > 500 ? '<div class="dim">… yana ' + (rows.length - 500) + ' ta (Excel’da hammasi)</div>' : '') +
    '</div></div>';
}

/* --- minimal .xlsx yozuvchi (siqilmagan ZIP + SpreadsheetML) --- */
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function zip(files) {
  const enc = new TextEncoder(),
    parts = [],
    cen = [];
  let off = 0;
  for (const [name, data] of files) {
    const n = enc.encode(name),
      d = enc.encode(data),
      crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(8, 0, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, d.length, true);
    h.setUint32(22, d.length, true);
    h.setUint16(26, n.length, true);
    parts.push(new Uint8Array(h.buffer), n, d);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, d.length, true);
    c.setUint32(24, d.length, true);
    c.setUint16(28, n.length, true);
    c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), n);
    off += 30 + n.length + d.length;
  }
  const cs = cen.reduce((s, x) => s + x.length, 0),
    e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, cs, true);
  e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
function xlsx(rows) {
  const x = s =>
    String(s ?? '')
      .replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c])
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const col = i => {
    let s = '';
    i++;
    while (i) {
      const m = (i - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      i = Math.floor((i - 1) / 26);
    }
    return s;
  };
  const sheet =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
    rows
      .map(
        (r, i) =>
          '<row r="' +
          (i + 1) +
          '">' +
          r
            .map((v, j) =>
              typeof v === 'number'
                ? '<c r="' + col(j) + (i + 1) + '"><v>' + v + '</v></c>'
                : '<c r="' + col(j) + (i + 1) + '" t="inlineStr"><is><t>' + x(v) + '</t></is></c>',
            )
            .join('') +
          '</row>',
      )
      .join('') +
    '</sheetData></worksheet>';
  return zip([
    [
      '[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    ],
    [
      '_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    ],
    [
      'xl/workbook.xml',
      '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Lidlar" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ],
    [
      'xl/_rels/workbook.xml.rels',
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    ],
    ['xl/worksheets/sheet1.xml', sheet],
  ]);
}
function leadsXlsx() {
  const rows = [
    [
      'Ism',
      'Telefon',
      'Guruh',
      'Til',
      'Ro‘yxat holati',
      'Ro‘yxat sanasi',
      'Oxirgi faollik',
      'Javoblar',
      'Premium',
      'Muddati',
      'To‘lov urinishlari',
      'Telegram ID',
      'Bloklagan',
    ],
  ].concat(
    leadsRows().map(x => [
      x.name,
      x.phone,
      x.gr,
      x.lang,
      x.reg ? 'tugatgan' : 'qadam: ' + x.step,
      lDate(x.ts),
      x.last || lDate(x.seen),
      x.n,
      x.prem,
      x.until ? lDate(x.until).slice(0, 10) : '',
      x.pays,
      String(x.tg),
      x.blocked ? 'ha' : '',
    ]),
  );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(xlsx(rows));
  a.download = 'DOYSE_lidlar_' + new Date().toISOString().slice(0, 10) + '.xlsx';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 2000);
}

async function leadRegroup(tg, btn) {
  const x = LEADS.find(l => l.tg === tg);
  if (!x) return;
  if (
    !(await xConfirm(
      (x.name || 'Talaba') +
        ' (' +
        (x.gr || '—') +
        ') guruhini qayta tanlashiga ruxsat berasizmi?\nBotdan unga guruh tugmalari yuboriladi; Premium/sinov va natijalari yangi guruhdagi profilga ko‘chadi.',
    ))
  )
    return;
  btn.disabled = true;
  let r;
  try {
    r = await adm({ a: 'lead.regroup', tg });
  } catch (e) {
    btn.disabled = false;
    return alert('Server bilan aloqa yo‘q');
  }
  if (!r || !r.ok) {
    btn.disabled = false;
    return alert('Xatolik: ' + (r && r.err));
  }
  btn.textContent = '✓ yuborildi';
  x.reg = 0;
  x.step = 'group';
  x.gr = '';
}

// 04.10.2026 kampaniyasi: Stars/Payme'da to'xtab qolganlarga karta + 9 900 (har kishiga bir marta; 16:00 cron bilan takrorlanmaydi)
async function campNow(btn) {
  if (
    !(await xConfirm(
      'Stars/Payme oynasini ochib to‘lamagan (Premium’i yo‘q) talabalarga karta orqali 9 900 so‘mlik taklif (48 soat) yuborilsinmi?\nHar kishiga faqat bir marta boradi.',
    ))
  )
    return;
  btn.disabled = true;
  let r;
  try {
    r = await adm({ a: 'grow.run', camp: 1 });
  } catch (e) {
    btn.disabled = false;
    return alert('Server bilan aloqa yo‘q');
  }
  if (!r || !r.ok) {
    btn.disabled = false;
    return alert('Xatolik');
  }
  if (r.skip) {
    btn.disabled = false;
    return alert('Yuborilmadi: ' + (r.skip === 'bot' ? 'bot ulanmagan' : r.skip));
  }
  btn.textContent = '✓ Yuborildi: ' + (r.camp || 0) + ' kishi' + (r.quiet ? ' (tungi soat — faqat kampaniya)' : '');
}
/* 17.11 CSP: data-act uchun nomli funksiyalar (act.js) */
function lfSet(k, v) {
  LF[k] = v;
  leadsPaint();
}
function lfQ(v) {
  LF.q = v;
  clearTimeout(window._lq);
  window._lq = setTimeout(leadsPaint, 250);
}
