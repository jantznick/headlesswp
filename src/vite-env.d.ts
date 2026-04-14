/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Dev only: WordPress REST base for live fetches. Not embedded in static export HTML. */
  readonly VITE_WP_REST_BASE: string;
  /** Optional origin of the Express app (`/api/search`). Same host as static files → leave unset. */
  readonly VITE_PUBLIC_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
