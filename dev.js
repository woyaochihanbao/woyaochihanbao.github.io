#!/usr/bin/env node
/** 本地预览：node dev.js  →  http://127.0.0.1:5173 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT) || 5173;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

http
  .createServer((req, res) => {
    let rel = decodeURIComponent(req.url.split('?')[0]);
    if (rel.endsWith('/')) rel += 'index.html';

    const file = path.join(ROOT, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
    if (!file.startsWith(ROOT)) {
      res.writeHead(403).end('Forbidden');
      return;
    }

    fs.readFile(file, (err, buf) => {
      if (err) {
        // 目录无 index.html 时，尝试补斜杠
        if (!rel.endsWith('index.html') && fs.existsSync(path.join(ROOT, rel, 'index.html'))) {
          res.writeHead(301, { Location: rel + '/' }).end();
          return;
        }
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
           .end('<h1>404</h1><p><a href="/">回首页</a></p>');
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      }).end(buf);
    });
  })
  .listen(PORT, '127.0.0.1', () => {
    console.log(`\n  ▸ http://127.0.0.1:${PORT}\n`);
  });
