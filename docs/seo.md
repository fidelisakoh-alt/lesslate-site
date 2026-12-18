# Search and AI discovery

What is in place, and what needs a person with an account.

## In the repository

- Every page has its own title, description, canonical URL, Open Graph and Twitter tags and `lang="en-GB"`. The build checks length and uniqueness.
- `robots.txt` allows Googlebot, Bingbot, Applebot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User, GPTBot, ClaudeBot, Google-Extended and Applebot-Extended. A crawler with its own group ignores the `*` group, so the rules are repeated in the named group. Pages are kept out of results with a robots meta tag, never here.
- `sitemap.xml` lists indexable pages only. `llms.txt` and `llms-full.txt` are generated from the same facts as the pages.
- `MobileApplication` data is on the home page only. `WebApplication` data is on the leave time calculator. `FAQPage` data is on `/faq/`, on each reviewed use-case guide and comparison, and on the leave time calculator, matching that page's visible questions. There are no ratings, review counts or user numbers in the data because none exist yet. Add `aggregateRating` only from real App Store figures.
- `apple-itunes-app` carries app id 6799200806 on every page.

## Needs an account (Fidelis)

- **Google Search Console.** Add a Domain property and verify with a DNS TXT record at the domain registrar. It covers every path and subdomain and needs no change to this repository. Then submit `https://lesslate.app/sitemap.xml`.
- **Bing Webmaster Tools.** Import the site from Google Search Console, or add it and verify with a DNS CNAME record. Then submit the same sitemap.
- An HTML verification tag also works on GitHub Pages: add it to `templates/base.html` and the Content Security Policy needs no change because a meta tag is not a request.

## Keep in step with the App Store

`softwareVersion`, the Plus name, prices and the feature list in `src/site.json` must match the App Store listing. See `docs/release-day.md`.
