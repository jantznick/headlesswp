/**
 * Unified data loading: uses the configured **CMS option** (`VITE_CMS_OPTION`) to call WordPress REST or Contentful.
 */
import * as cf from "./contentfulApi";
import { getCmsOption } from "./cmsOption";
import type { WpPage, WpPost } from "./wp";
import * as wp from "./wp";

export async function fetchPosts(restBase: string): Promise<WpPost[]> {
  return getCmsOption() === "contentful" ? cf.fetchPosts() : wp.fetchPosts(restBase);
}

export async function fetchPostBySlug(restBase: string, slug: string): Promise<WpPost | null> {
  return getCmsOption() === "contentful"
    ? cf.fetchPostBySlug(slug)
    : wp.fetchPostBySlug(restBase, slug);
}

export async function fetchPages(restBase: string): Promise<WpPage[]> {
  return getCmsOption() === "contentful" ? cf.fetchPages() : wp.fetchPages(restBase);
}

export async function fetchPageBySlug(restBase: string, slug: string): Promise<WpPage | null> {
  return getCmsOption() === "contentful"
    ? cf.fetchPageBySlug(slug)
    : wp.fetchPageBySlug(restBase, slug);
}
