/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Which CMS backend supplies content: `wordpress` (default) or `contentful`.
   * Build and dev use the matching loaders and env vars.
   */
  readonly VITE_CMS_OPTION?: string;
  /** Dev only: WordPress REST base for live fetches. Not embedded in static export HTML. */
  readonly VITE_WP_REST_BASE: string;
  readonly VITE_CONTENTFUL_SPACE_ID?: string;
  readonly VITE_CONTENTFUL_ACCESS_TOKEN?: string;
  readonly VITE_CONTENTFUL_ENVIRONMENT?: string;
  readonly VITE_CONTENTFUL_LOCALE?: string;
  readonly VITE_CONTENTFUL_POST_CONTENT_TYPE?: string;
  readonly VITE_CONTENTFUL_PAGE_CONTENT_TYPE?: string;
  /** Optional origin of the Express app (`/api/search`). Same host as static files → leave unset. */
  readonly VITE_PUBLIC_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
