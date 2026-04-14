export type SiteOutletContext = {
  /**
   * WordPress REST base — only used in dev (`import.meta.env.DEV`) for convenience.
   * Omitted/empty for static export HTML (WordPress is not exposed to the browser).
   */
  restBase: string;
  /** True for HTML produced by `scripts/prerender.tsx` — prerender payload embedded, no direct WP calls. */
  staticExport: boolean;
};
