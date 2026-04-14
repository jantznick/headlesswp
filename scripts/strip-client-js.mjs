/**
 * OPTIONAL — destructive. Removes all module scripts and deletes dist/assets/*.js.
 *
 * The static site relies on the Vite bundle for search over built JSON and /api/search.
 * Running this script breaks those features unless you replace them with standalone scripts.
 * Do not add this to `npm run build` unless you know you want HTML-only output.
 */
import { readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = join(process.cwd(), "dist");

function walkHtml(dir) {
  const names = readdirSync(dir);
  for (const name of names) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkHtml(p);
    else if (name.endsWith(".html")) stripScriptsInFile(p);
  }
}

function stripScriptsInFile(path) {
  let html = readFileSync(path, "utf8");
  const before = html;
  html = html.replace(/<script[^>]*type="module"[^>]*>[\s\S]*?<\/script>/gi, "");
  html = html.replace(/<script[^>]*src=[^>]+><\/script>/gi, "");
  html = html.replace(/<link[^>]*rel="modulepreload"[^>]*>/gi, "");
  if (html !== before) writeFileSync(path, html, "utf8");
}

function removeJsAssets() {
  const assets = join(dist, "assets");
  let names;
  try {
    names = readdirSync(assets);
  } catch {
    return;
  }
  for (const name of names) {
    if (name.endsWith(".js")) {
      try {
        unlinkSync(join(assets, name));
      } catch {
        /* ignore */
      }
    }
  }
}

walkHtml(dist);
removeJsAssets();
console.log("[strip-client-js] Removed module scripts from HTML and deleted dist/assets/*.js");
