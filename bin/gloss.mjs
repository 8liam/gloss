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
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

function resolvePath(urlPath) {
  try {
    const decoded = decodeURIComponent(urlPath.split('?')[0] ?? '/');
    const candidate = normalize(join(ROOT, decoded));
    if (candidate !== ROOT && !candidate.startsWith(ROOT + sep)) return null;
    const file = statSync(candidate).isDirectory() ? join(candidate, 'index.html') : candidate;
    return statSync(file).isFile() ? file : null;
  } catch {
    return null;
  }
}

function openBrowser(url) {
  const command = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  try {
    const child = spawn(command, args, { stdio: 'ignore', detached: true });
    child.on('error', () => {});
    child.unref();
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

let port = 0;
const ALLOWED_HOSTS = () => new Set([`${HOST}:${port}`, `localhost:${port}`]);

const server = createServer((req, res) => {
  // Reject DNS-rebinding requests that arrive under another hostname.
  if (!ALLOWED_HOSTS().has(req.headers.host ?? '')) {
    res.writeHead(403).end('Forbidden');
    return;
  }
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
  port = typeof address === 'object' && address ? address.port : 0;
  const url = `http://${HOST}:${port}/`;
  console.log(`GLOSS is running at ${url}  (Ctrl+C to stop)`);
  if (!process.argv.includes('--no-open')) openBrowser(url);
});

function shutdown() {
  server.closeAllConnections();
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
