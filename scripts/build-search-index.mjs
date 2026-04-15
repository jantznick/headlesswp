/**
 * Writes search JSON to `dist/` (production) and `public/` (Vite dev server serves `/search-*.json` from here).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");

loadEnv({ path: resolve(rootDir, ".env") });
loadEnv({ path: resolve(rootDir, ".env.local") });

const cmsOption = (process.env.VITE_CMS_OPTION ?? "wordpress").toLowerCase();
if (cmsOption === "contentful") {
  console.warn("[search-index] Contentful CMS option — search index not generated yet; skipping.");
  process.exit(0);
}

const restBase = process.env.VITE_WP_REST_BASE?.trim() ?? "";
if (!restBase) {
  console.warn("[search-index] VITE_WP_REST_BASE empty — skipping search JSON files");
  process.exit(0);
}

function intEnv(name, defaultValue) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return defaultValue;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : defaultValue;
}

const maxPosts = intEnv("SEARCH_INDEX_MAX_POSTS", 30);
const maxPages = intEnv("SEARCH_INDEX_MAX_PAGES", 15);
const maxCharsPerDoc = intEnv("SEARCH_INDEX_MAX_CHARS_PER_DOC", 0);

function stripHtml(html) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function capText(text) {
  if (!maxCharsPerDoc || maxCharsPerDoc <= 0) return text;
  return text.length <= maxCharsPerDoc ? text : text.slice(0, maxCharsPerDoc);
}

async function loadJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

const api = restBase.replace(/\/$/, "");

const postsUrl = new URL(`${api}/posts`);
postsUrl.searchParams.set("per_page", String(Math.max(1, maxPosts)));
postsUrl.searchParams.set("orderby", "date");
postsUrl.searchParams.set("order", "desc");
postsUrl.searchParams.set("_embed", "1");

const pagesUrl = new URL(`${api}/pages`);
pagesUrl.searchParams.set("per_page", String(Math.max(1, maxPages)));
pagesUrl.searchParams.set("orderby", "menu_order");
pagesUrl.searchParams.set("order", "asc");

const [postsRaw, pagesRaw] = await Promise.all([
  loadJson(postsUrl.toString()),
  loadJson(pagesUrl.toString()),
]);

function docFromPost(p) {
  const title = stripHtml(p.title?.rendered || "");
  const excerpt = stripHtml(p.excerpt?.rendered || "");
  const body = stripHtml(p.content?.rendered || "");
  const text = capText([title, excerpt, body].filter(Boolean).join(" "));
  return {
    id: `post:${p.slug}`,
    kind: "post",
    slug: p.slug,
    title,
    excerpt,
    text,
  };
}

function docFromPage(p) {
  const title = stripHtml(p.title?.rendered || "");
  const body = stripHtml(p.content?.rendered || "");
  const text = capText([title, body].filter(Boolean).join(" "));
  return {
    id: `page:${p.slug}`,
    kind: "page",
    slug: p.slug,
    title,
    excerpt: "",
    text,
  };
}

const postDocs = postsRaw.map(docFromPost);
const pageDocs = pagesRaw.map(docFromPage);

const metaPayload = {
  generatedAt: new Date().toISOString(),
  meta: {
    maxPosts,
    maxPages,
    maxCharsPerDoc,
    postDocuments: postDocs.length,
    pageDocuments: pageDocs.length,
  },
};

function writeSearchFiles(dir) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, "search-meta.json"), JSON.stringify(metaPayload), "utf8");
  writeFileSync(resolve(dir, "search-posts.json"), JSON.stringify({ documents: postDocs }), "utf8");
  writeFileSync(resolve(dir, "search-pages.json"), JSON.stringify({ documents: pageDocs }), "utf8");
}

writeSearchFiles(resolve(rootDir, "dist"));
writeSearchFiles(resolve(rootDir, "public"));

console.log(
  "[search-index] wrote search-meta.json, search-posts.json, search-pages.json → dist/ and public/",
  `(${postDocs.length} post docs, ${pageDocs.length} page docs)`,
);
