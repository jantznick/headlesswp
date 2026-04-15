import { Route, Routes } from "react-router-dom";
import { getCmsOption, isCmsOptionConfigured } from "../lib/cmsOption";
import type { InitialBlogData } from "../lib/blogTypes";
import type { WpPage, WpPost } from "../lib/wp";
import { PrerenderDataProvider } from "../context/PrerenderDataContext";
import { SiteLayout } from "../layout/SiteLayout";
import { PostDetail } from "../posts/PostDetail";
import { PostList } from "../posts/PostList";
import { NotFound } from "../routes/NotFound";
import { SearchPage } from "../search/SearchPage";
import { WpPageDetail } from "../wp-pages/WpPageDetail";
import { isViteDev } from "../lib/viteEnv";
import { SetupHint } from "./SetupHint";

export type AppProps = {
  /** True when `scripts/prerender.tsx` passes pre-rendered props (no live WordPress in the browser). */
  staticExport?: boolean;
  initialBlog?: InitialBlogData;
  initialPost?: WpPost;
  initialPage?: WpPage;
  initialPagesNav?: WpPage[];
};

export function App({
  staticExport: staticExportProp,
  initialBlog,
  initialPost,
  initialPage,
  initialPagesNav,
}: AppProps = {}) {
  const isStaticExport = Boolean(staticExportProp);
  const cmsOption = getCmsOption();
  const devWpBase = isViteDev() ? ((typeof import.meta !== "undefined" && import.meta.env?.VITE_WP_REST_BASE) || "") : "";
  const restBase =
    isStaticExport ? "" : cmsOption === "wordpress" ? devWpBase : "";

  if (!isStaticExport && !isCmsOptionConfigured()) {
    return (
      <div className="min-h-screen bg-zinc-50 text-zinc-900">
        <main className="mx-auto max-w-3xl px-4 py-10">
          <SetupHint cmsOption={cmsOption} />
        </main>
      </div>
    );
  }

  return (
    <PrerenderDataProvider
      value={{
        initialPost,
        initialPage,
      }}
    >
      <Routes>
        <Route
          element={
            <SiteLayout
              cmsOption={cmsOption}
              restBase={restBase}
              initialPagesNav={initialPagesNav}
              staticExport={isStaticExport}
            />
          }
        >
          <Route
            index
            element={
              <PostList
                cmsOption={cmsOption}
                restBase={restBase}
                initialBlog={initialBlog}
                staticExport={isStaticExport}
              />
            }
          />
          <Route path="search" element={<SearchPage />} />
          <Route path="posts/:slug" element={<PostDetail />} />
          <Route path="pages/:slug" element={<WpPageDetail />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </PrerenderDataProvider>
  );
}
