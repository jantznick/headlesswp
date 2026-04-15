import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { HeaderSearch } from "../components/HeaderSearch";
import type { CmsOption } from "../lib/cmsOption";
import type { SiteOutletContext } from "../lib/siteOutlet";
import { fetchPages } from "../lib/siteContent";
import { isViteDev } from "../lib/viteEnv";
import { pageTitleText, type WpPage } from "../lib/wp";

type Props = {
  cmsOption: CmsOption;
  restBase: string;
  initialPagesNav?: WpPage[];
  staticExport: boolean;
};

export function SiteLayout({ cmsOption, restBase, initialPagesNav, staticExport }: Props) {
  const [pages, setPages] = useState<WpPage[] | null>(() =>
    initialPagesNav !== undefined ? initialPagesNav : null,
  );

  useEffect(() => {
    if (staticExport || initialPagesNav !== undefined) return;
    if (!isViteDev()) return;
    if (cmsOption === "wordpress" && !restBase) return;

    let cancelled = false;
    fetchPages(restBase)
      .then((list) => {
        if (!cancelled) setPages(list);
      })
      .catch(() => {
        if (!cancelled) setPages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [cmsOption, restBase, initialPagesNav, staticExport]);

  const outletContext: SiteOutletContext = { cmsOption, restBase, staticExport };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-4 px-4 py-4">
          <Link
            to="/"
            className="shrink-0 text-lg font-semibold tracking-tight text-zinc-900 hover:text-blue-700"
          >
            Home
          </Link>
          <HeaderSearch />
          <nav className="flex flex-wrap items-center justify-end gap-4 text-sm sm:ml-auto">
            {pages === null ? (
              <span className="text-zinc-400">…</span>
            ) : (
              pages.map((p) => (
                <Link
                  key={p.id}
                  to={`/pages/${p.slug}`}
                  className="text-zinc-700 hover:text-blue-700"
                >
                  {pageTitleText(p)}
                </Link>
              ))
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Outlet context={outletContext} />
      </main>
    </div>
  );
}
