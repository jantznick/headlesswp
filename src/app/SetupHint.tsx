import { useEffect, useState } from "react";

export function SetupHint() {
  const [copied, setCopied] = useState(false);
  const example =
    "VITE_WP_REST_BASE=https://public-api.wordpress.com/wp/v2/sites/learningphp823051627.wordpress.com";

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
      <p className="font-medium">Add your WordPress REST base</p>
      <p className="mt-2 text-sm text-amber-900/90">
        Create a <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env</code>{" "}
        file in the project root and set{" "}
        <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
          VITE_WP_REST_BASE
        </code>{" "}
        to the URL of your site&apos;s <code className="font-mono text-xs">/wp/v2</code> API root
        (no trailing slash). Restart <code className="font-mono text-xs">npm run dev</code> after
        changing env vars.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <code className="block flex-1 min-w-[12rem] rounded-lg bg-amber-100/80 px-3 py-2 font-mono text-xs">
          {example}
        </code>
        <button
          type="button"
          className="rounded-lg bg-amber-800 px-3 py-2 text-sm font-medium text-white hover:bg-amber-900"
          onClick={async () => {
            await navigator.clipboard.writeText(example);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy example"}
        </button>
      </div>
    </div>
  );
}
