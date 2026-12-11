// Dev tool, not part of the build. Resizes real app captures into the AVIF and
// WebP files the site serves, and writes src/screens.json for the build.
// Needs sharp (free, open source), installed anywhere:
//   SHARP=/path/to/node_modules/sharp node scripts/prepare-images.mjs /path/to/raw-captures
// Captures are resized uniformly. The only crop is "set-card", an exact crop
// of one card, because the full Set capture came from a Debug build that shows
// developer buttons in its header.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const sharp = createRequire(import.meta.url)(process.env.SHARP || 'sharp');
const raw = process.argv[2];
if (!raw) throw new Error('Pass the folder of raw 1320x2868 captures.');
const out = fileURLToPath(new URL('../assets/screens/', import.meta.url));
mkdirSync(out, { recursive: true });
const screens = {
  armed: { file: 'f-armed.png' },
  lock: { file: 'f-lock-peach.png' },
  home: { file: 'f-home-peach.png' },
  now: { file: 'f-now.png' },
  moving: { file: 'f-keepmoving-28.png' },
  out: { file: 'f-out.png' },
  today: { file: 'f-today-2.png' },
  routines: { file: 'f-routines.png' },
  arrive: { file: 'f-confirm-destination-statusbar.png' },
  saved: { file: 'f-savedtrips-plus-statusbar.png' },
  'set-card': { file: 'f-set-leaveby.png', crop: { left: 0, top: 690, width: 1320, height: 1040 } },
};
const widths = [440, 880, 1320];
const manifest = {};
for (const [name, s] of Object.entries(screens)) {
  const src = `${raw}/${s.file}`;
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
}
writeFileSync(new URL('../src/screens.json', import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Prepared ${Object.keys(manifest).length} screens.`);
