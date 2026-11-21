// Lokal namuna: site/ statik + /api → wrangler dev (8790). node test/_devsrv.mjs → http://localhost:8791/talaba.html
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = decodeURIComponent(new URL('../../web/site/', import.meta.url).pathname),
  API = 8790,
  PORT = 8791;
const MT = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};
http
  .createServer((req, res) => {
    if (req.url.startsWith('/sw.js')) {
      res.writeHead(404);
      res.end();
      return;
    } // namunada service worker kerak emas
    if (req.url.startsWith('/api')) {
      const p = http.request(
        { host: '127.0.0.1', port: API, path: req.url, method: req.method, headers: req.headers },
        r => {
          res.writeHead(r.statusCode, r.headers);
          r.pipe(res);
        },
      );
      p.on('error', e => {
        res.writeHead(502);
        res.end(String(e));
      });
      req.pipe(p);
      return;
    }
    let f = path.join(
      ROOT,
      path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '') || 'index.html',
    );
    if (!path.extname(f) && fs.existsSync(f + '.html')) f += '.html'; // Pages kabi: /talaba → talaba.html
    if (req.url.startsWith('/_frame.html')) {
      const q = new URL(req.url, 'http://x').searchParams,
        w = +q.get('w') || 390,
        h = +q.get('h') || 844; // surat: ilova aniq o'lchamdagi iframe ichida
      res.writeHead(200, { 'content-type': MT['.html'], 'cache-control': 'no-store' });
      res.end(
        `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden;background:#fff}iframe{border:0;width:${w}px;height:${h}px;display:block}</style><iframe src="${q.get('u').replace(/"/g, '&quot;')}"></iframe>`,
      );
      return;
    }
    if (req.url.startsWith('/_shot.js')) {
      res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
      fs.createReadStream(new URL('./_shot.js', import.meta.url)).pipe(res);
      return;
    }
    if (/[?&]shot=/.test(req.url) && f.endsWith('.html') && fs.existsSync(f)) {
      res.writeHead(200, { 'content-type': MT['.html'], 'cache-control': 'no-store' });
      res.end(
        fs
          .readFileSync(f, 'utf8')
          .replace('<head>', '<head><script src="/_shot.js?early=1"></script>')
          .replace('</body>', '<script src="/_shot.js"></script></body>'),
      );
      return;
    } // yakuniy namuna (test/_shot.js)
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404);
      res.end('404');
      return;
    }
    res.writeHead(200, {
      'content-type': MT[path.extname(f)] || 'application/octet-stream',
      'cache-control': 'no-store',
    });
    fs.createReadStream(f).pipe(res);
  })
  .listen(PORT, () => console.log('http://localhost:' + PORT + '/talaba.html'));
