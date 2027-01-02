# Crossmaze prospectus

The school's 24-page A4 prospectus, made from the website's own words, facts and photos. `make()` in `build.mjs` gives:

- **The pages as pictures**, shown at `www.crossmaze.in/prospectus` (`src/pages/prospectus.astro`). The school doesn't want the prospectus downloaded, so the PDFs are never put on the website. The page blocks saving, right-clicking and printing; nothing can stop a screenshot.
- `crossmaze-prospectus.pdf` and `crossmaze-prospectus-print.pdf` (full-size photos, 3 mm bleed: 216 × 303 mm, trimmed to A4, RGB): for the school only, from the admin panel's Dashboard → Prospectus.

## It follows the website

Every publish runs `scripts/prospectus.mjs` after the admin panel's content is pulled. `site.mjs` puts that content into `content.mjs`:

- **Facts** (timings, phone numbers, addresses, facilities, sizes, who can join, the lists of values, questions, steps…) are taken as they are.
- **Longer texts** in `content.mjs` are excerpts chosen for the page. A sentence still on the website stays, a reworded one follows its new wording, one that is gone is left out.
- **Pointed out to the admins** (email and Dashboard), because a person has to choose: a new centre or program, a prospectus photo taken off the website, wording with no field of its own that changed.
- **Stops the update** (the last good copy stays online, and the admins get an email): text that doesn't fit its page, a centre or program with its own page that is gone, an empty list.

It is made again only when something in it changed, so most publishes take a few seconds longer at most. The admins are also emailed what changed, as printed copies are then out of date. `tests/prospectus.test.mjs` covers the rules.

## By hand

```bash
cd prospectus && npm install
npm run check   # lists the words in content.mjs that are no longer on www.crossmaze.in
npm run build   # from content.mjs as it stands, into prospectus/out/
```

It needs Node 22.18 or later, the website's own packages (`npm ci` in the root) and Playwright's Chromium.

## Choices

- **Words and facts** in `content.mjs` were copied from the live website, which is ahead of `content/*.json`. Timings go only on each centre's own page. `confirmed` on a centre adds a facility the school confirmed that its page doesn't list yet.
- **No centre heads**: the school asked to leave out their names, photos and profiles, as they may change.
- **Ages**: programs show the age requirement ("2 years or older on 1 June"), not a range of years or birth dates, as the school asked.
- **How it is used**: printed copies stay at the centres for parents to look through, and families who enquire get a link to read it online. So there are no write-on parts, and no year anywhere, so it stays current from one school year to the next.
- **Photos** are the website's own, downloaded from Storage on the first build. They, and the PDFs, are not committed. Don't use stock or AI-made pictures (the yoga photo has an AI generator's mark in its corner).
- **QR codes** carry `utm_source=prospectus`, so their enquiries show in Submissions as "Poster (QR code)"; links tapped in it show as "A link the school shared".
- The build warns when text overlaps, leaves its box or comes too close to the page's edge.
- The mazes (`maze.mjs`) are real: the one on the back cover can be solved, from the rocket to the stars.
