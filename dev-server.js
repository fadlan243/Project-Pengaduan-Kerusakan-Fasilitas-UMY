// Server lokal untuk menjalankan SIPKFU + AI tanpa Vercel.
// Melayani file statis dan meneruskan POST /api/classify ke api/classify.js.
// Jalankan: npm run dev:ai   ->   buka http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

// Muat variabel dari file .env (kalau ada)
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !line.trim().startsWith('#') && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
} catch (e) { /* .env belum dibuat */ }

const classify = require('./api/classify.js');
const PORT = process.env.PORT || 3000;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json',
};

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);

  if (url === '/api/classify') {
    let raw = '';
    req.on('data', c => { raw += c; });
    req.on('end', () => {
      try { req.body = JSON.parse(raw || '{}'); } catch (e) { req.body = {}; }
      res.status = (c) => { res.statusCode = c; return res; };
      res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      classify(req, res);
    });
    return;
  }

  const file = path.join(__dirname, url === '/' ? 'index.html' : url);
  if (!file.startsWith(__dirname)) { res.statusCode = 403; return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
}).listen(PORT, () => {
  console.log(`SIPKFU jalan di http://localhost:${PORT}`);
  console.log(process.env.GEMINI_API_KEY ? 'AI: AKTIF' : 'AI: NONAKTIF (isi GEMINI_API_KEY di file .env, lalu jalankan ulang)');
});
