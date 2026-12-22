// Tiny static server for the exported site (used by Playwright). Usage: node scripts/serve-out.mjs out 4180
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(process.argv[2] || 'out');
const port = Number(process.argv[3] || 4173);
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp', '.svg':'image/svg+xml', '.ico':'image/x-icon', '.json':'application/json', '.txt':'text/plain', '.xml':'application/xml', '.glb':'model/gltf-binary', '.woff2':'font/woff2' };
http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const tries = [p, p + '.html', path.join(p, 'index.html')];
  for (const t of tries) {
    const f = path.join(root, path.normalize(t).replace(/^(\.\.[\/\\])+/, ''));
    if (!f.startsWith(path.resolve(root))) break;
    try { if ((await stat(f)).isFile()) { res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); return res.end(await readFile(f)); } } catch {}
  }
  res.writeHead(404, { 'Content-Type': 'text/html' }); res.end(await readFile(path.join(root, '404.html')).catch(() => 'not found'));
}).listen(port, () => console.log('ready ' + port));
