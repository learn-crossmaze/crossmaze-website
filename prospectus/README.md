# Crossmaze prospectus

Builds the school's 24-page A4 prospectus as two PDFs in `prospectus/out/`:

- `crossmaze-prospectus-<year>.pdf`: for WhatsApp, email and the website. Links and phone numbers can be tapped.
- `crossmaze-prospectus-<year>-print.pdf`: for the printer. Full-size photos and 3 mm bleed on every side (pages are 216 × 303 mm, trimmed to A4), in RGB. 24 pages, so it can be stapled as a booklet.

```bash
cd prospectus && npm install
npm run check   # lists any words, timings, phone numbers… that are no longer on www.crossmaze.in
npm run build
```

It needs Node 22.18 or later, ImageMagick (`convert`) and Playwright with Chromium.

- **Words and facts** are in `content.mjs`, copied from the live website (which the admin panel edits, so it is ahead of `content/*.json`). After changing something on the website, run the check, correct `content.mjs`, and build again. Timings go only on each centre's own page.
- **No centre heads**: the school asked to leave out their names, photos and profiles, as they may change.
- **Ages**: programs show the age requirement ("2 years or older on 1 June"), not a range of years or birth dates, as the school asked.
- **How it is used**: printed copies stay at the centres for parents to look through, and the digital copy goes out by email. So there are no write-on parts, and no year on the cover or the admissions page.
- **Photos** are the website's own, downloaded from Storage on the first build. They, and the PDFs, are not committed. Don't use stock or AI-made pictures (the yoga photo has an AI generator's mark in its corner).
- **The school year** works itself out: from November, the next June's year, as on the website.
- **QR codes** carry `utm_source=prospectus`, so their enquiries show in Submissions as "Poster (QR code)"; links tapped in the PDF show as "A link the school shared".
- The build warns when text overlaps, leaves its box or comes too close to the page's edge.
- The mazes (`maze.mjs`) are real: the one on the back cover can be solved, from the rocket to the stars.
