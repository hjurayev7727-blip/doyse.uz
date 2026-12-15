// Word (.docx) matnini brauzerda o'qish: zip ichidan word/document.xml (16.12: yarat.js dagi bilan bir xil usul).
const BELGI = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
export async function docxMatn(f) {
  const b = new Uint8Array(await f.arrayBuffer()),
    dv = new DataView(b.buffer);
  let e = b.length - 22;
  while (e > 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  let p = dv.getUint32(e + 16, true);
  for (let n = dv.getUint16(e + 10, true); n; n--) {
    const nl = dv.getUint16(p + 28, true);
    if (new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl)) === 'word/document.xml') {
      const lo = dv.getUint32(p + 42, true),
        s = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true),
        xom = new Blob([b.subarray(s, s + dv.getUint32(p + 20, true))]);
      const xml = await new Response(dv.getUint16(p + 10, true) ? xom.stream().pipeThrough(new DecompressionStream('deflate-raw')) : xom).text();
      return xml
        .replace(/<\/w:p>/g, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&(lt|gt|quot|apos|amp);/g, (_, x) => BELGI[x])
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }
    p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  return '';
}
