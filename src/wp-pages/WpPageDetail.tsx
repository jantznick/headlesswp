import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { WpHtmlContent } from "../components/WpHtmlContent";
import { usePrerenderRouteData } from "../context/PrerenderDataContext";
import type { SiteOutletContext } from "../lib/siteOutlet";
import { isViteDev } from "../lib/viteEnv";
import { fetchPageBySlug } from "../lib/siteContent";
import { pageTitleText, type WpPage } from "../lib/wp";

/** WordPress page at `/pages/:slug` — HTML from build-time `renderToString` only. */
export function WpPageDetail() {
  const { slug } = useParams();
  return <WpPageDetailBody key={slug ?? ""} />;
}

function WpPageDetailBody() {
  const { slug } = useParams();
  const { cmsOption, restBase, staticExport } = useOutletContext<SiteOutletContext>();
  const { initialPage } = usePrerenderRouteData();

  const [devPage, setDevPage] = useState<WpPage | null>(null);

  const serverPage =
    slug && initialPage && initialPage.slug === slug ? initialPage : null;
  const page = serverPage ?? devPage;

  useEffect(() => {
    if (serverPage || staticExport || !slug || !isViteDev()) {
      return;
    }
    if (cmsOption === "wordpress" && !restBase) {
      return;
    }
    let cancelled = false;
    fetchPageBySlug(restBase, slug)
      .then((p) => {
        if (!cancelled && p) setDevPage(p);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cmsOption, serverPage, staticExport, slug, restBase]);

  if (!slug) {
    return (
      <div>
        <p className="text-zinc-600">Invalid URL.</p>
        <Link to="/" className="mt-4 inline-block text-blue-700 underline">
          ← Home
        </Link>
      </div>
    );
  }

  if (!page) {
    if (isViteDev() && !staticExport && (cmsOption === "contentful" || restBase)) {
      return (
        <div className="space-y-4">
          <p className="text-sm text-zinc-500">Loading page…</p>
          <div className="h-48 animate-pulse rounded-xl bg-zinc-200" />
        </div>
      );
    }
    return (
      <div>
        <p className="text-zinc-600">We couldn&apos;t find that page.</p>
        <Link to="/" className="mt-4 inline-block text-blue-700 underline">
          ← Home
        </Link>
      </div>
    );
  }

  return (
    <article>
      <Link to="/" className="mb-6 inline-block text-sm text-blue-700 hover:underline">
        ← Home
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
        {pageTitleText(page)}
      </h1>
      <WpHtmlContent html={page.content.rendered} className="mt-8" />
    </article>
  );
}
