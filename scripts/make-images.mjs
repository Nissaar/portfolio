// Renders public/og.png (1200x630 social preview) and public/apple-touch-icon.png (180x180)
// with Playwright. Run by hand after changing the name, role or colours: npm run images
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const resume = JSON.parse(readFileSync('data/resume.json', 'utf8'));
// Fonts inlined as data: URLs (a page made with setContent cannot load file:// URLs).
const font = (pkg, file) =>
  `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${pkg}/files/${file}`).toString('base64')}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const words = resume.name.split(' ');
const half = Math.ceil(words.length / 2);

const css = `
@font-face { font-family: B; src: url(${font('bricolage-grotesque', 'bricolage-grotesque-latin-wght-normal.woff2')}); font-weight: 200 800; }
@font-face { font-family: M; src: url(${font('jetbrains-mono', 'jetbrains-mono-latin-wght-normal.woff2')}); font-weight: 100 800; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: #07090d; color: #e8eef4; font-family: B; overflow: hidden; position: relative; }
.grid { position: absolute; inset: 0; background-image: linear-gradient(rgb(255 255 255 / .05) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / .05) 1px, transparent 1px); background-size: 48px 48px; mask-image: radial-gradient(ellipse 80% 80% at 30% 20%, #000 30%, transparent 85%); }
.g1 { position: absolute; width: 700px; height: 700px; left: -250px; top: -300px; background: radial-gradient(circle, rgb(45 226 198 / .28), transparent 65%); }
.g2 { position: absolute; width: 700px; height: 700px; right: -260px; bottom: -340px; background: radial-gradient(circle, rgb(255 122 89 / .25), transparent 65%); }
.wrap { position: absolute; inset: 72px 80px; display: flex; flex-direction: column; }
.top { display: flex; align-items: center; gap: 16px; font-family: M; font-size: 26px; font-weight: 600; }
.mark { width: 54px; height: 54px; border-radius: 15px; background: linear-gradient(135deg, #2de2c6, #ff7a59); color: #061412; display: grid; place-items: center; font-size: 22px; font-weight: 800; }
.dot { color: #2de2c6; }
h1 { margin-top: 64px; font-size: 92px; line-height: 1; letter-spacing: -0.045em; font-weight: 800; }
h1 span { display: block; }
.grad { background: linear-gradient(100deg, #2de2c6 10%, #ff7a59 95%); -webkit-background-clip: text; color: transparent; padding-bottom: 6px; }
.role { margin-top: auto; font-family: M; font-size: 28px; color: #9fb0c0; }
.role b { color: #2de2c6; font-weight: 600; }
.chips { position: absolute; right: 80px; top: 76px; font-family: M; font-size: 20px; color: #66727f; }
`;
const og = `<html><head><style>${css}</style></head><body><div class="grid"></div><div class="g1"></div><div class="g2"></div>
<div class="wrap"><div class="top"><div class="mark">mg</div><span>mgopee<span class="dot">.me</span></span></div>
<h1><span>${esc(words.slice(0, half).join(' '))}</span><span class="grad">${esc(words.slice(half).join(' '))}</span></h1>
<p class="role"><b>&gt;</b> ${esc(resume.tagline)} · Mauritius</p></div>
<div class="chips">kubernetes · terraform · sre</div></body></html>`;

const icon = `<html><head><style>${css} body { width: 180px; height: 180px; background: linear-gradient(135deg, #2de2c6, #ff7a59); display: grid; place-items: center; }
.i { font-family: M; font-size: 76px; font-weight: 800; color: #061412; letter-spacing: -4px; }</style></head><body><div class="i">mg</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(og, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/og.png' });
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(icon, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/apple-touch-icon.png' });
await browser.close();
console.log('wrote public/og.png and public/apple-touch-icon.png');
