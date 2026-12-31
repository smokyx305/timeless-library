import { app, BrowserWindow, ipcMain } from 'electron';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { fileURLToPath } from 'node:url';

const VOICES = ['ar-SA-ZariyahNeural', 'ar-SA-HamedNeural'];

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
  await win.loadURL('http://localhost:3000');
});

app.on('window-all-closed', () => app.quit());
