# Release day checklist: 2.0.1

**The site publishes at merge to `main`, not on Apple's release.** GitHub Pages deploys whatever is on `main` within minutes of the push. Apple releasing 2.0.1 changes nothing on the website, and merging changes the website whether or not Apple has released. Nothing links the two, so a person has to do them in the right order: Apple's release first, the merge second.

The branch `website/2.0.1-refresh` describes LessLate 2.0.1 and LessLate Plus. The live site must keep describing 1.3.1 until Apple releases 2.0.1. Do these in order, on the day, and stop at the first step that fails.

## Before merging

1. **Confirm the release.** Open https://apps.apple.com/gb/app/lesslate/id6799200806 and check that it shows version 2.0.1, the new screenshots and the in-app purchases named LessLate Plus Monthly and LessLate Plus Annual.
2. **Re-check the prices** on that page. If they are not £4.99 and £39.99, change `priceMonthly`, `priceAnnual`, `priceMonthlyValue` and `priceAnnualValue` in `src/site.json`.
3. **Diff the listing against the site.** The subtitle is "Leave on time. For real." The Free and Plus lists in the description must not contradict `/plus/` or `/subscriptions/`.
4. **Confirm the open items are closed** (see `docs/claims.md`, "Needs confirmation"): Fidelis has approved the rename sentence on `/subscriptions/`, which is on the preview but on hold, and the minimum iOS version on the listing matches `ios` in `src/site.json`.
5. **Set the date.** Put today's date in `releaseDate` in `src/site.json`. This drives the "Updated" dates on Privacy, Subscription terms, Plus and FAQ, the sitemap `lastmod` and `dateModified`. Set `softwareVersion` if the released version is not 2.0.1.
6. **Build and check.**
   ```sh
   node scripts/build.mjs --self-test
   node scripts/build.mjs
   git status --short   # only files you expect
   grep -rniE "\bpro\b" --include="*.html" --include="*.txt" . | grep -v "^./src\|^./docs\|^./scripts\|^./templates"
   ```
   The grep should return two lines: the rename sentences on `/subscriptions/` and `/plus/`. They are the exact sentences listed in `naming.allowed` in `src/site.json`.
7. **Preview locally.** `python3 -m http.server 8990 --bind 127.0.0.1`, then open `/`, `/how-it-works/`, `/plus/`, `/faq/`, `/support/`, `/privacy/`, `/subscriptions/` and a missing page. Check light and dark.
8. Commit the rebuilt files on the branch.

## Merging (Fidelis, or on his word)

9. Merge `website/2.0.1-refresh` into `main` and push `main`. This push is the moment the new site goes live. Do not change GitHub Pages settings, `CNAME` or DNS.
10. Wait for the Pages deployment to finish (repository, Actions tab, "pages build and deployment").

## After merging

11. **Check the live URLs.** Each should return 200, and the two without a slash should redirect to the slash form:
    ```sh
    for p in / /how-it-works/ /plus/ /faq/ /support/ /privacy/ /subscriptions/ /sitemap.xml /robots.txt /llms.txt /llms-full.txt /privacy /subscriptions; do
      curl -s -o /dev/null -w "%{http_code} %{redirect_url} $p\n" "https://lesslate.app$p"
    done
    curl -s -o /dev/null -w "%{http_code}\n" https://lesslate.app/no-such-page   # 404
    ```
12. **Check the live pages are indexable.** `curl -sI https://lesslate.app/ | grep -i x-robots` should print nothing. `vercel.json` only affects the Vercel preview; GitHub Pages ignores it.
13. Open the Privacy Policy and Subscription Terms links from inside the App Store listing and confirm they land on the new pages.
14. Delete the Vercel preview project if it is no longer needed.

Asking search engines to re-index is not part of this job.

## If 2.0.1 is delayed or rejected

Do not merge. The site only changes when `main` changes, so the live site keeps describing 1.3.1 for as long as the branch is left unmerged. The branch stays as it is. If the app changes, update the affected claims and `docs/claims.md` first.
