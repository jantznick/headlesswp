/**
 * Express proxy for WordPress (REST URL only on the server):
 * - GET /api/search?q=
 * Lock this down before production (rate limits, etc.).
 */
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootEnv = join(__dirname, "..");
dotenv.config({ path: join(rootEnv, ".env") });
dotenv.config({ path: join(rootEnv, ".env.local"), override: true });

const app = express();
const PORT = Number(process.env.API_SERVER_PORT) || 3000;
/** Use 0.0.0.0 on a host like Render; default localhost-only for dev. */
const HOST = process.env.API_SERVER_HOST ?? "127.0.0.1";

const WORDPRESS_REST_BASE = (
  process.env.WORDPRESS_REST_BASE || process.env.VITE_WP_REST_BASE || ""
).replace(/\/$/, "");

if (!WORDPRESS_REST_BASE) {
  console.warn(
    "[server] Set VITE_WP_REST_BASE or WORDPRESS_REST_BASE in .env (project root) for /api/search.",
  );
}

app.use(
  cors({
    origin: true,
  }),
);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/search", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (!q) {
    res.json({ posts: [], pages: [] });
    return;
  }

  if (!WORDPRESS_REST_BASE) {
    res.status(500).json({
      error: "Server missing WORDPRESS_REST_BASE (or VITE_WP_REST_BASE)",
    });
    return;
  }

  const postsUrl = new URL(`${WORDPRESS_REST_BASE}/posts`);
  postsUrl.searchParams.set("search", q);
  postsUrl.searchParams.set("per_page", "20");
  postsUrl.searchParams.set("_embed", "1");

  const pagesUrl = new URL(`${WORDPRESS_REST_BASE}/pages`);
  pagesUrl.searchParams.set("search", q);
  pagesUrl.searchParams.set("per_page", "20");
  pagesUrl.searchParams.set("_embed", "1");

  try {
    const [postsRes, pagesRes] = await Promise.all([
      fetch(postsUrl.toString()),
      fetch(pagesUrl.toString()),
    ]);

    if (!postsRes.ok) {
      const text = await postsRes.text();
      res.status(postsRes.status).json({
        error: `WordPress posts search failed: ${postsRes.status} ${text.slice(0, 200)}`,
      });
      return;
    }
    if (!pagesRes.ok) {
      const text = await pagesRes.text();
      res.status(pagesRes.status).json({
        error: `WordPress pages search failed: ${pagesRes.status} ${text.slice(0, 200)}`,
      });
      return;
    }

    const [posts, pages] = await Promise.all([postsRes.json(), pagesRes.json()]);
    res.json({ posts, pages });
  } catch (e) {
    res.status(502).json({
      error: e instanceof Error ? e.message : "Failed to reach WordPress",
    });
  }
});

const distDir = join(__dirname, "..", "dist");

/** Serve prerendered HTML + assets alongside `/api/*` (same origin as static files). */
if (existsSync(distDir)) {
  app.use(express.static(distDir));

  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) {
      next();
      return;
    }
    const rel = req.path.replace(/^\/+/, "").replace(/\/+$/, "");
    if (rel.includes("..")) {
      next();
      return;
    }
    const indexPath = rel ? join(distDir, rel, "index.html") : join(distDir, "index.html");
    if (existsSync(indexPath)) {
      res.sendFile(indexPath);
      return;
    }
    next();
  });
}

app.listen(PORT, HOST, () => {
  const base = `http://${HOST}:${PORT}`;
  if (existsSync(distDir)) {
    console.log(`${base} — serving dist/ and /api (same origin — use this for archive search)`);
  } else {
    console.log(`${base} — /api only (no dist/ folder found next to server/)`);
  }
});
