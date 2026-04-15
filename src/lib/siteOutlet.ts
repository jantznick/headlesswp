import type { CmsOption } from "./cmsOption";

export type SiteOutletContext = {
  /** Configured content source (`VITE_CMS_OPTION`). */
  cmsOption: CmsOption;
  /**
   * WordPress REST base — only used in dev when `cmsOption` is `wordpress`.
   * Empty for static export or when using Contentful (tokens are read from env, not passed here).
   */
  restBase: string;
  /** True for HTML produced by `scripts/prerender.tsx` — prerender payload embedded, no direct CMS calls. */
  staticExport: boolean;
};
