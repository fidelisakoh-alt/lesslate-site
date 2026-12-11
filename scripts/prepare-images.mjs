// Dev tool, not part of the build. Resizes real app captures and the approved
// App Store stills into the AVIF and WebP files the site serves, and writes src/screens.json for the build.
// Needs sharp (free, open source), installed anywhere:
//   SHARP=/path/to/node_modules/sharp node scripts/prepare-images.mjs /path/to/raw-captures /path/to/ll-share
// Captures are resized uniformly. The only crop is "set-card", an exact crop
// of one card, because the full Set capture came from a Debug build that shows
// developer buttons in its header.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const sharp = createRequire(import.meta.url)(process.env.SHARP || 'sharp');
// Usage: node scripts/prepare-images.mjs <captures folder or -> [stills folder]
// Only the folders you pass are processed; other entries keep their files and manifest rows.
const folders = { captures: process.argv[2] === '-' ? undefined : process.argv[2], stills: process.argv[3] };
if (!folders.captures && !folders.stills) throw new Error('Pass the folder of raw 1320x2868 captures, or - and the folder of approved App Store stills.');
const out = fileURLToPath(new URL('../assets/screens/', import.meta.url));
mkdirSync(out, { recursive: true });
const posterWidths = [440, 880];
const screens = {
  armed: { file: 'f-armed.png' },
  now: { file: 'f-now.png' },
  out: { file: 'f-out.png' },
  today: { file: 'f-today-2.png' },
  routines: { file: 'f-routines.png' },
  'set-card': { file: 'f-set-leaveby.png', crop: { left: 0, top: 690, width: 1320, height: 1040 } },
  // Approved 2.0.1 App Store stills, with their headlines baked in. Sources stay outside the repo.
  'poster-hero': { from: 'stills', file: 'large/01-hero.png', widths: posterWidths },
  'poster-out': { from: 'stills', file: 'large/02-out-the-door.png', widths: posterWidths },
  'poster-arrive': { from: 'stills', file: 'large/03-arrive-by.png', widths: posterWidths },
  'poster-ringing': { from: 'stills', file: 'large/04-keeps-ringing.png', widths: posterWidths },
  'poster-glance': { from: 'stills', file: 'large/05-at-a-glance.png', widths: posterWidths },
  'poster-routines': { from: 'stills', file: 'large/06-routines.png', widths: posterWidths },
  'poster-trips': { from: 'stills', file: 'large/07-saved-trips.png', widths: posterWidths },
  // The two cards from the approved search art, cropped below its baked headline.
  'art-cards': { from: 'stills', file: 'search.png', crop: { left: 840, top: 950, width: 2160, height: 880 }, widths: [800, 1600] },
};
const manifestUrl = new URL('../src/screens.json', import.meta.url);
const manifest = existsSync(manifestUrl) ? JSON.parse(readFileSync(manifestUrl, 'utf8')) : {};
for (const name of Object.keys(manifest)) if (!screens[name]) delete manifest[name];
let prepared = 0;
for (const [name, s] of Object.entries(screens)) {
  const folder = folders[s.from ?? 'captures'];
  if (!folder) continue;
  const src = `${folder}/${s.file}`;
  const widths = s.widths ?? [440, 880, 1320];
  let base = sharp(src);
  if (s.crop) base = base.extract(s.crop);
  const buffer = await base.png().toBuffer();
  const meta = await sharp(buffer).metadata();
  for (const w of widths) {
    await sharp(buffer).resize(w).avif({ quality: 62, effort: 6 }).toFile(`${out}lesslate-${name}-${w}.avif`);
    await sharp(buffer).resize(w).webp({ quality: 84, effort: 6 }).toFile(`${out}lesslate-${name}-${w}.webp`);
  }
  manifest[name] = {
    width: meta.width, height: meta.height, widths,
    source: s.file, sourceSha256: createHash('sha256').update(readFileSync(src)).digest('hex'),
    ...(s.crop ? { crop: s.crop } : {}),
  };
  prepared += 1;
}
writeFileSync(manifestUrl, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Prepared ${prepared} of ${Object.keys(screens).length} images.`);
