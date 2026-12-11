// Dev tool, not part of the build. Turns real 1320 x 2868 app captures, light and dark, into the AVIF and WebP
// files the site serves, and writes src/screens.json for the build. Sources stay outside the repo.
// Needs sharp (free, open source), installed anywhere:
//   SHARP=/path/to/node_modules/sharp node scripts/prepare-images.mjs /path/to/light-captures /path/to/dark-captures
// Each entry is shown either whole, as a phone, or as an exact crop of one card or detail. Nothing is repainted
// and no text is added: the words around a picture are live page text.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const sharp = createRequire(import.meta.url)(process.env.SHARP || 'sharp');
const [light, dark] = process.argv.slice(2);
if (!light || !dark) throw new Error('Pass the folder of light captures and the folder of dark captures.');
const out = fileURLToPath(new URL('../assets/screens/', import.meta.url));
mkdirSync(out, { recursive: true });

// file: the capture's name in both folders. crop: in capture pixels; darkCrop when the dark screen sits differently.
const screens = {
  armed: { file: 'f-armed.png' },
  now: { file: 'f-now.png' },
  home: { file: 'f-home-peach.png' },
  lock: { file: 'f-lock-peach.png' },
  routines: { file: 'f-routines.png' },
  // The Debug build shows developer buttons in the Set header, so the Set screen is only ever shown as this card.
  'set-card': { file: 'f-set-leaveby.png', crop: { left: 0, top: 690, width: 1320, height: 1040 }, darkCrop: { left: 0, top: 586, width: 1320, height: 1040 } },
  'now-card': { file: 'f-now.png', crop: { left: 0, top: 500, width: 1320, height: 1200 } },
  'moving-card': { file: 'f-keepmoving-28.png', crop: { left: 0, top: 500, width: 1320, height: 860 } },
  'out-map': { file: 'f-out.png', crop: { left: 0, top: 340, width: 1320, height: 1040 } },
  'trips-card': { file: 'f-savedtrips-plus-statusbar.png', crop: { left: 0, top: 440, width: 1320, height: 1260 } },
};
const widths = [440, 880, 1320];

// The screen's own edge colours, for the section around it: the median of the top and bottom 2% of rows,
// so status bar text and the home indicator do not tint it.
async function edges(src) {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const band = (y0, y1) => {
    const ch = [[], [], []];
    for (let y = y0; y < y1; y++) for (let x = 0; x < info.width; x += 4) for (let c = 0; c < 3; c++) ch[c].push(data[(y * info.width + x) * 3 + c]);
    return '#' + ch.map(v => v.sort((a, b) => a - b)[v.length >> 1].toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  const h = info.height, edge = Math.round(h * 0.02);
  return { top: band(0, edge), bottom: band(h - edge, h) };
}

async function prepare(name, src, crop, suffix) {
  let base = sharp(src);
  if (crop) base = base.extract(crop);
  const buffer = await base.png().toBuffer();
  const meta = await sharp(buffer).metadata();
  for (const w of widths) {
    await sharp(buffer).resize(w).avif({ quality: 62, effort: 6 }).toFile(`${out}lesslate-${name}${suffix}-${w}.avif`);
    await sharp(buffer).resize(w).webp({ quality: 84, effort: 6 }).toFile(`${out}lesslate-${name}${suffix}-${w}.webp`);
  }
  return { width: meta.width, height: meta.height, widths, sourceSha256: createHash('sha256').update(readFileSync(src)).digest('hex'), edges: await edges(src) };
}

const manifest = {};
for (const [name, s] of Object.entries(screens)) {
  const l = await prepare(name, `${light}/${s.file}`, s.crop, '');
  const d = await prepare(name, `${dark}/${s.file}`, s.darkCrop ?? s.crop, '-dark');
  // Same pixel size in both modes, or the page would shift when the colour scheme changes.
  if (l.width !== d.width || l.height !== d.height) throw new Error(`${name}: dark is ${d.width}x${d.height}, light is ${l.width}x${l.height}`);
  manifest[name] = {
    width: l.width, height: l.height, widths: l.widths, source: s.file,
    ...(s.crop ? { crop: s.crop } : {}), sourceSha256: l.sourceSha256, edges: l.edges,
    dark: { ...(s.darkCrop ? { crop: s.darkCrop } : {}), sourceSha256: d.sourceSha256, edges: d.edges },
  };
}
writeFileSync(new URL('../src/screens.json', import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Prepared ${Object.keys(manifest).length} screens, light and dark.`);
