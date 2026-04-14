/** WordPress REST API v2 post shape (subset we use). */
export type WpPost = {
  id: number;
  date: string;
  slug: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  link: string;
  content?: { rendered: string };
};

/** WordPress page (REST `/pages`). */
export type WpPage = {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string };
  link: string;
};

/** Strip HTML for excerpts/titles (works in browser and Node — no DOMParser). */
function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function excerptText(post: WpPost): string {
  return stripTags(post.excerpt.rendered);
}

export function titleText(post: WpPost): string {
  return stripTags(post.title.rendered);
}

export function pageTitleText(page: WpPage): string {
  return stripTags(page.title.rendered);
}

/** Stable formatting for server + browser (avoids locale hydration mismatches). */
export function formatPostDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Base URL through the `/wp/v2` namespace, no trailing slash. */
function apiRoot(restBase: string): string {
  return restBase.replace(/\/$/, "");
}

export function postsUrl(restBase: string): string {
  return `${apiRoot(restBase)}/posts`;
}

function pagesUrl(restBase: string): string {
  return `${apiRoot(restBase)}/pages`;
}

export async function fetchPosts(restBase: string): Promise<WpPost[]> {
  const url = new URL(postsUrl(restBase));
  url.searchParams.set("per_page", "20");
  url.searchParams.set("_embed", "1");

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`WordPress API error ${res.status}: ${res.statusText}`);
  }
  return res.json() as Promise<WpPost[]>;
}

export async function fetchPostBySlug(
  restBase: string,
  slug: string,
): Promise<WpPost | null> {
  const url = new URL(postsUrl(restBase));
  url.searchParams.set("slug", slug);
  url.searchParams.set("_embed", "1");

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`WordPress API error ${res.status}: ${res.statusText}`);
  }
  const items = (await res.json()) as WpPost[];
  return items[0] ?? null;
}

export async function fetchPages(restBase: string): Promise<WpPage[]> {
  const url = new URL(pagesUrl(restBase));
  url.searchParams.set("per_page", "100");
  url.searchParams.set("orderby", "menu_order");
  url.searchParams.set("order", "asc");

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`WordPress API error ${res.status}: ${res.statusText}`);
  }
  return res.json() as Promise<WpPage[]>;
}

export async function fetchPageBySlug(
  restBase: string,
  slug: string,
): Promise<WpPage | null> {
  const url = new URL(pagesUrl(restBase));
  url.searchParams.set("slug", slug);
  url.searchParams.set("_embed", "1");

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`WordPress API error ${res.status}: ${res.statusText}`);
  }
  const items = (await res.json()) as WpPage[];
  return items[0] ?? null;
}

/** Combined site search results (shape matches GET /api/search). */
export type SiteSearchResults = {
  posts: WpPost[];
  pages: WpPage[];
};

/**
 * Public API origin (Express: `/api/search`). No trailing slash.
 * Empty → same-origin `/api/*` (Vite dev/preview proxy to `server/index.mjs`).
 * Set `VITE_PUBLIC_API_URL` when the static site and API live on different hosts.
 */
export function publicApiOrigin(): string {
  const v =
    typeof import.meta !== "undefined" && import.meta.env ? import.meta.env : undefined;
  return (v?.VITE_PUBLIC_API_URL ?? "").trim().replace(/\/$/, "");
}

/**
 * Full-site search via `GET /api/search` only — WordPress URL stays on the server.
 */
export async function searchSitePublic(term: string): Promise<SiteSearchResults> {
  const q = term.trim();
  if (!q) {
    return { posts: [], pages: [] };
  }

  const origin = publicApiOrigin();
  const path = `/api/search?${new URLSearchParams({ q })}`;
  const url = origin ? `${origin}${path}` : path;

  const res = await fetch(url);
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = (await res.json()) as { error?: unknown };
      if (typeof body.error === "string") message = body.error;
    } catch {
      /* keep statusText */
    }
    throw new Error(message);
  }

  return res.json() as Promise<SiteSearchResults>;
}
