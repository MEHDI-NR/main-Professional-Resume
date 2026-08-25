#!/usr/bin/env node
/* Senpegino — simple host for Node (auto save data/data.json).
   Run: node api/node-server.js
   Then open http://localhost:8080
*/
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const PORT = process.env.PORT || 8080;
const secretFile = path.join(root, 'data', 'host-secret.txt');
const dataFile = path.join(root, 'data', 'data.json');
const SECRET = (fs.existsSync(secretFile) ? fs.readFileSync(secretFile, 'utf8') : 'senpegino-host-2026').trim();

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.txt': 'text/plain', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon'
};

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, X-Host-Secret',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    });
    return res.end();
  }
  const url = (req.url || '/').split('?')[0];
  if (url === '/api/save.php' || url === '/api/save') {
    if (req.method === 'GET') return send(res, 200, JSON.stringify({ ok: true, mode: 'node', canSave: true }));
    if (req.method !== 'POST') return send(res, 405, JSON.stringify({ ok: false }));
    const hdr = req.headers['x-host-secret'] || '';
    if (hdr !== SECRET) return send(res, 403, JSON.stringify({ ok: false, error: 'secret' }));
    let buf = '';
    req.on('data', c => buf += c);
    req.on('end', () => {
      try {
        const json = JSON.parse(buf);
        if (!json.meta) throw new Error('json');
        json._ts = json._ts || Date.now();
        fs.writeFileSync(dataFile, JSON.stringify(json, null, 2));
        send(res, 200, JSON.stringify({ ok: true, ts: json._ts }));
      } catch (e) {
        send(res, 400, JSON.stringify({ ok: false, error: 'json' }));
      }
    });
    return;
  }
  let file = path.join(root, url === '/' ? 'index.html' : url.replace(/^\//, ''));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    return send(res, 404, 'Not found', 'text/plain');
  }
  const ext = path.extname(file);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => console.log('Senpegino host http://0.0.0.0:' + PORT));
