/**
 * After `vite build`, fetches CMS data (WordPress or Contentful per `VITE_CMS_OPTION`) and writes static HTML per route using `renderToString` only.
 * Injected scripts: **only** `site-*.js` (search). The React bundle is stripped — shipped HTML never loads it.
 *
 * Outputs:
 *   dist/index.html
 *   dist/search/index.html
 *   dist/posts/<slug>/index.html
 *   dist/pages/<slug>/index.html
 */
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { StrictMode, type ComponentProps } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { App } from "../src/app/App";
import { getCmsOption } from "../src/lib/cmsOption";
import type { InitialBlogData } from "../src/lib/blogTypes";
import {
  fetchPageBySlug,
  fetchPages,
  fetchPostBySlug,
  fetchPosts,
} from "../src/lib/siteContent";
import { pageTitleText, titleText, type WpPage, type WpPost } from "../src/lib/wp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");

loadEnv({ path: resolve(rootDir, ".env") });
loadEnv({ path: resolve(rootDir, ".env.local") });

const cmsOption = getCmsOption();
const restBase = process.env.VITE_WP_REST_BASE?.trim() ?? "";

if (cmsOption === "wordpress" && !restBase) {
  console.warn(
    "[prerender] WordPress option: VITE_WP_REST_BASE is empty — skipping prerender (dist left as client-only shell).",
  );
  process.exit(0);
}

if (cmsOption === "contentful") {
  const space = process.env.VITE_CONTENTFUL_SPACE_ID?.trim() ?? "";
  const token = process.env.VITE_CONTENTFUL_ACCESS_TOKEN?.trim() ?? "";
  if (!space || !token) {
    console.warn(
      "[prerender] Contentful option: set VITE_CONTENTFUL_SPACE_ID and VITE_CONTENTFUL_ACCESS_TOKEN — skipping prerender.",
    );
    process.exit(0);
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safePathSegment(slug: string): string | null {
  if (!slug || slug.includes("..") || slug.includes("/") || slug.includes("\\")) {
    return null;
  }
  return slug;
}

function findSiteScriptSrc(): string {
  const assetsDir = join(rootDir, "dist", "assets");
  let names: string[];
  try {
    names = readdirSync(assetsDir);
  } catch {
    throw new Error("[prerender] dist/assets missing — run vite build first");
  }
  const f = names.find((n) => n.startsWith("site-") && n.endsWith(".js"));
  if (!f) {
    throw new Error(
      "[prerender] expected site-*.js in dist/assets. Ensure vite.config includes rollup input `site` → src/site-client.ts",
    );
  }
  return `/assets/${f}`;
}

/**
 * Strip the React/Vite module scripts; keep one `site-*.js` entry for search only.
 */
function buildDocument(
  template: string,
  appHtml: string,
  pageTitle: string,
  siteScriptSrc: string,
): string {
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(pageTitle)}</title>`);
  if (!html.includes('<div id="root"></div>')) {
    throw new Error('Template must contain <div id="root"></div>');
  }
  html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
  html = html.replace(/<script[^>]*type="module"[^>]*><\/script>/gi, "");
  html = html.replace(/<link[^>]*rel="modulepreload"[^>]*>/gi, "");
  html = html.replace(
    "</body>",
    `  <script type="module" src="${siteScriptSrc}"></script>\n</body>`,
  );
  return html;
}

function renderApp(location: string, props: ComponentProps<typeof App>): string {
  return renderToString(
    <StrictMode>
      <StaticRouter location={location}>
        <App {...props} />
      </StaticRouter>
    </StrictMode>,
  );
}

const siteScriptSrc = findSiteScriptSrc();

let pagesNav: WpPage[] = [];
try {
  pagesNav = await fetchPages(restBase);
} catch {
  console.warn("[prerender] Could not load pages list for nav");
}

let blog: InitialBlogData;
try {
  const posts = await fetchPosts(restBase);
  blog = { status: "ready", posts };
} catch (e) {
  const message = e instanceof Error ? e.message : String(e);
  console.warn("[prerender] Fetch failed for post index:", message);
  blog = { status: "error", message };
}

const templatePath = resolve(rootDir, "dist/index.html");
const template = readFileSync(templatePath, "utf8");

if (!template.includes('<div id="root"></div>')) {
  console.error(
    '[prerender] dist/index.html must contain an empty <div id="root"></div> (run a clean vite build).',
  );
  process.exit(1);
}

// Home
{
  const appHtml = renderApp("/", {
    staticExport: true,
    initialBlog: blog,
    initialPagesNav: pagesNav,
  });
  const html = buildDocument(template, appHtml, "Blog", siteScriptSrc);
  writeFileSync(templatePath, html, "utf8");
  console.log("[prerender] dist/index.html");
}

// Search
{
  const appHtml = renderApp("/search", {
    staticExport: true,
    initialPagesNav: pagesNav,
  });
  const html = buildDocument(template, appHtml, "Search", siteScriptSrc);
  const searchDir = join(rootDir, "dist", "search");
  mkdirSync(searchDir, { recursive: true });
  writeFileSync(join(searchDir, "index.html"), html, "utf8");
  console.log("[prerender] dist/search/index.html");
}

// Posts
if (blog.status === "ready") {
  for (const item of blog.posts) {
    const seg = safePathSegment(item.slug);
    if (!seg) {
      console.warn("[prerender] skip unsafe post slug:", item.slug);
      continue;
    }
    let full: WpPost | null = null;
    try {
      full = await fetchPostBySlug(restBase, seg);
    } catch (e) {
      console.warn("[prerender] skip post", seg, e);
      continue;
    }
    if (!full) continue;

    const path = `/posts/${seg}`;
    const appHtml = renderApp(path, {
      staticExport: true,
      initialPost: full,
      initialPagesNav: pagesNav,
    });
    const title = titleText(full);
    const html = buildDocument(template, appHtml, title, siteScriptSrc);
    const dir = join(rootDir, "dist", "posts", seg);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), html, "utf8");
    console.log(`[prerender] dist/posts/${seg}/index.html`);
  }
}

// WordPress pages
for (const item of pagesNav) {
  const seg = safePathSegment(item.slug);
  if (!seg) {
    console.warn("[prerender] skip unsafe page slug:", item.slug);
    continue;
  }
  let full: WpPage | null = null;
  try {
    full = await fetchPageBySlug(restBase, seg);
  } catch (e) {
    console.warn("[prerender] skip page", seg, e);
    continue;
  }
  if (!full) continue;

  const path = `/pages/${seg}`;
  const appHtml = renderApp(path, {
    staticExport: true,
    initialPage: full,
    initialPagesNav: pagesNav,
  });
  const title = pageTitleText(full);
  const html = buildDocument(template, appHtml, title, siteScriptSrc);
  const dir = join(rootDir, "dist", "pages", seg);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html, "utf8");
  console.log(`[prerender] dist/pages/${seg}/index.html`);
}

const assetsDir = join(rootDir, "dist", "assets");
for (const n of readdirSync(assetsDir)) {
  if (n.startsWith("main-") && n.endsWith(".js")) {
    try {
      unlinkSync(join(assetsDir, n));
      console.log("[prerender] removed unused React bundle:", n);
    } catch {
      /* ignore */
    }
  }
}

console.log("[prerender] Done. Static HTML uses only", siteScriptSrc, "(no React in the browser).");
