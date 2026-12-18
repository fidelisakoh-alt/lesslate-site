#!/usr/bin/env node
// Zero dependency build for lesslate.app.
//   node scripts/build.mjs               build and check everything
//   node scripts/build.mjs --self-test   check the checks themselves
//   node scripts/build.mjs --app-tokens /path/to/app/tokens.json   also compare src/tokens.json with the app
// Sources live in src/ and templates/. Output is written to the repo root and committed,
// because GitHub Pages publishes the root of main as it is. See docs/adding-a-page.md.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const json = p => JSON.parse(read(p));
const write = (p, text) => {
  mkdirSync(dirname(join(root, p)), { recursive: true });
  writeFileSync(join(root, p), text);
};
const list = dir => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)).sort() : []);

// ---------- small pure helpers ----------

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Replaces {{key}} from vars. An unknown key is an error, never an empty string. */
function fill(text, vars) {
  return text.replace(/\{\{([\w-]+)\}\}/g, (_, key) => {
    if (!(key in vars)) throw new Error(`Unknown {{${key}}}`);
    return vars[key];
  });
}

/** Visible text of an HTML fragment: no tags, scripts or entities left to trip the word checks. */
const textOf = html => html
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const words = text => text.toLowerCase().replace(/[^a-z0-9£ ]+/g, ' ').split(/\s+/).filter(Boolean);

function shingles(text, size) {
  const w = words(text);
  const set = new Set();
  for (let i = 0; i + size <= w.length; i++) set.add(w.slice(i, i + size).join(' '));
  return set;
}

const outFile = path => (path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1));

const longDate = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function attrs(tag) {
  const found = {};
  for (const [, name, , value] of tag.matchAll(/([\w-]+)(="([^"]*)")?/g)) found[name] = value ?? true;
  return found;
}

// ---------- checks (pure, used by the build and by --self-test) ----------

function checkMeta(pages) {
  const errors = [];
  const seen = { title: new Map(), description: new Map() };
  for (const page of pages) {
    const { path, title, description } = page.meta;
    if (!/^\/([a-z0-9-]+\/)*$/.test(path) && path !== '/404.html') errors.push(`${path}: path must be lower case, start and end with a slash`);
    if (!title || title.length < 30 || title.length > 60) errors.push(`${path}: title is ${title?.length ?? 0} characters, needs 30 to 60`);
    if (!description || description.length < 70 || description.length > 160) errors.push(`${path}: description is ${description?.length ?? 0} characters, needs 70 to 160`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(page.meta.lastmod ?? '')) errors.push(`${path}: lastmod must be a date or "release"`);
    for (const field of ['title', 'description']) {
      const other = seen[field].get(page.meta[field]);
      if (other) errors.push(`${path}: same ${field} as ${other}`);
      seen[field].set(page.meta[field], path);
    }
  }
  return errors;
}

/** Retired or misspelt names. Each exact sentence in allowed is exempt, once per page. */
function checkNaming(label, html, forbidden, allowed = []) {
  const text = allowed.reduce((t, sentence) => t.replace(sentence, ' '), textOf(html));
  const meta = [...html.matchAll(/\b(?:content|alt|aria-label|title)="([^"]*)"/g)].map(m => m[1]).join(' ');
  const errors = [];
  for (const { pattern, why } of forbidden) {
    const hit = new RegExp(`.{0,30}${pattern}.{0,30}`).exec(`${text} ${meta}`);
    if (hit) errors.push(`${label}: "${hit[0].trim()}". ${why}`);
  }
  return errors;
}

function checkStructure(label, html) {
  const errors = [];
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map(m => Number(m[1]));
  if (levels.filter(l => l === 1).length !== 1) errors.push(`${label}: needs exactly one h1`);
  levels.forEach((level, i) => {
    if (i && level > levels[i - 1] + 1) errors.push(`${label}: heading jumps from h${levels[i - 1]} to h${level}`);
  });
  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
    const a = attrs(img);
    if (a.alt === undefined || a.alt === true) errors.push(`${label}: image without alt: ${img.slice(0, 80)}`);
    if (!a.width || !a.height) errors.push(`${label}: image without width and height: ${img.slice(0, 80)}`);
  }
  // App screens follow the colour scheme: a picture without dark sources would show a light screen on a dark page.
  for (const [picture] of html.matchAll(/<picture>[\s\S]*?<\/picture>/g)) {
    if (!picture.includes('media="(prefers-color-scheme: dark)"')) errors.push(`${label}: picture without dark sources: ${picture.match(/<img\b[^>]*/)?.[0].slice(0, 80)}`);
  }
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  for (const id of new Set(ids.filter((value, i) => ids.indexOf(value) !== i))) errors.push(`${label}: id "${id}" is used more than once`);
  for (const landmark of ['<header', '<nav', '<main', '<footer']) {
    if (!html.includes(landmark)) errors.push(`${label}: missing ${landmark}>`);
  }
  return errors;
}

