import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { CmsOption } from "../lib/cmsOption";
import type { InitialBlogData } from "../lib/blogTypes";
import { fetchPosts } from "../lib/siteContent";
import { isViteDev } from "../lib/viteEnv";
import { excerptText, formatPostDate, titleText, type WpPost } from "../lib/wp";

type ListState =
  | { status: "loading" }
  | { status: "ready"; posts: WpPost[] }
  | { status: "error"; message: string };

type Props = {
  cmsOption: CmsOption;
  restBase: string;
  initialBlog?: InitialBlogData;
  staticExport: boolean;
};

function stateFromInitial(initial?: InitialBlogData): ListState {
  if (!initial) return { status: "loading" };
  if (initial.status === "error") return { status: "error", message: initial.message };
  return { status: "ready", posts: initial.posts };
}

/** Home route: list of blog posts */
export function PostList({ cmsOption, restBase, initialBlog, staticExport }: Props) {
  const [state, setState] = useState<ListState>(() => stateFromInitial(initialBlog));

  useEffect(() => {
    if (initialBlog) return;
    if (staticExport) {
      setState({
        status: "error",
        message: "No embedded post list — run a full static build with WordPress configured for prerender.",
      });
      return;
    }
    if (!isViteDev()) {
      setState({
        status: "error",
        message: "Load a prerendered home page or run the dev server with the right CMS env vars.",
      });
      return;
    }
    if (cmsOption === "wordpress" && !restBase) {
      setState({
        status: "error",
        message: "Set VITE_WP_REST_BASE for local dev, or load a prerendered home page.",
      });
      return;
    }

    let cancelled = false;
    setState({ status: "loading" });

    fetchPosts(restBase)
      .then((posts) => {
        if (!cancelled) setState({ status: "ready", posts });
      })
      .catch((e: unknown) => {
        if (!cancelled)
          setState({
            status: "error",
            message: e instanceof Error ? e.message : String(e),
          });
      });

    return () => {
      cancelled = true;
    };
  }, [cmsOption, restBase, initialBlog, staticExport]);

  if (state.status === "error") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-950">
        <p className="font-medium">Could not load posts</p>
        <p className="mt-2 font-mono text-sm">{state.message}</p>
        {isViteDev() && cmsOption === "wordpress" && (
          <p className="mt-4 text-sm text-red-900/80">
            In dev, ensure <code className="rounded bg-red-100 px-1 font-mono">VITE_WP_REST_BASE</code> is set and
            the site allows REST access from your origin.
          </p>
        )}
        {isViteDev() && cmsOption === "contentful" && (
          <p className="mt-4 text-sm text-red-900/80">
            In dev, ensure Contentful <code className="rounded bg-red-100 px-1 font-mono">VITE_*</code> vars are set
            (see README).
          </p>
        )}
      </div>
    );
  }

  if (state.status === "loading") {
    return (
      <div className="space-y-4">
        <div className="h-6 w-40 animate-pulse rounded bg-zinc-200" />
        <div className="h-24 animate-pulse rounded-xl bg-zinc-200" />
        <div className="h-24 animate-pulse rounded-xl bg-zinc-200" />
      </div>
    );
  }

  if (state.posts.length === 0) {
    return (
      <p className="text-zinc-600">
        No posts yet — add content in your CMS and rebuild the static site.
      </p>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Posts</h1>
      <ul className="mt-8 space-y-10">
        {state.posts.map((post) => (
          <li key={post.id}>
            <article>
              <h2 className="text-xl font-semibold text-zinc-900">
                <Link to={`/posts/${post.slug}`} className="hover:text-blue-700">
                  {titleText(post)}
                </Link>
              </h2>
              <time
                className="mt-1 block text-sm text-zinc-500"
                dateTime={post.date}
                suppressHydrationWarning
              >
                {formatPostDate(post.date)}
              </time>
              <p className="mt-3 text-zinc-700 leading-relaxed">{excerptText(post)}</p>
              <Link
                to={`/posts/${post.slug}`}
                className="mt-3 inline-block text-sm font-medium text-blue-700 hover:underline"
              >
                Read more
              </Link>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
