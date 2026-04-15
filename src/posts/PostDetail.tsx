import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { WpHtmlContent } from "../components/WpHtmlContent";
import { usePrerenderRouteData } from "../context/PrerenderDataContext";
import type { SiteOutletContext } from "../lib/siteOutlet";
import { isViteDev } from "../lib/viteEnv";
import { fetchPostBySlug } from "../lib/siteContent";
import { formatPostDate, titleText, type WpPost } from "../lib/wp";

/**
 * Post body is produced at build time (`renderToString`) from WordPress data.
 * No loading/error UI for that path — only plain markup from the fetched post object.
 * DEV-only: if you open a post without embedded data, one fetch fills the view for local testing.
 */
export function PostDetail() {
  const { slug } = useParams();
  return <PostDetailBody key={slug ?? ""} />;
}

function PostDetailBody() {
  const { slug } = useParams();
  const { cmsOption, restBase, staticExport } = useOutletContext<SiteOutletContext>();
  const { initialPost } = usePrerenderRouteData();

  const [devPost, setDevPost] = useState<WpPost | null>(null);

  const serverPost =
    slug && initialPost && initialPost.slug === slug ? initialPost : null;
  const post = serverPost ?? devPost;

  useEffect(() => {
    if (serverPost || staticExport || !slug || !isViteDev()) {
      return;
    }
    if (cmsOption === "wordpress" && !restBase) {
      return;
    }
    let cancelled = false;
    fetchPostBySlug(restBase, slug)
      .then((p) => {
        if (!cancelled && p) setDevPost(p);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cmsOption, serverPost, staticExport, slug, restBase]);

  if (!slug) {
    return (
      <div>
        <p className="text-zinc-600">Invalid URL.</p>
        <Link to="/" className="mt-4 inline-block text-blue-700 underline">
          ← Back to posts
        </Link>
      </div>
    );
  }

  if (!post) {
    if (isViteDev() && !staticExport && (cmsOption === "contentful" || restBase)) {
      return (
        <div className="space-y-4">
          <p className="text-sm text-zinc-500">Loading post…</p>
          <div className="h-40 animate-pulse rounded-xl bg-zinc-200" />
        </div>
      );
    }
    return (
      <div>
        <p className="text-zinc-600">We couldn&apos;t find that post.</p>
        <Link to="/" className="mt-4 inline-block text-blue-700 underline">
          ← Back to posts
        </Link>
      </div>
    );
  }

  const body = post.content?.rendered;

  return (
    <article>
      <Link to="/" className="mb-6 inline-block text-sm text-blue-700 hover:underline">
        ← All posts
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
        {titleText(post)}
      </h1>
      <time
        className="mt-2 block text-sm text-zinc-500"
        dateTime={post.date}
        suppressHydrationWarning
      >
        {formatPostDate(post.date)}
      </time>
      {body ? (
        <WpHtmlContent html={body} className="mt-8" />
      ) : (
        <p className="mt-8 text-zinc-600">No content available for this post.</p>
      )}
    </article>
  );
}
