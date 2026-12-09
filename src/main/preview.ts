/**
 * SkillFloor HQ: see what the workers made.
 *
 * - `openPreview(root, rel)` serves the project folder `root` on 127.0.0.1 (this
 *   computer only, a random free port) and opens a small window on `rel`, with a
 *   refresh button and "Open in browser". Only GET, only files inside `root`
 *   (through `safeResolve`, which refuses `..` and links that leave it).
 * - `runFile(root, rel)` runs one Python or JavaScript file the person chose, in
 *   `root`, for at most 20 seconds, and returns what it printed.
 */
import { BrowserWindow, shell } from 'electron';
import { createServer, type Server } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, relative, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { safeResolve } from './fs';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2'
};

/** One server per project folder, kept while the app runs. */
const servers = new Map<string, { server: Server; port: number }>();

function serve(root: string): Promise<number> {
  const have = servers.get(root);
  if (have) return Promise.resolve(have.port);
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      void (async () => {
        if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
        let rel = decodeURIComponent((req.url ?? '/').split('?')[0]).replace(/^\/+/, '');
        if (rel === '' || rel.endsWith('/')) rel += 'index.html';
        const abs = await safeResolve(root, rel);
        let st;
        try { st = abs ? statSync(abs) : null; } catch { st = null; }
        if (abs && st?.isDirectory()) { res.writeHead(302, { Location: `/${rel}/` }).end(); return; }
        if (!abs || !st?.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }
        res.writeHead(200, {
          'Content-Type': TYPES[extname(abs).toLowerCase()] ?? 'application/octet-stream',
          'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
        });
        if (req.method === 'HEAD') { res.end(); return; }
        createReadStream(abs).pipe(res);
      })().catch(() => { try { res.writeHead(500).end(); } catch { /* already sent */ } });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      servers.set(root, { server, port });
      resolve(port);
    });
  });
}

/** The little window around the page: address, refresh, open in browser. */
function frameHtml(url: string): string {
  const u = url.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
  return `<!doctype html><meta charset="utf-8"><title>Preview</title>
<style>html,body{margin:0;height:100%;font-family:"Segoe UI",sans-serif}body{display:flex;flex-direction:column}
.bar{display:flex;gap:8px;align-items:center;padding:7px 10px;background:#EEF4EF;border-bottom:1px solid #C5D7C9;font-size:13px}
.dot{width:10px;height:10px;border-radius:50%;background:#4CAF6A}.url{flex:1;background:#fff;border:1px solid #C5D7C9;border-radius:5px;padding:3px 8px;color:#3E5A47;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
button,a.b{font:600 12px "Segoe UI";border:2px solid #5E8C6A;color:#2F5B3B;background:#fff;border-radius:6px;padding:3px 9px;cursor:pointer;text-decoration:none}
iframe{flex:1;border:0;width:100%;background:#fff}</style>
<div class="bar"><span class="dot"></span><span class="url">${u}</span>
<button onclick="document.querySelector('iframe').src='${u}'">↻ Refresh</button>
<a class="b" href="${u}" target="_blank">Open in browser</a></div>
<iframe src="${u}"></iframe>`;
}

/** Serve `root` and open a preview window on `rel` (a file inside it). */
export async function openPreview(root: string, rel: string): Promise<{ ok: boolean; url?: string; error?: string }> {
  const abs = await safeResolve(root, rel);
  if (!abs) return { ok: false, error: 'That file is not inside the project folder.' };
  const port = await serve(root);
  const path = relative(root, abs).split(sep).map(encodeURIComponent).join('/');
  const url = `http://127.0.0.1:${port}/${path}`;
  const win = new BrowserWindow({
    width: 1000, height: 720, title: `Preview · ${rel}`, autoHideMenuBar: true,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
  });
  // "Open in browser", and any link the page opens in a new window, go to the
  // person's own browser; only this preview's own address is allowed.
  win.webContents.setWindowOpenHandler(({ url: to }) => {
    if (to.startsWith(`http://127.0.0.1:${port}/`)) void shell.openExternal(to);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(frameHtml(url))}`);
  return { ok: true, url };
}

/** Run one .py or .js file in its project folder, up to 20 s, and return its output. */
export async function runFile(root: string, rel: string): Promise<{ ok: boolean; output: string; code?: number | null }> {
  const abs = await safeResolve(root, rel);
  if (!abs) return { ok: false, output: 'That file is not inside the project folder.' };
  const ext = extname(abs).toLowerCase();
  const cmd = ext === '.py' ? 'python' : ext === '.js' || ext === '.mjs' ? 'node' : null;
  if (!cmd) return { ok: false, output: 'Only Python (.py) and JavaScript (.js) files can be run here.' };
  return new Promise((resolve) => {
    let out = '';
    const child = spawn(cmd, [abs], { cwd: root, windowsHide: true, shell: false });
    const add = (b: Buffer) => { if (out.length < 20_000) out += b.toString('utf8'); };
    child.stdout.on('data', add);
    child.stderr.on('data', add);
    const timer = setTimeout(() => { out += '\n(stopped after 20 seconds)'; child.kill(); }, 20_000);
    child.on('error', (e) => { clearTimeout(timer); resolve({ ok: false, output: `Could not start ${cmd}: ${e.message}` }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ ok: code === 0, output: out.trim() || '(no output)', code }); });
  });
}
