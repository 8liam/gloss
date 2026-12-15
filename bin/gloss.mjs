#!/usr/bin/env node
// `npx gloss`: serve the built game on 127.0.0.1 at a random free port and open a browser.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const HOST = '127.0.0.1';
const ROOT = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.ktx2': 'image/ktx2',
  '.hdr': 'application/octet-stream',
};

function resolvePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0] ?? '/');
  const candidate = normalize(join(ROOT, decoded));
  if (candidate !== ROOT && !candidate.startsWith(ROOT + sep)) return null;
  try {
    const stats = statSync(candidate);
    return stats.isDirectory() ? join(candidate, 'index.html') : candidate;
  } catch {
    return null;
  }
}

function openBrowser(url) {
  const command = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  try {
    spawn(command, args, { stdio: 'ignore', detached: true }).unref();
  } catch {
    // No browser available. The URL is printed below.
  }
}

try {
  statSync(join(ROOT, 'index.html'));
} catch {
  console.error(`GLOSS build not found at ${ROOT}. Run "npm run build" first.`);
  process.exit(1);
}

const server = createServer((req, res) => {
  const file = resolvePath(req.url ?? '/');
  if (!file) {
    res.writeHead(404).end('Not found');
    return;
  }
  const type = MIME[extname(file)] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res);
});

server.listen(0, HOST, () => {
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const url = `http://${HOST}:${port}/`;
  console.log(`GLOSS is running at ${url}  (Ctrl+C to stop)`);
  if (!process.argv.includes('--no-open')) openBrowser(url);
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
