import { app, BrowserWindow, ipcMain } from 'electron';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const WEB = fileURLToPath(new URL('web', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };

const serve = () => new Promise((resolve, reject) => {
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      else if (!path.extname(p)) p += '.html';
      const file = path.join(WEB, p);
      if (!file.startsWith(WEB + path.sep)) throw new Error('outside');
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.on('error', reject);
  server.listen(38123, '127.0.0.1', resolve);
});

if (!app.requestSingleInstanceLock()) app.quit();
const VOICES = ['ar-SA-ZariyahNeural', 'ar-SA-HamedNeural', 'ar-AE-HamdanNeural', 'ar-EG-SalmaNeural', 'en-US-EmmaNeural', 'en-GB-RyanNeural', 'en-US-GuyNeural', 'en-US-JennyNeural'];

ipcMain.handle('tts', async (_event, text, voice) => {
  if (!VOICES.includes(voice)) throw new Error('unknown voice');
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const { audioStream } = await tts.toStream(safe);
  return new Promise((resolve, reject) => {
    const parts = [];
    const timer = setTimeout(() => reject(new Error('timeout')), 20000);
    audioStream.on('data', (part) => parts.push(part));
    audioStream.on('error', reject);
    audioStream.on('end', () => {
      clearTimeout(timer);
      parts.length ? resolve(Buffer.concat(parts)) : reject(new Error('no audio'));
    });
  });
});

app.whenReady().then(async () => {
  const preload = fileURLToPath(new URL('preload.cjs', import.meta.url));
  const win = new BrowserWindow({ width: 1280, height: 800, autoHideMenuBar: true, webPreferences: { preload } });
    await serve();
  await win.loadURL('http://127.0.0.1:38123');
});

app.on('window-all-closed', () => app.quit());
