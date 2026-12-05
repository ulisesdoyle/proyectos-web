// Local stand-in for Netlify: serves rimazo/public and runs the same API code with an in-memory store.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from '../rimazo/netlify/lib/board.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(here, '..', 'rimazo', 'public');
const port = Number(process.argv[2] || 5520);

const mem = new Map();
const store = {
  async get(k, o = {}) { if (!mem.has(k)) return null; const v = mem.get(k); return o.type === 'json' ? JSON.parse(v) : v; },
  async set(k, v, o = {}) { if (o.onlyIfNew && mem.has(k)) return { modified: false }; mem.set(k, String(v)); return { modified: true }; },
  async setJSON(k, v, o) { return this.set(k, JSON.stringify(v), o); },
  async delete(k) { mem.delete(k); },
  async list({ prefix = '' } = {}) { return { blobs: [...mem.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
};

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  if (url.pathname.startsWith('/api/')) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const request = new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined });
    const out = await handle(request, store);
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
    return;
  }
  if (url.pathname === '/__dump') { res.end(JSON.stringify([...mem.keys()], null, 1)); return; }
  let file = path.join(pub, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file.startsWith(pub) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('404'); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`rimazo dev on http://localhost:${port}`));
