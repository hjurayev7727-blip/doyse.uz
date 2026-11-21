// E2E uchun mahalliy server: site/ fayllari + /api (HTTP va WebSocket) -> wrangler dev (8787)
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { cspFor } from './csp.mjs';
const SITE = process.env.SITE || decodeURIComponent(new URL('../../web/site', import.meta.url).pathname),
  PORT = Number(process.env.PORT || 8788),
  UP = Number(process.env.UP || 8787);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
};
export const stats = { st: 0, api: 0, ws: 0 };
const CSP = cspFor(SITE); // 17.11: _headers dagi CSP (prod kabi), test/csp.mjs
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/api')) {
    let body = [];
    req.on('data', c => body.push(c));
    req.on('end', () => {
      body = Buffer.concat(body);
      stats.api++;
      try {
        if (JSON.parse(body.toString() || '{}').a === 'st') stats.st++;
      } catch {}
      const p = http.request(
        {
          host: '127.0.0.1',
          port: UP,
          path: req.url,
          method: req.method,
          headers: { ...req.headers, host: '127.0.0.1:' + UP, origin: 'https://doyse.uz' },
        },
        r => {
          res.writeHead(r.statusCode, r.headers);
          r.pipe(res);
        },
      );
      p.on('error', () => {
        res.writeHead(502);
        res.end();
      });
      p.end(body);
    });
    return;
  }
  let f = u.pathname === '/' ? '/index.html' : u.pathname;
  if (!path.extname(f)) f += '.html';
  f = path.join(SITE, f);
  if (!f.startsWith(SITE) || !fs.existsSync(f)) {
    res.writeHead(404);
    return res.end('nf');
  }
  const type = MIME[path.extname(f)] || (f.endsWith('.mp4') ? 'video/mp4' : 'application/octet-stream'),
    size = fs.statSync(f).size,
    m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m) {
    // video ichida o'tish (seek) uchun — Pages/R2 ham Range qo'llaydi
    const a = m[1] ? +m[1] : size - +m[2],
      b = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (a > b || a >= size) {
      res.writeHead(416, { 'content-range': `bytes */${size}` });
      return res.end();
    }
    res.writeHead(206, {
      'content-type': type,
      'content-range': `bytes ${a}-${b}/${size}`,
      'accept-ranges': 'bytes',
      'content-length': b - a + 1,
      'cache-control': 'no-store',
    });
    return fs.createReadStream(f, { start: a, end: b }).pipe(res);
  }
  const csp = type.startsWith('text/html') && CSP(u.pathname);
  res.writeHead(200, {
    'content-type': type,
    'accept-ranges': 'bytes',
    'content-length': size,
    'cache-control': 'no-store',
    ...(csp ? { 'content-security-policy': csp } : {}),
  });
  fs.createReadStream(f).pipe(res);
});
srv.on('upgrade', (req, sock, head) => {
  if (process.env.NOWS) {
    sock.destroy();
    return;
  } // WebSocket ishlamaydigan tarmoq imitatsiyasi
  stats.ws++;
  const up = net.connect(UP, '127.0.0.1', () => {
    const h = Object.entries({ ...req.headers, host: '127.0.0.1:' + UP, origin: 'https://doyse.uz' })
      .map(([k, v]) => k + ': ' + v)
      .join('\r\n');
    up.write(`GET ${req.url} HTTP/1.1\r\n${h}\r\n\r\n`);
    if (head?.length) up.write(head);
    up.pipe(sock);
    sock.pipe(up);
  });
  up.on('error', () => sock.destroy());
  sock.on('error', () => up.destroy());
});
export const ready = new Promise(r => srv.listen(PORT, '127.0.0.1', r));
export const close = () => srv.close();
