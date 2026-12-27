// Kleiner Server zum lokalen Spielen: npm start, dann http://localhost:8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = new URL('..', import.meta.url).pathname, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }, port = +process.env.PORT || 8080;
createServer(async (q, r) => {
  try { const p = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''), f = join(root, p === '/' ? 'index.html' : p); const b = await readFile(f); r.writeHead(200, { 'content-type': (T[extname(f)] || 'application/octet-stream') + ';charset=utf-8', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end('404'); }
}).listen(port, () => console.log('http://localhost:' + port));
