import type { InitialBlogData } from "./blogTypes";
import type { WpPage, WpPost } from "./wp";

/** Optional: dev-only injection for testing; production static HTML does not embed this. */
export type ClientInitialData = {
  staticExport?: boolean;
  blog?: InitialBlogData;
  post?: WpPost;
  page?: WpPage;
  pagesNav?: WpPage[];
};
