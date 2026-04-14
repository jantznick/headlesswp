import { useSearchParams } from "react-router-dom";

/**
 * GET form to `/search` — works with zero JavaScript on the deployed static site.
 */
export function HeaderSearch() {
  const [params] = useSearchParams();
  const q = params.get("q") ?? "";

  return (
    <form
      method="get"
      action="/search"
      className="flex min-w-[10rem] max-w-md flex-1 flex-wrap items-center gap-2"
      role="search"
    >
      <label htmlFor="site-search" className="sr-only">
        Search
      </label>
      <input
        id="site-search"
        type="search"
        name="q"
        defaultValue={q}
        placeholder="Search…"
        className="min-w-0 flex-1 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
      <button
        type="submit"
        className="shrink-0 rounded-md bg-zinc-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-900"
      >
        Search
      </button>
    </form>
  );
}
