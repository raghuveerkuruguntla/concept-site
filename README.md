# Quarry & Lane: concept site

A static site: `index.html` plus `reel.js`. It has no build step and no dependencies.

## Put your name on it
Open `index.html`, search for `Your Name` (it appears twice: in the footer and in `const DESIGNER = 'Your Name';`) and replace both.

## Deploy to Vercel

**Option A: Vercel CLI (fastest)**
1. Install Node.js if you don't have it (nodejs.org).
2. In a terminal, `cd` into this folder.
3. Run `npx vercel` and follow the prompts (log in, accept the defaults).
4. Run `npx vercel --prod` to publish to your production URL.

**Option B: GitHub**
1. Create a new GitHub repository and upload these files to it.
2. On vercel.com, choose Add New → Project and import the repository.
3. Framework preset: **Other**. Leave the build command and output directory empty. Deploy.

## Notes
- `vercel.json` and the `robots` meta tag stop search engines from indexing the site, because the company is fictional. Remove both if you ever repurpose it for a real business.
- Pages are routed with the URL hash (`#work`, `#directors`, `#director-ansel-varga`...), so every link works on static hosting.
- Content (directors, work, news) lives in the arrays at the top of the main `<script>` in `index.html`.
