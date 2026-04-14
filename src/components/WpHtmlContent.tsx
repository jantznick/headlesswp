import { useMemo } from "react";
import { sanitizeWpHtml } from "../lib/sanitizeWpHtml";

type Props = {
  html: string;
  className?: string;
};

/**
 * WordPress returns HTML strings in `content.rendered`. React has no built-in “parse HTML
 * to elements” for arbitrary markup, so the supported pattern is `dangerouslySetInnerHTML`:
 * you assign a string to the DOM as HTML. React names it “dangerous” because unsanitized HTML
 * can run script or break the page if the source isn’t trusted.
 *
 * Here we **sanitize first** with an allowlist (`sanitizeWpHtml`), then pass the result to
 * `dangerouslySetInnerHTML`. That removes scripts, event handlers, disallowed tags, and bad URLs
 * before anything is inserted.
 */
export function WpHtmlContent({ html, className = "" }: Props) {
  const safe = useMemo(() => sanitizeWpHtml(html), [html]);

  return (
    <div
      className={`wp-html max-w-none text-zinc-800 leading-relaxed [&_a]:text-blue-700 [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-zinc-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold [&_li]:my-1 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-4 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6 ${className}`}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}
