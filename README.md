# headlesswp

A headless WordPress front end: a React application that reads your site through the WordPress REST API, renders posts and pages on your own domain, and optionally pre-renders static HTML at build time.

By default, WordPress remains the source of truth for content. You can instead set **`VITE_CMS_OPTION=contentful`** and use Contentful’s Delivery API for posts and pages (same UI shapes; search index generation for Contentful is not wired up yet).

## What it does

- Lists blog posts and WordPress pages, with routes such as `/`, `/posts/:slug`, and `/pages/:slug`.
- Renders HTML bodies from the API safely using allowlisted sanitization before inserting into the page.
- Offers local search from built `search-posts.json` / `search-pages.json`, plus optional full-site search via `GET /api/search` on your Express proxy (WordPress URL stays on the server).
- Runs `npm run build` to produce `dist/`: JS/CSS assets, static HTML for `/`, `/search`, each post and page, and the search JSON files used by the built-index search (when `VITE_WP_REST_BASE` is set for the Node prerender/search-index steps). Static HTML does **not** embed the WordPress URL — only `staticExport` flags and content JSON.

## Stack

- React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7.
- `sanitize-html` for CMS HTML strings.
- Express + CORS for `/api/search` (`server/index.mjs`).
- Prerender step: `tsx scripts/prerender.tsx` after Vite (uses `renderToString` and WordPress fetches).

## Setup

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and choose a **CMS option**:

   - **WordPress (default)** — omit `VITE_CMS_OPTION` or set `VITE_CMS_OPTION=wordpress`, and set `VITE_WP_REST_BASE` to your REST API v2 root (no trailing slash).

     Examples:

     - WordPress.com: `https://public-api.wordpress.com/wp/v2/sites/yoursite.wordpress.com`
     - Self-hosted: `https://your-domain.com/wp-json/wp/v2`

   - **Contentful** — set `VITE_CMS_OPTION=contentful`, plus `VITE_CONTENTFUL_SPACE_ID` and `VITE_CONTENTFUL_ACCESS_TOKEN` (Delivery API read token). In Contentful, create content types **`sitePost`** and **`sitePage`** (or override with `VITE_CONTENTFUL_*_CONTENT_TYPE`) with at least:

     - **Posts:** `slug` (Short text), `title` (Short text), `excerpt` (Short text, optional), `publishedDate` (Date & time), `body` (Rich text).
     - **Pages:** `slug`, `title`, `body` (Rich text).

     Rich text is converted to HTML for the same sanitization path as WordPress HTML.

3. Run the Vite dev server:

   ```bash
   npm run dev
   ```

   Open the URL Vite prints (typically `http://localhost:5173`).

4. To try full-site search locally, ensure `VITE_WP_REST_BASE` is set (same as step 2). Start the API:

   ```bash
   npm run serve
   ```

   By default it listens on port `3000`. The Vite config proxies `/api` to that port, so the browser can call `/api/search` on the dev server without CORS configuration.

## Scripts

| Command | Purpose |
|--------|---------|
| `npm run dev` | Vite dev server with hot reload. |
| `npm run build` | Typecheck, production client bundle, then prerender static HTML into `dist/`. |
| `npm run preview` | Serve the production `dist/` locally (Vite preview). |
| `npm run serve` | Express static + `/api` (`server/index.mjs`). |

## Production build and hosting

- **Static site:** Point your host at `dist/` from `npm run build`. The **build environment** needs `VITE_WP_REST_BASE` so `prerender` and `build-search-index` can read WordPress (Node only). The **browser bundle** does not need the WordPress URL for static export pages — search uses `VITE_PUBLIC_API_URL` only when the API lives on a different origin than the static files (otherwise same-origin `/api/...` is enough).

- **Client-side routes:** `/search` is prerendered as `dist/search/index.html`. Other query-only navigations may still need SPA fallback on the host if applicable.

- **API:** Deploy `server/index.mjs` where browsers can reach `/api/*` (same host or `VITE_PUBLIC_API_URL`).

## Project layout

- `src/app/` — Root app shell and setup hints when `VITE_WP_REST_BASE` is missing.
- `src/layout/` — Site chrome (navigation, header search).
- `src/posts/` — Post list and post detail.
- `src/wp-pages/` — WordPress page detail.
- `src/search/` — Search results route.
- `src/routes/` — Miscellaneous routes (for example not found).
- `src/components/` — Shared UI (sanitized HTML, header search).
- `src/context/` — Initial data for the dev React app and for prerendered HTML props.
- `src/lib/` — API helpers (`wp.ts`), sanitization, types, initial data shapes.
- `scripts/prerender.tsx` — Build-time HTML generation for listed routes.
- `server/index.mjs` — Search proxy (WordPress URL server-side only).
- `scripts/build-search-index.mjs` — Writes `search-meta.json`, `search-posts.json`, `search-pages.json` into `dist/`.

## How to extend

- **New routes:** Add a `Route` in `src/app/App.tsx` and a component under `src/` (for example another folder under `src/` for clarity). For content that should appear in static exports, extend `scripts/prerender.tsx` to generate additional files if needed.

- **API calls:** Prefer adding server routes in `server/index.mjs` so the browser never needs the WordPress REST URL. Direct `VITE_WP_REST_BASE` usage in `src/` is for **local dev** only.

- **Styling:** Tailwind is configured via `src/index.css` and Vite; keep shared patterns in components.

## What it can do

- Display public posts and pages exposed by the WordPress REST API your site allows.
- Search over the built JSON files (in the browser) and optional full-site search via the `/api/search` proxy.
- Ship a fast static shell with real HTML for major routes when prerender runs with a valid `VITE_WP_REST_BASE`.

## What it does not do (or does not guarantee)

- **Authentication for visitors:** There is no WordPress login, membership, or private content flow in this template.

- **Full parity with `wordpress.com` themes:** Block editor output is rendered as sanitized HTML; theme PHP and some embeds may not match the native site.

- **CORS:** Static export traffic goes to **your** `/api` origin, not WordPress. Dev may still hit WordPress directly when using `npm run dev` with `VITE_WP_REST_BASE`.

- **Prerender coverage:** Only routes implemented in `scripts/prerender.tsx` get standalone HTML files. Dynamic routes (for example every possible search query) are client-rendered unless you add more build logic.

Use this project as a starting point: wire your deployment, tighten security on the Express service, and adjust WordPress and hosting settings to match how you want the headless site to behave.
