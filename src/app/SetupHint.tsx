import { useEffect, useState } from "react";
import type { CmsOption } from "../lib/cmsOption";

type Props = {
  cmsOption: CmsOption;
};

export function SetupHint({ cmsOption }: Props) {
  const [copied, setCopied] = useState(false);
  const wpExample =
    "VITE_CMS_OPTION=wordpress\nVITE_WP_REST_BASE=https://public-api.wordpress.com/wp/v2/sites/yoursite.wordpress.com";
  const cfExample =
    "VITE_CMS_OPTION=contentful\nVITE_CONTENTFUL_SPACE_ID=…\nVITE_CONTENTFUL_ACCESS_TOKEN=…";

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  if (cmsOption === "contentful") {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
        <p className="font-medium">Configure the Contentful option</p>
        <p className="mt-2 text-sm text-amber-900/90">
          In <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env</code>, set{" "}
          <code className="rounded bg-amber-100 px-1 font-mono text-xs">VITE_CMS_OPTION=contentful</code> and your
          Contentful space id and Delivery API token (see README). Restart{" "}
          <code className="font-mono text-xs">npm run dev</code> after changing env vars.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <code className="block flex-1 min-w-[12rem] whitespace-pre-wrap rounded-lg bg-amber-100/80 px-3 py-2 font-mono text-xs">
            {cfExample}
          </code>
          <button
            type="button"
            className="rounded-lg bg-amber-800 px-3 py-2 text-sm font-medium text-white hover:bg-amber-900"
            onClick={async () => {
              await navigator.clipboard.writeText(cfExample);
              setCopied(true);
            }}
          >
            {copied ? "Copied" : "Copy example"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
      <p className="font-medium">Configure the WordPress option</p>
      <p className="mt-2 text-sm text-amber-900/90">
        Create a <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env</code> file in the
        project root and set{" "}
        <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">VITE_WP_REST_BASE</code> to the URL
        of your site&apos;s <code className="font-mono text-xs">/wp/v2</code> API root (no trailing slash). Restart{" "}
        <code className="font-mono text-xs">npm run dev</code> after changing env vars.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <code className="block flex-1 min-w-[12rem] whitespace-pre-wrap rounded-lg bg-amber-100/80 px-3 py-2 font-mono text-xs">
          {wpExample}
        </code>
        <button
          type="button"
          className="rounded-lg bg-amber-800 px-3 py-2 text-sm font-medium text-white hover:bg-amber-900"
          onClick={async () => {
            await navigator.clipboard.writeText(wpExample);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy example"}
        </button>
      </div>
    </div>
  );
}
