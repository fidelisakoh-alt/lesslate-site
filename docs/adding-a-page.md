# Adding a page

The site is static. `node scripts/build.mjs` reads the sources below and writes the published HTML, `tokens.css`, `sitemap.xml`, `llms.txt` and `llms-full.txt` to the repo root. Commit the output with the source. There are no dependencies to install.

| Source | What it is |
|---|---|
| `src/site.json` | Facts used everywhere: App Store link, prices, minimum iOS, version, release date, retired names |
| `src/tokens.json` | Pearl colours, skies, radius and space, copied from the app's `tokens.json`. Generates `tokens.css` |
| `src/pages/*.html` | One file per page: a JSON front matter comment, then the page body |
| `src/faq.json` | Every FAQ question and answer. Feeds `/faq/`, the home page summary, `FAQPage` data and `llms-full.txt` |
| `src/use-cases/*.json` | One file per use-case page, rendered with `templates/use-case.html` |
| `src/screens.json` | Real app screens made by `scripts/prepare-images.mjs` |
| `templates/base.html` | The shared header, footer and shell |

## An ordinary page

Create `src/pages/<name>.html`:

```html
<!--
{
  "path": "/example/",
  "title": "Thirty to sixty characters, unique",
  "description": "Seventy to one hundred and sixty characters, unique, saying plainly what the page answers.",
  "lastmod": "2027-01-15",
  "breadcrumb": "Example"
}
-->
<section class="document-hero sky sky-plan">...</section>
```

Optional front matter: `nav` and `footer` (`{ "label", "order" }`) add the page to the menus, `llms` (`{ "section", "label", "order", "description" }`) adds it to `llms.txt`, `schema` adds `MobileApplication`, `WebApplication` or `FAQPage` data, `faq` (an array of `{ "q", "a" }`) is that page's own questions, `ogImage` and `ogImageAlt` give the page its own social image, `ogTitle` and `ogDescription` override the social text, `preloadScreen` preloads a hero screen, `robots` overrides the default. A page with `faq` publishes those questions in `FAQPage` data and in `llms-full.txt`. `/faq/` leaves `faq` unset and keeps the shared list in `src/faq.json`.

The head, canonical URL, Open Graph and Twitter tags, JSON-LD, its Content Security Policy hash, the menus and the sitemap all come from that file. Nothing else needs editing.

In the body you can use:

- `{{ios}}`, `{{priceMonthly}}`, `{{priceAnnual}}`, `{{appStoreUrl}}`, `{{updated}}` and any other string in `src/site.json`.
- `<ll-screen name="now" alt="What the screen shows" caption="Optional"></ll-screen>` for a real app screen. A whole screen shows as a phone in a CSS frame. Add `eager` for the first image on a page, `class="crop"` for a cropped card or detail and `class="crop wide"` for a wide one.
- `class="scene scene-<name>"` on a section gives it a gradient between that screen's top and bottom edge colours, in light and dark, with text colours the build has checked for AA.
- `<ll-faq></ll-faq>` for the shared FAQ list. `set="home"` shows the home subset, `group="plans"` shows one group and `open` shows the answers.
- `<ll-page-faq></ll-page-faq>` for the questions in this page's `faq` array. The build checks that each question and answer appears in the page word for word.

`lastmod` is the day the page's content really changed, not the build date. Use `"release"` for pages that change with an app release; it reads `releaseDate` from `src/site.json`.

## A use-case page

Copy `src/use-cases/weekly-routine.json`. The build refuses the page unless all of these are true:

1. `need` states, in one sentence, a user need no other page answers.
2. At least 300 words written for this page, and no 12 words in a row shared with any other page.
3. One element tied to the real product, declared in `unique` (`worked-example`, `screen` or `steps`, with its evidence) and marked in the page with `data-unique="<type>"`.
4. At least two FAQ questions of its own, answered from verified facts.
5. Links to at least two other pages, and a link to it from at least one other page.
6. No health or medical terms (the list is in `src/site.json`). ADHD is allowed on these pages; Fidelis approved that on 16 December 2026. The other terms stay banned. No location or keyword swap pages and no unsourced competitor claims; those are for the reviewer to judge.
7. It is published with `noindex` and left out of the sitemap and `llms.txt` until Product Lead and the Head of LessLate have reviewed it. Then set `"reviewed": true`.

Optional fields follow the ordinary page: `llms` adds an indexable, reviewed page to `llms.txt` and `llms-full.txt`, and `schema` can include `FAQPage`. That `FAQPage` data is built from the page's own `faq` list, not from `src/faq.json`. `cta` is one sentence above the App Store badge.

Record every product claim on the page in `docs/claims.md` with its source.

## New screens

Only real, clean app captures (no text added), never mock-ups, App Store stills or stock. Capture each screen twice in the Simulator, in light and in dark appearance, with the same state, data and framing, and save both under the same file name in two folders. Add the entry to the list in `scripts/prepare-images.mjs` (with a `crop`, and a `darkCrop` if the dark screen sits differently) and run it. It needs `sharp`, which is free and is not needed for the normal build:

```sh
SHARP=/path/to/node_modules/sharp node scripts/prepare-images.mjs /path/to/light /path/to/dark
```

The script writes AVIF and WebP at 440, 880 and 1320 px for both modes, samples each screen's top and bottom edge colours, and rewrites `src/screens.json` with every entry in its list. It refuses a pair whose sizes differ. The source PNGs stay outside the repo; only the optimised files are committed.

`<ll-screen>` renders one `<picture>`: dark sources with `media="(prefers-color-scheme: dark)"` first, light sources after, one `width` and `height` for both, so switching themes moves nothing. The site has no theme switch of its own, so the system setting is the only thing the pictures follow.

## What the build checks

Title and description length and uniqueness, canonical paths, one `h1` and ordered headings, image `alt`, `width` and `height`, dark sources on every picture, repeated ids, every internal link and anchor, retired or misspelt names (`Less Late`, `LessLate+`, and the old subscription name outside the two exact sentences in `naming.allowed`), em dashes, stray `noindex`, FAQ data matching the visible text, literal colours in `styles.css`, text contrast for every token pair (written to `docs/contrast.md`), the 150 KB first load budget and the use-case rules. It stops with a list of problems if any fail. `node scripts/build.mjs --self-test` checks the checks.

To confirm the colours still match the app: `node scripts/build.mjs --app-tokens /path/to/app/docs/rebrand/specs/tokens/tokens.json`.
