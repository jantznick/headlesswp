import type { WpPost } from "./wp";

/** Snapshot used for prerender and for the dev React app */
export type InitialBlogData =
  | { status: "ready"; posts: WpPost[] }
  | { status: "error"; message: string };
