/**
 * Browser-only bundle for built `dist/` pages: search JSON + `/api/search`. Production HTML does not load the React
 * app — only this script (and CSS).
 */
import { searchSitePublic } from "./lib/wp";
import { getStaticSearchIndex, searchStaticSite } from "./search/searchIndex";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function searchUnavailableHtml(): string {
  return `<p class="text-red-700">We couldn’t run search. Please try again in a moment.</p>`;
}

async function renderBuiltIndexSearch(container: HTMLElement, q: string): Promise<void> {
  if (container.dataset.siteSearchLoadedFor === q) return;
  try {
    const { engine } = await getStaticSearchIndex();
    const hits = searchStaticSite(engine, q);
    const posts = hits.filter((h) => h.kind === "post");
    const pages = hits.filter((h) => h.kind === "page");

    if (hits.length === 0) {
      container.innerHTML = `<p class="text-sm text-zinc-600">No results.</p>`;
      container.dataset.siteSearchLoadedFor = q;
      return;
    }

    let body = "";
    if (pages.length) {
      body += `<section class="mt-2"><h2 class="text-sm font-semibold uppercase tracking-wide text-zinc-500">Pages</h2><ul class="mt-3 space-y-3">${pages.map((p) => `<li><a class="font-medium text-blue-700 hover:underline" href="/pages/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></li>`).join("")}</ul></section>`;
    }
    if (posts.length) {
      body += `<section class="${pages.length ? "mt-8" : "mt-2"}"><h2 class="text-sm font-semibold uppercase tracking-wide text-zinc-500">Posts</h2><ul class="mt-3 space-y-6">${posts.map((p) => `<li><article class="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"><h3 class="text-lg font-semibold text-zinc-900"><a class="hover:text-blue-700" href="/posts/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></h3>${p.excerpt ? `<p class="mt-2 text-sm text-zinc-700">${escapeHtml(p.excerpt)}</p>` : ""}</article></li>`).join("")}</ul></section>`;
    }
    container.innerHTML = body;
    container.dataset.siteSearchLoadedFor = q;
  } catch (e) {
    if (import.meta.env.DEV && e instanceof Error) {
      console.error(e);
    }
    container.innerHTML = searchUnavailableHtml();
    container.dataset.siteSearchLoadedFor = q;
  }
}

async function renderApiSearch(container: HTMLElement, q: string): Promise<void> {
  container.removeAttribute("hidden");
  container.innerHTML = `<p class="text-sm text-zinc-500">Searching…</p>`;
  try {
    const { posts, pages } = await searchSitePublic(q);
    const n = posts.length + pages.length;
    let body = `<p class="mt-4 text-sm text-zinc-600">${n === 0 ? "No results." : `${n} results`}</p>`;
    if (pages.length) {
      body += `<section class="mt-8"><h2 class="text-sm font-semibold uppercase tracking-wide text-zinc-500">Pages</h2><ul class="mt-3 space-y-3">${pages.map((p) => `<li><a class="font-medium text-blue-700 hover:underline" href="/pages/${escapeHtml(p.slug)}">${escapeHtml(stripTags(p.title.rendered))}</a></li>`).join("")}</ul></section>`;
    }
    if (posts.length) {
      body += `<section class="mt-8"><h2 class="text-sm font-semibold uppercase tracking-wide text-zinc-500">Posts</h2><ul class="mt-3 space-y-6">${posts.map((p) => {
        const title = p.title.rendered.replace(/<[^>]+>/g, "");
        const ex = p.excerpt.rendered.replace(/<[^>]+>/g, "");
        return `<li><article class="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"><h3 class="text-lg font-semibold text-zinc-900"><a class="hover:text-blue-700" href="/posts/${escapeHtml(p.slug)}">${escapeHtml(title)}</a></h3><p class="mt-2 text-sm text-zinc-700">${escapeHtml(ex)}</p></article></li>`;
      }).join("")}</ul></section>`;
    }
    container.innerHTML = body;
  } catch (e) {
    if (import.meta.env.DEV && e instanceof Error) {
      console.error(e);
    }
    container.innerHTML = searchUnavailableHtml();
  }
}

/**
 * Static HTML is prerendered for `/search` without a query string. The same `search/index.html` is served for
 * `/search?q=…`, so we align the shell (title, blurb, buttons, containers) with `window.location` before searching.
 */
function syncSearchPageShellFromUrl(): string {
  const q = new URLSearchParams(window.location.search).get("q")?.trim() ?? "";
  const titleEl = document.getElementById("site-search-title");
  const blurb = document.getElementById("site-search-blurb");
  const archivesBtn = document.getElementById("site-search-archives-btn");
  const builtIndexEl = document.getElementById("site-search-built-index");

  const titleForQ = q ? `Recent results for "${q}"` : "Search";

  if (q) {
    if (titleEl && titleEl.textContent !== titleForQ) titleEl.textContent = titleForQ;
    blurb?.classList.add("hidden");
    archivesBtn?.classList.remove("hidden");
    builtIndexEl?.classList.remove("hidden");
    if (builtIndexEl) {
      const t = builtIndexEl.textContent?.trim() ?? "";
      if (!t) builtIndexEl.textContent = "Searching…";
    }
  } else {
    if (titleEl && titleEl.textContent !== titleForQ) titleEl.textContent = titleForQ;
    blurb?.classList.remove("hidden");
    archivesBtn?.classList.add("hidden");
    builtIndexEl?.classList.add("hidden");
  }

  return q;
}

function initSearchPage(): void {
  const page = document.querySelector("[data-site-search-page]");
  if (!page) return;

  const q = syncSearchPageShellFromUrl();
  const builtIndexEl = document.getElementById("site-search-built-index");

  if (q && builtIndexEl) {
    void renderBuiltIndexSearch(builtIndexEl, q);
  }

  if (document.documentElement.dataset.siteSearchClickBound === "1") return;
  document.documentElement.dataset.siteSearchClickBound = "1";

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    const btn = t.closest<HTMLButtonElement>("[data-site-full-search]");
    if (!btn) return;
    const currentQ = new URLSearchParams(window.location.search).get("q")?.trim() ?? "";
    const apiEl = document.getElementById("site-search-api");
    if (!currentQ || !apiEl) return;
    void renderApiSearch(apiEl, currentQ);
  });
}

function boot(): void {
  initSearchPage();
  /**
   * In `npm run dev`, this script often runs before React has rendered `/search`, so the first `initSearchPage`
   * can find nothing. Running again on the next task usually runs after that render. Static `dist/` HTML already
   * includes the search shell, so the first call wins; the second does nothing harmful (idempotent).
   */
  setTimeout(() => initSearchPage(), 0);
}

boot();
