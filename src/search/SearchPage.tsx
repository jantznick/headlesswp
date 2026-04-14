import { useSearchParams } from "react-router-dom";

/** Markup template for `/search` (prerender + `npm run dev`). The built site runs search in `site-client.ts`, not here. */
export function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get("q")?.trim() ?? "";
  const hasQuery = Boolean(q);

  return (
    <div data-site-search-page>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 id="site-search-title" className="min-w-0 text-xl font-semibold text-zinc-900">
          {hasQuery ? <>Recent results for &quot;{q}&quot;</> : "Search"}
        </h1>
        <button
          type="button"
          id="site-search-archives-btn"
          data-site-full-search
          className={`cursor-pointer shrink-0 text-sm font-medium text-blue-700 underline hover:text-blue-800 ${hasQuery ? "" : "hidden"}`}
        >
          Search entire archives
        </button>
      </div>
      <p
        id="site-search-blurb"
        className={`mt-2 text-zinc-600 ${hasQuery ? "hidden" : ""}`}
      >
        Enter a word or phrase in the search box above.
      </p>
      <div
        id="site-search-built-index"
        className={`mt-4 min-h-[4rem] text-sm text-zinc-500 ${hasQuery ? "" : "hidden"}`}
      >
        {hasQuery ? "Searching…" : ""}
      </div>
      <div id="site-search-api" className="mt-8 hidden" hidden />
    </div>
  );
}
