import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const port = Number(process.env.PORT ?? 4313);
const types = { '.png': 'image/png', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const files = new Map([['/', 'tests/note.html'], ['/fixture.js', 'tests/fixture.js']]);
for (const file of ['index.html', 'index.js', 'preview.js', 'App.css', 'manifest.json', 'logo.svg', 'logo.png', 'screenshot.png', 'dark.png', 'README.md', 'THIRD-PARTY.txt']) {
  files.set(`/dist/${file}`, `dist/${file}`);
}
createServer(async (req, res) => {
  const path = files.get(req.url.split('?')[0]);
  if (!path) return res.writeHead(404).end();
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'baggage, sentry-trace');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  const data = await readFile(path);
  res.writeHead(200, { 'Content-Type': types[extname(path)] ?? (path.endsWith('.svg') ? 'image/svg+xml' : 'text/plain'), 'Cache-Control': 'no-store' });
  res.end(data);
}).listen(port, '127.0.0.1', () => console.log(`Fixture: http://127.0.0.1:${port}`));
