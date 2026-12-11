// Cross-browser page check for İP-38 (CLAUDE.md "Done": Chrome and one more browser; KAPSAM § 2 platform: Chrome,
// Firefox, Safari, Edge). Opens every page of the web app in mock mode (no server, no sign-in: `?mockRole=`) in
// Firefox, Edge and WebKit (Safari's engine; real Safari needs a Mac), and for each page records: console errors,
// sideways scroll at 375 px, where the first Tab goes, and a screenshot at 375 and 1280 px.
// Usage: start the web dev server in mock mode (web/: $env:VITE_API_MOCK='1'; npm run dev), then `node check.mjs
// [firefox|msedge|webkit …]`. Output: cikti/<browser>/*.png and cikti/report.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';

const BASE = process.env.WEB_URL ?? 'http://localhost:5173';

// Every page: [address, role, short name]. Roles: none (signed out), user, expert, admin.
const PAGES = [
  ['/tanitim', 'none', 'landing'], ['/yasal', 'none', 'legal'], ['/giris', 'none', 'sign-in'], ['/kayit', 'none', 'sign-up'],
  ['/sifremi-unuttum', 'none', 'reset'],
  ['/', 'user', 'today'], ['/plan', 'user', 'plan'], ['/ilerleme', 'user', 'progress'], ['/anket', 'user', 'survey'],
  ['/egzersiz/7049', 'user', 'exercise'], ['/profil', 'user', 'profile'], ['/profil/ayarlar', 'user', 'settings'],
  ['/profil/verilerim', 'user', 'my-data'], ['/kullanilabilirlik-anketi', 'user', 'sus'],
  ['/panel/planlar', 'expert', 'panel-plans'], ['/panel/egzersizler', 'expert', 'panel-exercises'],
  ['/panel/egzersizler/12', 'expert', 'panel-exercise'], ['/panel/egzersizler/yeni', 'expert', 'panel-exercise-new'],
  ['/panel/klinik-kurallar', 'expert', 'panel-rules'], ['/panel/ayarlar', 'expert', 'panel-settings'],
  ['/panel/genel-bakis', 'admin', 'admin-overview'], ['/panel/kullanicilar', 'admin', 'admin-users'],
  ['/panel/giris-kayitlari', 'admin', 'admin-logs'], ['/panel/istatistik', 'admin', 'admin-statistics'],
];

// Screenshots in the light theme at normal text; the other themes at the largest text step are checked for errors
// and sideways scroll on the phone width only (that is where they break)
const LOOKS = [
  { theme: 'light', text: 100, width: 375, shot: true },
  { theme: 'light', text: 100, width: 1280, shot: true },
  { theme: 'dark', text: 130, width: 375, shot: false },
  { theme: 'hc', text: 130, width: 375, shot: false },
];

const BROWSERS = {
  firefox: () => firefox.launch(),
  webkit: () => webkit.launch(),
  msedge: () => chromium.launch({ channel: 'msedge' }),
};
const chosen = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(BROWSERS);

const report = {};
for (const name of chosen) {
  const browser = await BROWSERS[name]();
  mkdirSync(`cikti/${name}`, { recursive: true });
  report[name] = { version: browser.version(), pages: [] };
  for (const [path, role, short] of PAGES) {
    for (const look of LOOKS) {
      const context = await browser.newContext({ viewport: { width: look.width, height: 900 } });
      await context.addInitScript(({ theme, text }) => {
        try {
          window.localStorage.setItem('fizyoplan.theme', theme);
          window.localStorage.setItem('fizyoplan.text', String(text));
        } catch { /* private mode: defaults */ }
      }, look);
      const page = await context.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
      page.on('pageerror', (e) => errors.push(`pageerror: ${String(e.message).slice(0, 200)}`));
      const sep = path.includes('?') ? '&' : '?';
      await page.goto(`${BASE}${path}${sep}mockRole=${role}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500); // Firefox loads a route's code chunk later on the dev server
      const facts = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        theme: document.documentElement.dataset.theme,
        text: document.documentElement.dataset.text,
        h1: document.querySelector('h1')?.textContent?.trim() ?? null,
        video: (() => {
          const v = document.querySelector('video');
          return v ? { src: v.currentSrc || v.getAttribute('src'), ready: v.readyState, error: v.error?.code ?? null, mp4: v.canPlayType('video/mp4; codecs="avc1.42E01E"') } : null;
        })(),
      }));
      let firstTab = null;
      if (look.width === 1280 && look.theme === 'light') {
        await page.keyboard.press('Tab');
        firstTab = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const style = getComputedStyle(el);
          return { text: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40), outline: style.outlineStyle !== 'none' && style.outlineWidth !== '0px' };
        });
      }
      if (look.shot) await page.screenshot({ path: `cikti/${name}/${short}-${look.width}.png`, fullPage: false });
      report[name].pages.push({ path, role, look: `${look.theme}/${look.text}/${look.width}`, ...facts, firstTab, errors });
      await context.close();
    }
    process.stdout.write('.');
  }
  await browser.close();
  console.log(` ${name} ${report[name].version} done`);
}
writeFileSync('cikti/report.json', JSON.stringify(report, null, 2));

// Short summary: only what needs a look
for (const [name, r] of Object.entries(report)) {
  const bad = r.pages.filter((p) => p.errors.length || p.overflow > 1 || (p.firstTab === null && p.look === 'light/100/1280'));
  console.log(`\n${name} ${r.version}: ${r.pages.length} checks, ${bad.length} to look at`);
  for (const p of bad) console.log(`  ${p.path} [${p.look}] overflow ${p.overflow}px, errors ${p.errors.length}${p.errors[0] ? `: ${p.errors[0]}` : ''}${p.look === 'light/100/1280' && !p.firstTab ? ', first Tab on body' : ''}`);
  const videos = r.pages.filter((p) => p.video);
  for (const p of videos) console.log(`  video ${p.path} [${p.look}]: ready ${p.video.ready}, error ${p.video.error}, canPlay mp4 "${p.video.mp4}"`);
}
