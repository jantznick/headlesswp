import sanitizeHtml from "sanitize-html";

/**
 * Allowlist for WordPress `content.rendered` HTML before it touches the DOM.
 * Strips scripts, iframes, event handlers, javascript: URLs, and unknown tags.
 */
const options: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "strong",
    "em",
    "b",
    "i",
    "s",
    "u",
    "blockquote",
    "code",
    "pre",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "ul",
    "ol",
    "li",
    "a",
    "img",
    "figure",
    "figcaption",
    "span",
    "div",
    "hr",
    "table",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel", "name", "class"],
    img: ["src", "alt", "width", "height", "class", "srcset", "sizes", "loading"],
    th: ["colspan", "rowspan", "scope", "class"],
    td: ["colspan", "rowspan", "class"],
    "*": ["class", "id"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
  transformTags: {
    a: (_tag, attribs) => {
      const next = { ...attribs };
      if (next.target === "_blank") {
        next.rel = "noopener noreferrer";
      }
      return { tagName: "a", attribs: next };
    },
  },
};

/** Safe HTML string suitable for `dangerouslySetInnerHTML` after this pass. */
export function sanitizeWpHtml(html: string): string {
  return sanitizeHtml(html, options);
}
