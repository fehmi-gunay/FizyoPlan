// Renders one exercise to an MP4: node render.mjs <slug> [model path]. Opens sahne3d.html in the local Chrome
// (puppeteer-core, no download), draws every frame at 30 fps with window.renderAt(t) and pipes the PNG frames to
// ffmpeg (H.264, yuv420p, faststart: plays in every browser incl. Safari). Output: cikti/<slug>.mp4.
// Needs the preview server (python sunucu.py 5191) running.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';

const FPS = 30;
const PORT = process.env.VIDEO_PORT ?? '5191';
const DEFAULT_MODEL = 'model/Superhero_Male_FullBody.gltf';
const slug = process.argv[2];
const model = process.argv[3] ?? DEFAULT_MODEL;
if (!slug) {
  console.error('Usage: node render.mjs <slug> [model path]');
  process.exit(1);
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ];
  const found = candidates.find((p) => p && existsSync(p));
  if (!found) throw new Error('Chrome not found: set CHROME_PATH');
  return found;
}

function findFfmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  const packages = join(process.env.LOCALAPPDATA ?? '', 'Microsoft/WinGet/Packages');
  if (existsSync(packages)) {
    const dir = readdirSync(packages).find((d) => d.startsWith('Gyan.FFmpeg'));
    if (dir) {
      const build = readdirSync(join(packages, dir)).find((d) => d.startsWith('ffmpeg-'));
      if (build) return join(packages, dir, build, 'bin', 'ffmpeg.exe');
    }
  }
  return 'ffmpeg'; // on the PATH
}

mkdirSync('cikti', { recursive: true });
const output = join('cikti', `${slug}.mp4`);
const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  const url = `http://127.0.0.1:${PORT}/sahne3d.html?durgun=1&egzersiz=${encodeURIComponent(slug)}&model=${encodeURI(model)}`;
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => typeof window.renderAt === 'function' && window.exerciseDuration > 0, { timeout: 60000 });
  const duration = await page.evaluate(() => window.exerciseDuration);
  const frames = Math.round(duration * FPS);

  const ffmpeg = spawn(findFfmpeg(), [
    '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-preset', 'slow', '-movflags', '+faststart', '-an',
    output,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((resolve, reject) => ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`)))));

  for (let i = 0; i < frames; i += 1) {
    const dataUrl = await page.evaluate((t) => {
      window.renderAt(t);
      return document.getElementById('frame').toDataURL('image/png');
    }, i / FPS);
    const png = Buffer.from(dataUrl.split(',')[1], 'base64');
    if (!ffmpeg.stdin.write(png)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
  }
  ffmpeg.stdin.end();
  await done;
  console.log(`${output}: ${frames} frames, ${duration} s`);
} finally {
  await browser.close();
}