/** Thin and duplicate content rules for use-case pages (brief 2.4). */
function checkUseCase(data, bodyHtml, otherPages, rules) {
  const errors = [];
  const at = data.path;
  const text = textOf(bodyHtml);
  if (!data.need || data.need.split(' ').length < 6) errors.push(`${at}: "need" must say, in one sentence, the user need this page answers`);
  const count = words(text).length;
  if (count < rules.minWords) errors.push(`${at}: ${count} words, needs at least ${rules.minWords}`);
  const mine = shingles(text, rules.shingle);
  for (const other of otherPages) {
    const theirs = shingles(textOf(other.body), rules.shingle);
    const shared = [...mine].find(s => theirs.has(s));
    if (shared) errors.push(`${at}: repeats ${rules.shingle} words in a row from ${other.meta.path}: "${shared}"`);
    if (other.useCase && other.useCase.need === data.need) errors.push(`${at}: same need as ${other.meta.path}`);
  }
  const kinds = ['worked-example', 'screen', 'steps'];
  if (!kinds.includes(data.unique?.type) || !data.unique?.evidence) errors.push(`${at}: "unique" needs a type (${kinds.join(', ')}) and its evidence`);
  else if (!bodyHtml.includes(`data-unique="${data.unique.type}"`)) errors.push(`${at}: no element marked data-unique="${data.unique.type}" in the page`);
  if ((data.faq ?? []).length < 2) errors.push(`${at}: needs at least two FAQ questions of its own`);
  const links = new Set([...bodyHtml.matchAll(/href="(\/[^"#]*)/g)].map(m => m[1]).filter(href => href !== at));
  if (links.size < 2) errors.push(`${at}: needs links to at least two other pages`);
  if (!otherPages.some(other => other.body.includes(`href="${at}`))) errors.push(`${at}: no other page links to it`);
  for (const term of rules.bannedTerms) {
    if (new RegExp(term, 'i').test(text)) errors.push(`${at}: "${term}" is not allowed (no health or medical claims)`);
  }
  return errors;
}

// WCAG 2 contrast ratio between two opaque hex colours.
function contrast(a, b) {
  const lum = hex => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---------- self test ----------

if (process.argv.includes('--self-test')) {
  const page = (path, title, description) => ({ meta: { path, title, description, lastmod: '2026-01-01' } });
  const good = 'LessLate: a title that is long enough';
  const desc = 'A description that is comfortably long enough to pass the seventy character minimum.';
  assert.equal(checkMeta([page('/', good, desc)]).length, 0);
  assert.match(checkMeta([page('/', 'Too short', desc)])[0], /title is 9/);
  assert.match(checkMeta([page('/', good, desc), page('/a/', good, `${desc} More.`)])[0], /same title/);
  assert.match(checkMeta([page('/Bad', good, desc)])[0], /path must/);
  const forbidden = [{ pattern: '\\bPro\\b', why: '' }, { pattern: '\\bLess Late\\b', why: '' }];
  assert.equal(checkNaming('x', '<p>A product that helps you provide. LessLate Plus.</p>', forbidden).length, 0);
  assert.equal(checkNaming('x', '<p>Get LessLate Pro today.</p>', forbidden).length, 1);
  const allowed = ['LessLate Pro is renamed LessLate Plus.'];
  assert.equal(checkNaming('x', '<p>LessLate Pro is renamed LessLate Plus.</p>', forbidden, allowed).length, 0);
  assert.equal(checkNaming('x', '<p>LessLate Pro is renamed LessLate Plus. Buy Pro.</p>', forbidden, allowed).length, 1);
  assert.equal(checkNaming('x', '<p>LessLate Pro is renamed LessLate Plus.</p><p>LessLate Pro is renamed LessLate Plus.</p>', forbidden, allowed).length, 1);
  assert.equal(checkNaming('x', '<img alt="Less Late screen">', forbidden).length, 1);
  assert.equal(checkStructure('x', '<header><nav></nav></header><main><h1>a</h1><h3>b</h3><img src="a"></main><footer></footer>').length, 3);
  assert.match(checkStructure('x', '<header><nav></nav></header><main><h1 id="a">a</h1><p id="a"></p></main><footer></footer>')[0], /more than once/);
  assert.match(checkStructure('x', '<header><nav></nav></header><main><h1>a</h1><picture><source srcset="a"><img src="a" alt="a" width="1" height="1"></picture></main><footer></footer>')[0], /without dark sources/);
  assert.ok(Math.abs(contrast('#000000', '#FFFFFF') - 21) < 0.01);
  const rules = { minWords: 300, shingle: 12, bannedTerms: ['anxiety'] };
  const thin = checkUseCase({ path: '/t/', need: 'short' }, '<p>one two three</p>', [], rules);
  assert.ok(thin.some(e => /needs at least 300/.test(e)) && thin.some(e => /no other page links/.test(e)) && thin.some(e => /two FAQ/.test(e)));
  const copied = 'a b c d e f g h i j k l m';
  assert.ok(checkUseCase({ path: '/t/', need: 'x' }, `<p>${copied}</p>`, [{ meta: { path: '/o/' }, body: `<p>${copied}</p>` }], rules).some(e => /repeats 12 words/.test(e)));
  console.log('Self test passed.');
  process.exit(0);
}

// ---------- load ----------

const site = json('src/site.json');
const tokens = json('src/tokens.json');
const screens = existsSync(join(root, 'src/screens.json')) ? json('src/screens.json') : {};
const faq = existsSync(join(root, 'src/faq.json')) ? json('src/faq.json') : [];
const facts = { ...Object.fromEntries(Object.entries(site).filter(([, v]) => typeof v === 'string')), year: site.releaseDate.slice(0, 4) };
facts.brief = site.brief.map(line => fill(line, facts)).join(' ');
const errors = [];

function loadPage(file) {
  const source = read(file);
  const match = /^<!--\s*(\{[\s\S]*?\})\s*-->\n?([\s\S]*)$/.exec(source);
  if (!match) throw new Error(`${file}: must start with a JSON front matter comment`);
  return { file, meta: JSON.parse(match[1]), body: match[2] };
}

function loadUseCase(file) {
  const data = json(file);
  const template = read('templates/use-case.html');
  const sections = data.sections.map(s => `<section id="${s.id}">\n<h2>${s.heading}</h2>\n${s.html}\n</section>`).join('\n');
  const faqHtml = (data.faq ?? []).map(item => `<details>\n<summary>${esc(item.q)}</summary>\n<p>${esc(item.a)}</p>\n</details>`).join('\n');
  const related = (data.related ?? []).map(link => `<li><a href="${link.href}">${esc(link.label)}</a></li>`).join('\n');
  // Empty when a page has no cta, so reviewed pages can add the badge without changing other use-case HTML.
  const cta = data.cta
    ? `\n<section id="download">\n<p>${esc(data.cta)}</p>\n<a class="store-badge" href="{{appStoreUrl}}"><img src="/assets/app-store-badge.svg" alt="Download LessLate on the App Store" width="180" height="60" loading="lazy"></a>\n</section>`
    : '';
  const body = fill(template, { ...facts, eyebrow: esc(data.eyebrow), h1: data.h1, lede: esc(data.lede), sections, faq: faqHtml, related, cta, updated: '{{updated}}' });
  const meta = {
    path: data.path, title: data.title, description: data.description, lastmod: data.lastmod, breadcrumb: data.breadcrumb,
    llms: data.llms,
    // FAQPage for a use-case page is that page's own questions, not src/faq.json.
    schema: data.schema,
    // Rule 7: a use-case page stays out of search until Product Lead and Head of LessLate have reviewed it.
    robots: data.reviewed === true ? undefined : 'noindex, follow',
  };
  return { file, meta, body, useCase: data };
}

const pages = [
  ...list('src/pages').filter(f => f.endsWith('.html')).map(f => loadPage(`src/pages/${f}`)),
  ...list('src/use-cases').filter(f => f.endsWith('.json')).map(f => loadUseCase(`src/use-cases/${f}`)),
];
for (const page of pages) {
  for (const field of ['title', 'description', 'ogTitle', 'ogDescription']) {
    if (page.meta[field]) page.meta[field] = fill(page.meta[field], facts);
  }
  if (page.meta.lastmod === 'release') page.meta.lastmod = site.releaseDate;
  page.meta.robots ??= 'index, follow, max-image-preview:large';
  page.indexable = !page.meta.robots.includes('noindex');
  page.url = site.origin + page.meta.path;
}

// ---------- tokens.css ----------

function tokensCss() {
  const block = (group, mode) => Object.entries(group).map(([name, value]) => `--${name}: ${value[mode]};`).join(' ');
  const themed = { ...tokens.color, ...tokens.effect };
  const fixed = [
    ...Object.entries(tokens.font).map(([name, value]) => `--${name}: ${value};`),
    ...Object.entries(tokens.radius).map(([name, value]) => `--radius-${name}: ${value}px;`),
    ...Object.entries(tokens.space).map(([name, value]) => `--space-${value}: ${value}px;`),
  ].join(' ');
  const skies = mode => Object.entries(tokens.sky).map(([name, sky]) => `.sky-${name} { ${block(sky, mode)} }`).join('\n');
  // Each sky stop is also a root variable (--go-sky-warm), so one section can blend two skies.
  const stops = mode => Object.entries(tokens.sky).map(([name, sky]) => Object.entries(sky).map(([stop, value]) => `--${name}-${stop}: ${value[mode]};`).join(' ')).join(' ');
  return `/* GENERATED by scripts/build.mjs from src/tokens.json (Pearl v${tokens.version}) and src/screens.json. Do not edit. */
:root { color-scheme: light dark; ${block(themed, 'light')}
  ${fixed}
  ${stops('light')} }
${skies('light')}
${scenes('light')}
@media (prefers-color-scheme: dark) {
:root { ${block(themed, 'dark')} ${stops('dark')} }
${skies('dark')}
${scenes('dark')}
}
`;
}

/** Section text on a scene: this mode's labels, or the other mode's when the screen keeps light colours in dark
 * mode (a peach wallpaper), whichever passes WCAG AA (4.5) on both edge colours. Null if neither does. */
function sceneLabels(edges, mode) {
  for (const labels of [mode, mode === 'light' ? 'dark' : 'light']) {
    const text = ['label-primary', 'label-secondary'].map(name => tokens.color[name][labels]);
    if (text.every(t => [edges.top, edges.bottom].every(bg => contrast(t, bg) >= 4.5))) return labels;
  }
  return null;
}

/** One class per screen, .scene-now, whose gradient runs between the screen's own top and bottom edge colours. */
function scenes(mode) {
  return Object.entries(screens).map(([name, screen]) => {
    const edges = mode === 'light' ? screen.edges : screen.dark.edges;
    const labels = sceneLabels(edges, mode);
    if (!labels) { errors.push(`contrast: section text fails AA on the ${mode} scene-${name} gradient`); return ''; }
    const text = labels === mode ? '' : ` --label-primary: ${tokens.color['label-primary'][labels]}; --label-secondary: ${tokens.color['label-secondary'][labels]}; color: var(--label-primary);`;
    return `.scene-${name} { --scene-top: ${edges.top}; --scene-bottom: ${edges.bottom};${text} }`;
  }).join('\n');
}

function contrastTable() {
  const value = (name, mode) => (name.includes('.') ? tokens.sky[name.split('.')[0]][name.split('.')[1]][mode] : tokens.color[name][mode]);
  const rows = [];
  for (const pair of tokens.contrastPairs) {
    const ratios = ['light', 'dark'].map(mode => contrast(value(pair.text, mode), value(pair.bg, mode)));
    ratios.forEach((ratio, i) => {
      if (ratio < pair.min) errors.push(`contrast: ${pair.text} on ${pair.bg} is ${ratio.toFixed(2)} in ${['light', 'dark'][i]}, needs ${pair.min}`);
    });
    rows.push(`| ${pair.text} | ${pair.bg} | ${ratios[0].toFixed(2)} | ${ratios[1].toFixed(2)} | ${pair.min} |`);
  }
  // Section gradients: the lower ratio of the two text labels over the two edge colours, per mode.
  const sceneRows = Object.entries(screens).map(([name, screen]) => {
    const worst = mode => { const edges = mode === 'light' ? screen.edges : screen.dark.edges, labels = sceneLabels(edges, mode) ?? mode;
      return Math.min(...['label-primary', 'label-secondary'].flatMap(t => [edges.top, edges.bottom].map(bg => contrast(tokens.color[t][labels], bg)))); };
    return `| section text | scene-${name} | ${worst('light').toFixed(2)} | ${worst('dark').toFixed(2)} | 4.5 |`;
  });
  return `# Contrast table\n\nGenerated by \`scripts/build.mjs\` from \`src/tokens.json\` and the edge colours in \`src/screens.json\`. WCAG 2 ratios for every text and background pair the site uses. The build fails if any pair is under its minimum.\n\n| Text | Background | Light | Dark | Minimum |\n|---|---|---|---|---|\n${[...rows, ...sceneRows].join('\n')}\n`;
}

if (process.argv.includes('--app-tokens')) {
  const app = JSON.parse(readFileSync(process.argv[process.argv.indexOf('--app-tokens') + 1], 'utf8'));
  const css = Object.fromEntries(Object.values(app.color).map(c => [c.css.slice(2), c]));
  const same = (mine, theirs, what) => {
    for (const [mode, key] of [['light', 'any'], ['dark', 'dark']]) {
      if (theirs[key].alpha === 1 && mine[mode].toUpperCase() !== theirs[key].hex.toUpperCase()) errors.push(`tokens: ${what} ${mode} is ${mine[mode]}, the app has ${theirs[key].hex}`);
    }
  };
  for (const [name, value] of Object.entries(tokens.color)) same(value, css[name], name);
  const camel = name => name.replace(/-(\w)/g, (_, c) => c.toUpperCase());
  for (const [sky, stops] of Object.entries(tokens.sky)) for (const [name, value] of Object.entries(stops)) same(value, app.sky[sky][camel(name)], `${sky}.${name}`);
  if (app.version !== tokens.version) errors.push(`tokens: src/tokens.json is v${tokens.version}, the app is v${app.version}`);
  console.log(`Compared src/tokens.json with the app tokens v${app.version}.`);
}

// ---------- components used in page sources ----------

function screenSources(name, sizes) {
  const screen = screens[name];
  if (!screen) throw new Error(`Unknown screen "${name}". Add it with scripts/prepare-images.mjs.`);
  if (!screen.dark) throw new Error(`Screen "${name}" has no dark appearance version. Add one with scripts/prepare-images.mjs.`);
  const set = (ext, mode = '') => screen.widths.map(w => `/assets/screens/lesslate-${name}${mode}-${w}.${ext} ${w}w`).join(', ');
  return { screen, avif: set('avif'), webp: set('webp'), darkAvif: set('avif', '-dark'), darkWebp: set('webp', '-dark'), sizes };
}

/** <ll-screen name="now" alt="..." caption="..." class="..." sizes="..." eager></ll-screen>
 * Renders a <picture> whose first sources are the dark appearance files, chosen by prefers-color-scheme.
 * Dark and light files are the same pixel size (prepare-images refuses otherwise), so the swap cannot shift the layout. */
function renderScreen(tag) {
  const a = attrs(tag);
  if (!a.alt || a.alt === true || /screenshot/i.test(a.alt)) throw new Error(`ll-screen ${a.name}: alt must say what the screen shows`);
  const sizes = a.sizes || '(max-width: 640px) 72vw, 320px';
  const { screen, avif, webp, darkAvif, darkWebp } = screenSources(a.name, sizes);
  const loading = a.eager ? 'fetchpriority="high"' : 'loading="lazy"';
  const caption = a.caption ? `\n<figcaption>${a.caption}</figcaption>` : '';
  return `<figure class="screen${a.class ? ` ${a.class}` : ''}">
<picture>
<source media="(prefers-color-scheme: dark)" type="image/avif" srcset="${darkAvif}" sizes="${sizes}">
<source media="(prefers-color-scheme: dark)" type="image/webp" srcset="${darkWebp}" sizes="${sizes}">
<source type="image/avif" srcset="${avif}" sizes="${sizes}">
<source type="image/webp" srcset="${webp}" sizes="${sizes}">
<img src="/assets/screens/lesslate-${a.name}-${screen.widths[Math.min(1, screen.widths.length - 1)]}.webp" alt="${a.alt}" width="${screen.width}" height="${screen.height}" ${loading} decoding="async">
</picture>${caption}
</figure>`;
}

/** <ll-faq></ll-faq> renders every question. set="home" renders those marked home, group="plans" one group. open shows the answers. */
function renderFaq(tag) {
  const { set, group, open } = attrs(tag);
  const items = faq.filter(item => (!set || item[set]) && (!group || item.group === group));
  if (!items.length) throw new Error(`ll-faq: no questions match ${tag}`);
  return `<div class="faq-list">\n${items.map(item => `<details id="${item.id}"${open ? ' open' : ''}>\n<summary>${esc(fill(item.q, facts))}</summary>\n<p>${esc(fill(item.a, facts))}</p>\n</details>`).join('\n')}\n</div>`;
}

/** <ll-page-faq></ll-page-faq> renders the questions in this page's own front matter. */
function renderPageFaq(page) {
  const items = page.meta.faq ?? [];
  if (!items.length) throw new Error('ll-page-faq: add a faq array to this page\'s front matter');
  return `<div class="faq-list">\n${items.map(item => `<details>\n<summary>${esc(fill(item.q, facts))}</summary>\n<p>${esc(fill(item.a, facts))}</p>\n</details>`).join('\n')}\n</div>`;
}

function renderBody(page) {
  const vars = { ...facts, updated: longDate(page.meta.lastmod) };
  return fill(page.body, vars)
    .replace(/<ll-screen\b[^>]*><\/ll-screen>/g, renderScreen)
    .replace(/<ll-faq\b[^>]*><\/ll-faq>/g, renderFaq)
    .replace(/<ll-page-faq\s*><\/ll-page-faq>/g, () => renderPageFaq(page))
    .trim();
}

/** Use-case pages and ordinary pages with a faq array publish those questions. /faq/ keeps src/faq.json. */
function faqFor(page) {
  if (page.useCase?.faq?.length) return page.useCase.faq;
  if (page.meta.faq?.length) return page.meta.faq;
  return faq;
}

// ---------- head, structured data ----------

function structuredData(page) {
  const { origin } = site;
  const id = hash => `${origin}/#${hash}`;
  const graph = [
    { '@type': 'Organization', '@id': id('organization'), name: site.name, url: `${origin}/`, logo: { '@type': 'ImageObject', url: origin + site.icon, width: 512, height: 512 }, sameAs: [site.appStoreUrl], description: site.organizationDescription },
    { '@type': 'WebSite', '@id': id('website'), url: `${origin}/`, name: site.name, inLanguage: site.language, publisher: { '@id': id('organization') } },
    {
      '@type': 'WebPage', '@id': `${page.url}#webpage`, url: page.url, name: page.meta.title, description: page.meta.description,
      inLanguage: site.language, isPartOf: { '@id': id('website') }, about: { '@id': id('app') }, dateModified: page.meta.lastmod,
      ...(page.meta.breadcrumb ? { breadcrumb: { '@id': `${page.url}#breadcrumb` } } : {}),
    },
  ];
  if (page.meta.breadcrumb) {
    graph.push({
      '@type': 'BreadcrumbList', '@id': `${page.url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: page.meta.breadcrumb, item: page.url },
      ],
    });
  }
  const types = page.meta.schema ?? [];
  if (types.includes('MobileApplication')) {
    const offer = (name, price, billing) => ({
      '@type': 'Offer', name, price, priceCurrency: site.priceCurrency, eligibleRegion: 'GB', url: `${origin}/plus/`,
      ...(billing ? { priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: site.priceCurrency, billingDuration: billing } } : {}),
    });
    graph.push({
      '@type': 'MobileApplication', '@id': id('app'), name: site.name, url: `${origin}/`, description: site.appDescription,
      applicationCategory: 'ProductivityApplication', operatingSystem: `${site.ios} or later`, softwareVersion: site.softwareVersion,
      downloadUrl: site.appStoreUrl, sameAs: site.appStoreUrl, isAccessibleForFree: true, featureList: site.featureList, inLanguage: site.language, image: origin + site.icon,
      screenshot: site.appScreenshots.map(name => ({ '@type': 'ImageObject', url: `${origin}/assets/screens/lesslate-${name}-1320.webp`, width: screens[name].width, height: screens[name].height })),
      offers: [offer('LessLate Free', '0'), offer('LessLate Plus Monthly', site.priceMonthlyValue, 'P1M'), offer('LessLate Plus Annual', site.priceAnnualValue, 'P1Y')],
      publisher: { '@id': id('organization') },
    });
  }
  if (types.includes('WebApplication')) {
    graph.push({
      '@type': 'WebApplication', '@id': `${page.url}#calculator`, url: page.url,
      name: page.meta.breadcrumb || page.meta.title, description: page.meta.description,
      applicationCategory: 'UtilitiesApplication', operatingSystem: 'Web', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: site.priceCurrency },
      publisher: { '@id': id('organization') },
    });
  }
  if (types.includes('FAQPage')) {
    // Use-case pages and pages with their own faq array publish those questions. /faq/ keeps src/faq.json.
    const faqItems = faqFor(page);
    graph.push({
      '@type': 'FAQPage', '@id': `${page.url}#faq`,
      mainEntity: faqItems.map(item => ({ '@type': 'Question', name: fill(item.q, facts), acceptedAnswer: { '@type': 'Answer', text: fill(item.a, facts) } })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

function head(page) {
  const { meta } = page;
  const ld = structuredData(page);
  // GitHub Pages cannot send headers, so the policy is a meta tag and the inline JSON-LD is allowed by its hash.
  const hash = createHash('sha256').update(ld).digest('base64');
  const csp = `default-src 'self'; base-uri 'none'; connect-src 'self'; font-src 'self'; form-action 'none'; frame-src 'none'; img-src 'self' data:; object-src 'none'; script-src 'self' 'sha256-${hash}'; style-src 'self'; upgrade-insecure-requests`;
  const image = site.origin + (meta.ogImage ?? site.ogImage);
  const imageAlt = esc(meta.ogImageAlt ?? site.ogImageAlt);
  const title = esc(meta.title);
  const ogTitle = esc(meta.ogTitle ?? meta.title);
  const ogDescription = esc(meta.ogDescription ?? meta.description);
  const lines = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${csp}">`,
    '<meta name="referrer" content="strict-origin-when-cross-origin">',
    `<title>${title}</title>`,
    `<meta name="description" content="${esc(meta.description)}">`,
    `<meta name="robots" content="${meta.robots}">`,
    // The 404 has no canonical: it stands in for any missing URL.
    ...(meta.path === '/404.html' ? [] : [`<link rel="canonical" href="${page.url}">`]),
    '<meta name="color-scheme" content="light dark">',
    `<meta name="theme-color" content="${tokens.color['bg-ground'].light}" media="(prefers-color-scheme: light)">`,
    `<meta name="theme-color" content="${tokens.color['bg-ground'].dark}" media="(prefers-color-scheme: dark)">`,
    `<meta name="apple-itunes-app" content="app-id=${site.appStoreId}">`,
    '<link rel="icon" href="/favicon.png" type="image/png">',
    '<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">',
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${site.name}">`,
    `<meta property="og:locale" content="${site.locale}">`,
    `<meta property="og:title" content="${ogTitle}">`,
    `<meta property="og:description" content="${ogDescription}">`,
    `<meta property="og:url" content="${page.url}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${imageAlt}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${ogTitle}">`,
    `<meta name="twitter:description" content="${ogDescription}">`,
    `<meta name="twitter:image" content="${image}">`,
    `<meta name="twitter:image:alt" content="${imageAlt}">`,
    '<link rel="preload" href="/assets/fonts/nunito-latin-300-500.woff2" as="font" type="font/woff2" crossorigin>',
  ];
  if (meta.preloadScreen) {
    const sizes = meta.preloadSizes || '(max-width: 640px) 72vw, 320px';
    const { avif, darkAvif } = screenSources(meta.preloadScreen, sizes);
    lines.push(`<link rel="preload" as="image" type="image/avif" media="(prefers-color-scheme: light)" imagesrcset="${avif}" imagesizes="${sizes}" fetchpriority="high">`);
    lines.push(`<link rel="preload" as="image" type="image/avif" media="(prefers-color-scheme: dark)" imagesrcset="${darkAvif}" imagesizes="${sizes}" fetchpriority="high">`);
  }
  lines.push(
    '<link rel="stylesheet" href="/tokens.css">',
    '<link rel="stylesheet" href="/styles.css">',
    '<script src="/site.js" defer></script>',
    `<script type="application/ld+json">${ld}</script>`,
  );
  return lines.join('\n');
}

// ---------- render ----------

const byOrder = key => pages.filter(p => p.meta[key]).sort((a, b) => a.meta[key].order - b.meta[key].order);
const navLinks = key => byOrder(key).map(p => `<a href="${p.meta.path}">${esc(p.meta[key].label)}</a>`).join('\n');
const template = read('templates/base.html');

write('tokens.css', tokensCss());
write('docs/contrast.md', contrastTable());

for (const page of pages) {
  try {
    page.body = renderBody(page);
    page.html = fill(template, { ...facts, head: head(page), nav: navLinks('nav'), footerNav: navLinks('footer'), main: page.body });
  } catch (error) {
    throw new Error(`${page.file}: ${error.message}`);
  }
}

// ---------- site wide checks ----------

errors.push(...checkMeta(pages));
for (const page of pages) {
  const label = page.meta.path;
  errors.push(...checkNaming(label, page.html, site.naming.forbidden, site.naming.allowed), ...checkStructure(label, page.html));
  const allowedNoindex = label === '/404.html' || (page.useCase && page.useCase.reviewed !== true);
  if (/noindex/i.test(page.html) && !allowedNoindex) errors.push(`${label}: "noindex" is only allowed on the 404 and on use-case pages awaiting review`);
  if (page.useCase) errors.push(...checkUseCase(page.useCase, page.body, pages.filter(p => p !== page), site.useCase));
  if (page.meta.schema?.includes('FAQPage')) {
    const visible = textOf(page.body);
    const faqItems = faqFor(page);
    for (const item of faqItems) for (const part of [item.q, item.a]) {
      if (!visible.includes(textOf(esc(fill(part, facts))))) errors.push(`${label}: FAQ text in JSON-LD is not visible word for word: "${part.slice(0, 50)}"`);
    }
  }
}

// Component CSS may only use tokens.
const stylesheet = read('styles.css');
const literal = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i.exec(stylesheet.replace(/\/\*[\s\S]*?\*\//g, ''));
if (literal) errors.push(`styles.css: literal colour "${literal[0]}". Use a token from tokens.css.`);

// Every internal link, image and anchor must resolve.
const built = new Map(pages.map(page => [outFile(page.meta.path), page.html]));
for (const [file, html] of built) {
  const refs = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(m => m[1]);
  for (const [, set] of html.matchAll(/\b(?:srcset|imagesrcset)="([^"]+)"/g)) refs.push(...set.split(',').map(part => part.trim().split(' ')[0]));
  for (const ref of refs) {
    if (/^(https:|mailto:)/.test(ref)) continue;
    if (!ref.startsWith('/') && !ref.startsWith('#')) { errors.push(`/${file}: link "${ref}" must be root relative or https`); continue; }
    const [path, anchor] = ref.split('#');
    const target = path ? outFile(path.endsWith('/') || path.includes('.') ? path : `${path}/`) : file;
    const targetHtml = built.get(target);
    if (!targetHtml && !existsSync(join(root, target))) errors.push(`/${file}: "${ref}" does not exist`);
    if (anchor && targetHtml && !new RegExp(`\\bid="${anchor}"`).test(targetHtml)) errors.push(`/${file}: no id="${anchor}" in /${target}`);
  }
}

// First load budget: HTML, CSS, JS and the font, compressed, at most 150 KB.
const gz = text => gzipSync(text).length;
const shared = gz(tokensCss()) + gz(stylesheet) + gz(read('site.js')) + readFileSync(join(root, 'assets/fonts/nunito-latin-300-500.woff2')).length;
for (const [file, html] of built) {
  const total = shared + gz(html);
  if (total > 150_000) errors.push(`/${file}: first load is ${(total / 1000).toFixed(1)} KB compressed, budget is 150 KB`);
}

if (errors.length) {
  console.error(`Build failed with ${errors.length} problem${errors.length > 1 ? 's' : ''}:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

// ---------- write ----------

for (const [file, html] of built) write(file, html);

const indexable = pages.filter(p => p.indexable).sort((a, b) => a.meta.path.localeCompare(b.meta.path));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map(p => `<url><loc>${p.url}</loc><lastmod>${p.meta.lastmod}</lastmod></url>`).join('\n')}
</urlset>
`);

// llms.txt: a plain summary for answer engines. It only links pages that set "llms" and are indexable.
const llmsPages = indexable.filter(p => p.meta.llms).sort((a, b) => a.meta.llms.order - b.meta.llms.order);
if (llmsPages.length) {
  const sections = [...new Set(llmsPages.map(p => p.meta.llms.section))];
  const llms = `# ${site.name}

> ${fill(site.brief[0], facts)} ${fill(site.brief[1], facts)}

## In brief

${site.brief.map(line => `- ${fill(line, facts)}`).join('\n')}

${sections.map(section => `## ${section}\n\n${llmsPages.filter(p => p.meta.llms.section === section).map(p => `- [${p.meta.llms.label}](${p.url}): ${p.meta.llms.description}`).join('\n')}`).join('\n\n')}

## Download

- [LessLate on the App Store](${site.appStoreUrl}): The official listing. Free to download, iPhone only.

## Optional

- [Key facts and every FAQ answer in one file](${site.origin}/llms-full.txt): The same verified facts as plain text.
`;
  write('llms.txt', llms);
  const full = `# ${site.name}: key facts

Last updated ${longDate(site.releaseDate)}. Source: ${site.origin}/

## In brief

${facts.brief}

## Questions and answers

${faq.map(item => `### ${fill(item.q, facts)}\n\n${fill(item.a, facts)}`).join('\n\n')}
${indexable.filter(p => p.useCase?.faq?.length || p.meta.faq?.length).map(p => {
    const items = p.useCase?.faq?.length ? p.useCase.faq : p.meta.faq;
    const heading = p.useCase?.h1 ?? p.meta.breadcrumb ?? p.meta.title;
    return `\n## ${heading}\n\n${items.map(item => `### ${fill(item.q, facts)}\n\n${fill(item.a, facts)}`).join('\n\n')}`;
  }).join('\n')}

## Pages

${llmsPages.map(p => `- ${p.meta.llms.label}: ${p.url}`).join('\n')}
`;
  if (Buffer.byteLength(full) > 20_000) throw new Error('llms-full.txt is over 20 KB');
  for (const [name, text] of [['llms.txt', llms], ['llms-full.txt', full]]) {
    const bad = checkNaming(name, esc(text), site.naming.forbidden);
    if (bad.length) throw new Error(bad.join('\n'));
  }
  write('llms-full.txt', full);
}

console.log(`Built ${pages.length} pages: ${[...built.keys()].join(', ')}`);
console.log(`Sitemap: ${indexable.length} URLs. First load, largest page: ${(Math.max(...[...built.values()].map(gz)) + shared) / 1000} KB compressed.`);
