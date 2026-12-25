# KlarFlow

Local-first daily focus and time-blocking PWA. No backend: all data stays in the browser.

## Run
    npm install
    npm run dev
    npm run build && npm run preview   # service worker works only in the build

## Deploy on Vercel
1. Push this folder to a GitHub repository.
2. In Vercel: Add New > Project > import the repo (preset: Vite).
3. Settings > Environment Variables: add `SITE_URL=https://yourdomain.eu`, then redeploy.
   It sets canonical URLs, sitemap.xml and robots.txt.
4. Settings > Domains: add your domain and create the DNS records Vercel shows.

## Deploy on Cloudflare Pages
Build command `npm run build`, output directory `dist`, environment variable `SITE_URL`.
Then add the domain under Custom domains. Headers come from `public/_headers`;
SPA fallback is automatic because there is no 404.html.

## After launch
Submit `https://yourdomain.eu/sitemap.xml` in Google Search Console.

## Before selling Pro in the EU
- Add a privacy policy and legal notice (Impressum where required).
- Build the Pro features before taking money.
- Paddle: the placeholder is `#paddle-checkout` in `src/App.jsx`. Paddle.js loads from Paddle's domain, so
  extend the CSP in `vercel.json` and `public/_headers` per Paddle's docs, and update the privacy text.

## Limits
- Data lives in one browser on one device. Use JSON export for backups.
- The timer chime needs the app open; background tabs or locked phones may delay it.
