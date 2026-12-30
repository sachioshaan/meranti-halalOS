// Minimal static server for local testing that applies the response headers from vercel.json
// (including the Content-Security-Policy), so tests run under the same browser restrictions as Vercel.
// Usage: node tests/serve.mjs [port]   (the password gate is tested separately in middleware.test.mjs)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = new URL('../public/', import.meta.url).pathname;
const cfg = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const headers = Object.fromEntries(cfg.headers.flatMap((h) => h.headers.map((x) => [x.key, x.value])));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.pdf': 'application/pdf', '.csv': 'text/csv; charset=utf-8', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
const port = Number(process.argv[2] || 8095);
createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/__build') { res.writeHead(200, { ...headers, 'content-type': 'application/json' }); return res.end(JSON.stringify({ commit: 'local', environment: 'local-test', deployment: 'local', branch: 'local' })); }
  if (p.endsWith('/')) p += 'index.html';
  const file = normalize(join(root, p));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(file); res.writeHead(200, { ...headers, 'content-type': types[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404, headers); res.end('not found'); }
}).listen(port, () => console.log('serving public/ with vercel.json headers on http://localhost:' + port));
