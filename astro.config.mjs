// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.crossmaze.in',
  // Pages build to about.html, branch/crossmaze-neotown.html, …; Firebase Hosting
  // serves them at clean URLs (/about) and redirects trailing slashes away.
  trailingSlash: 'never',
  build: { format: 'file' },
  // Astro writes the styles for the newest browsers only. Without this line, iPhones before iOS 16.4 and Chrome before 104
  // skip every @media (max-width: …) and get the computer's layout, and iPhones before iOS 18 get no glass blur.
  vite: { build: { cssTarget: ['chrome100', 'firefox100', 'safari15'] } },
  // Blog draft previews (/blog/preview/…) are private links, and the prospectus is for families who enquired: both are kept
  // out of the sitemap.
  integrations: [react(), sitemap({ filter: (page) => !page.includes('/admin') && !page.includes('/blog/preview/') && !page.endsWith('/prospectus') })],
});
