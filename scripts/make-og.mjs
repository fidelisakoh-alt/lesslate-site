// Dev tool, not part of the build. Draws the 1200x630 social image in Pearl
// from the site's own tokens, font and D5 lockup, using a local Chrome.
// Needs playwright-core (free, open source), installed anywhere, and the site served locally:
//   python3 -m http.server 8990 --bind 127.0.0.1
//   PLAYWRIGHT=/path/to/node_modules/playwright-core node scripts/make-og.mjs http://127.0.0.1:8990 [out.png] [numeral] [label] [line]
// A page can use its own image by setting "ogImage" and "ogImageAlt" in its front matter.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core');
const [base, out = fileURLToPath(new URL('../assets/lesslate-social-preview.png', import.meta.url)), numeral = '08:30', label = 'Leave by', line = 'Leave on time. For real.'] = process.argv.slice(2);
if (!base) throw new Error('Pass the local address the site is served at.');
const html = `<!DOCTYPE html><html><head><base href="${base}/"><link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="/styles.css">
<style>
body { width: 1200px; height: 630px; overflow: hidden; }
.og { position: relative; width: 1200px; height: 630px; padding: 64px 72px; }
.og img { display: block; height: 44px; width: auto; }
.og .tile-label { margin: 84px 0 8px; font-size: 28px; }
.og .numeral { font-size: 232px; line-height: 0.86; }
.og .line { position: absolute; left: 72px; bottom: 60px; margin: 0; font: 300 44px/1 var(--font-numeral); letter-spacing: -0.025em; }
.og .site { position: absolute; right: 72px; bottom: 64px; margin: 0; font-size: 24px; color: var(--label-secondary); }
</style></head><body><div class="og sky sky-plan">
<img src="/assets/brand/lockup-light.svg" alt="">
<p class="tile-label">${label}</p><p class="numeral">${numeral}</p>
<p class="line">${line}</p><p class="site">lesslate.app</p>
</div></body></html>`;
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
// Served from a made-up path on the same origin so the font and stylesheets load and no page policy applies.
await page.route(`${base}/__og`, route => route.fulfill({ contentType: 'text/html', body: html }));
await page.goto(`${base}/__og`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out });
await browser.close();
console.log(`Wrote ${out}`);
