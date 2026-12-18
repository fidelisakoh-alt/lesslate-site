# LessLate website

Static website for [lesslate.app](https://lesslate.app), published from the root of the `main` branch through GitHub Pages. `CNAME` and `.nojekyll` must stay.

## How it is built

Hand-written HTML, CSS and a little JavaScript. No framework, no package manager, no analytics, no cookies, no third party requests. A zero dependency Node script turns the sources into the published files:

```sh
node scripts/build.mjs              # build and check
node scripts/build.mjs --self-test  # check the checks
python3 -m http.server 8990 --bind 127.0.0.1   # preview at http://127.0.0.1:8990
```

The output (`index.html`, the page folders, `tokens.css`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `docs/contrast.md`) is committed, because Pages serves the repository as it is. Edit the sources in `src/` and `templates/`, never the output.

- [`docs/adding-a-page.md`](docs/adding-a-page.md): sources, page metadata, the use-case template and what the build checks.
- [`docs/claims.md`](docs/claims.md): every product claim and where it was verified.
- [`docs/seo.md`](docs/seo.md): crawlers allowed, structured data in place, search console steps.
- [`docs/release-day.md`](docs/release-day.md): the checklist for publishing a release.
- [`docs/contrast.md`](docs/contrast.md): generated text contrast table.

## Pages

| URL | Source | Notes |
|---|---|---|
| `/` | `src/pages/home.html` | Product overview, the journey from plan to out, plans, FAQ summary |
| `/how-it-works/` | `src/pages/how-it-works.html` | Departure check, Arrive by, trips and routines, limits |
| `/plus/` | `src/pages/plus.html` | Free and Plus comparison, UK prices |
| `/faq/` | `src/pages/faq.html`, `src/faq.json` | Questions and answers, with `FAQPage` data |
| `/support/` | `src/pages/support.html` | How-to steps and the support contact |
| `/privacy/` | `src/pages/privacy.html` | Linked from the App Store listing. Legal text: change with care |
| `/subscriptions/` | `src/pages/subscriptions.html` | Linked from the App Store listing. Legal text: change with care |
| `/weekly-routine/` | `src/use-cases/weekly-routine.json` | Pilot use-case page, `noindex` until reviewed |
| `/late-for-work/` | `src/use-cases/late-for-work.json` | Leave time for work |
| `/adhd-time-blindness/` | `src/use-cases/adhd-time-blindness.json` | Time blindness and getting out the door |
| `/morning-routine/` | `src/use-cases/morning-routine.json` | A fixed morning leave time |
| `/appointments-on-time/` | `src/use-cases/appointments-on-time.json` | Leave time for an appointment |
| `/compare/plain-alarm/` | `src/use-cases/plain-alarm.json` | LessLate and a plain iPhone alarm |
| `/compare/apple-reminders/` | `src/use-cases/apple-reminders.json` | LessLate and Apple Reminders |
| `/what-time-should-i-leave/` | `src/pages/what-time-should-i-leave.html` | Free leave time calculator |
| `/404.html` | `src/pages/404.html` | `noindex` |

## Design

The site follows the app's Pearl design system (v11.1). `src/tokens.json` holds the values copied from the app, `tokens.css` is generated from it for light and dark, and `styles.css` may only use those tokens. Numbers and headings are set in Nunito Light (SIL Open Font License, `assets/fonts/OFL.txt`), self hosted as one 14 KB file; body text uses the system font. Pictures are clean 2.0.1 app captures, shown as a phone in a CSS frame or as a cropped card, served as AVIF and WebP. Each has a dark appearance capture of the same size, and the page shows whichever matches the system colour scheme. Each home section's gradient is sampled from its own screen. Brand marks are the D5 kit files, not redrawn.

The header stays fixed so "Get LessLate" is always in reach. Motion is small and CSS only: the hero phones rise once on load and the other pictures settle as they scroll into view. All of it sits inside `prefers-reduced-motion: no-preference`, and it moves position only, so nothing is hidden if an animation does not run.

## Rules that stand

- The operator name appears once, in the Privacy Policy. The support email appears only in the Support contact section, never in structured data or shared parts of the page.
- The Content Security Policy is a meta tag on every page, with a hash for the inline JSON-LD. The build computes it.
- `vercel.json` exists only for private previews on Vercel and sends `X-Robots-Tag: noindex, nofollow` there. GitHub Pages ignores it. Never put `noindex` in a page's HTML except the 404 and unreviewed use-case pages; the build enforces this.
- UK English, sentence case, short paragraphs, no em dashes.
