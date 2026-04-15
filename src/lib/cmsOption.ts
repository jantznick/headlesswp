/**
 * Which backend supplies posts/pages: a **build-time / dev config option**, not a runtime toggle.
 * Set `VITE_CMS_OPTION=wordpress` (default) or `VITE_CMS_OPTION=contentful`.
 */
export type CmsOption = "wordpress" | "contentful";

function readEnv(key: string): string {
  if (typeof process !== "undefined" && process.env && process.env[key] !== undefined) {
    return String(process.env[key]).trim();
  }
  if (typeof import.meta !== "undefined" && import.meta.env && key in import.meta.env) {
    return String((import.meta.env as Record<string, string | undefined>)[key] ?? "").trim();
  }
  return "";
}

export function getCmsOption(): CmsOption {
  const v = readEnv("VITE_CMS_OPTION").toLowerCase();
  return v === "contentful" ? "contentful" : "wordpress";
}

/** Dev / prerender: required env vars present for the selected CMS option. */
export function isCmsOptionConfigured(): boolean {
  if (getCmsOption() === "wordpress") {
    return Boolean(readEnv("VITE_WP_REST_BASE"));
  }
  return Boolean(readEnv("VITE_CONTENTFUL_SPACE_ID") && readEnv("VITE_CONTENTFUL_ACCESS_TOKEN"));
}
