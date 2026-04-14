import MiniSearch from "minisearch";

export type SearchIndexDoc = {
  id: string;
  kind: "post" | "page";
  slug: string;
  title: string;
  excerpt: string;
  /** Normalized concatenated fields for full-text search */
  text: string;
};

/** Describes what was included when `build-search-index` generated the JSON files (build-time). */
export type SearchIndexMeta = {
  maxPosts: number;
  maxPages: number;
  maxCharsPerDoc: number;
  postDocuments: number;
  pageDocuments: number;
};

export type SearchMetaFile = {
  generatedAt: string;
  meta: SearchIndexMeta;
};

export type SearchDocsFile = {
  documents: SearchIndexDoc[];
};

/** Stored fields returned from MiniSearch (no full `text` field) */
export type SearchHit = {
  kind: "post" | "page";
  slug: string;
  title: string;
  excerpt: string;
};

type CachedIndex = {
  engine: MiniSearch<SearchIndexDoc>;
  meta: SearchIndexMeta | undefined;
};

let cachedIndex: CachedIndex | null = null;

async function parseJsonOrExplain(res: Response, label: string): Promise<unknown> {
  const text = await res.text();
  const start = text.trimStart();
  if (!start.startsWith("{") && !start.startsWith("[")) {
    throw new Error(
      `${label}: expected JSON but got HTML or empty (${res.status}). In dev, run \`npm run search-index\` so files exist in public/.`,
    );
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`${label}: invalid JSON (${res.status})`);
  }
}

export async function getStaticSearchIndex(): Promise<CachedIndex> {
  if (cachedIndex) return cachedIndex;

  const [metaRes, postsRes, pagesRes] = await Promise.all([
    fetch("/search-meta.json", { credentials: "same-origin" }),
    fetch("/search-posts.json", { credentials: "same-origin" }),
    fetch("/search-pages.json", { credentials: "same-origin" }),
  ]);

  if (!metaRes.ok || !postsRes.ok || !pagesRes.ok) {
    throw new Error(
      `Could not load search data (HTTP ${metaRes.status}/${postsRes.status}/${pagesRes.status}). Run \`npm run search-index\` (or a full build) with VITE_WP_REST_BASE set.`,
    );
  }

  const metaFile = (await parseJsonOrExplain(metaRes, "search-meta.json")) as SearchMetaFile;
  const postsFile = (await parseJsonOrExplain(postsRes, "search-posts.json")) as SearchDocsFile;
  const pagesFile = (await parseJsonOrExplain(pagesRes, "search-pages.json")) as SearchDocsFile;

  const docs = [...(postsFile.documents ?? []), ...(pagesFile.documents ?? [])];
  const meta = metaFile.meta;

  const mini = new MiniSearch<SearchIndexDoc>({
    idField: "id",
    fields: ["title", "excerpt", "text"],
    storeFields: ["kind", "slug", "title", "excerpt"],
    searchOptions: {
      boost: { title: 2, excerpt: 1.5 },
      fuzzy: 0.2,
      prefix: true,
    },
  });

  mini.addAll(docs);
  cachedIndex = { engine: mini, meta };
  return cachedIndex;
}

export function searchStaticSite(
  engine: MiniSearch<SearchIndexDoc>,
  q: string,
): SearchHit[] {
  const term = q.trim();
  if (!term) return [];
  return engine.search(term).map((r) => ({
    kind: r.kind as SearchHit["kind"],
    slug: String(r.slug ?? ""),
    title: String(r.title ?? ""),
    excerpt: String(r.excerpt ?? ""),
  }));
}
