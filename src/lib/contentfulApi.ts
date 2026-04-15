/**
 * Contentful Delivery API → same `WpPost` / `WpPage` shapes as WordPress (HTML in `*.rendered`).
 */
import { documentToHtmlString } from "@contentful/rich-text-html-renderer";
import type { Document } from "@contentful/rich-text-types";
import type { WpPage, WpPost } from "./wp";

function readEnv(key: string): string {
  if (typeof process !== "undefined" && process.env && process.env[key] !== undefined) {
    return String(process.env[key]).trim();
  }
  if (typeof import.meta !== "undefined" && import.meta.env && key in import.meta.env) {
    return String((import.meta.env as Record<string, string | undefined>)[key] ?? "").trim();
  }
  return "";
}

function spaceId(): string {
  return readEnv("VITE_CONTENTFUL_SPACE_ID");
}

function accessToken(): string {
  return readEnv("VITE_CONTENTFUL_ACCESS_TOKEN");
}

function environment(): string {
  return readEnv("VITE_CONTENTFUL_ENVIRONMENT") || "master";
}

function locale(): string {
  return readEnv("VITE_CONTENTFUL_LOCALE") || "en-US";
}

function postContentType(): string {
  return readEnv("VITE_CONTENTFUL_POST_CONTENT_TYPE") || "sitePost";
}

function pageContentType(): string {
  return readEnv("VITE_CONTENTFUL_PAGE_CONTENT_TYPE") || "sitePage";
}

function entriesUrl(): string {
  const s = spaceId();
  const e = environment();
  return `https://cdn.contentful.com/spaces/${s}/environments/${e}/entries`;
}

function stableNumericId(sysId: string): number {
  let h = 0;
  for (let i = 0; i < sysId.length; i++) {
    h = (Math.imul(31, h) + sysId.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Resolve localized field or plain value from Contentful `fields`. */
function fieldVal<T>(raw: unknown, loc: string): T | undefined {
  if (raw == null) return undefined;
  if (typeof raw === "object" && raw !== null && "nodeType" in raw && (raw as Document).nodeType === "document") {
    return raw as T;
  }
  if (typeof raw === "object" && !Array.isArray(raw)) {
    const o = raw as Record<string, T>;
    if (loc in o) return o[loc];
    const keys = Object.keys(o);
    if (keys.length === 1) return o[keys[0]];
  }
  return raw as T;
}

function richTextToHtml(doc: unknown): string {
  if (doc == null) return "";
  if (typeof doc === "object" && doc !== null && "nodeType" in doc && (doc as Document).nodeType === "document") {
    return documentToHtmlString(doc as Document);
  }
  return "";
}

type CfEntry = {
  sys: { id: string };
  fields: Record<string, unknown>;
};

type CfCollection = { items: CfEntry[] };

async function fetchCollection(params: Record<string, string>): Promise<CfCollection> {
  const token = accessToken();
  if (!token) throw new Error("VITE_CONTENTFUL_ACCESS_TOKEN is not set");
  const url = new URL(entriesUrl());
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  url.searchParams.set("access_token", token);
  const res = await fetch(url.toString());
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Contentful ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json() as Promise<CfCollection>;
}

function mapPost(entry: CfEntry, loc: string): WpPost {
  const f = entry.fields;
  const title = String(fieldVal<string>(f.title, loc) ?? "");
  const slug = String(fieldVal<string>(f.slug, loc) ?? "");
  const excerptRaw = fieldVal<string>(f.excerpt, loc) ?? "";
  const dateRaw = fieldVal<string>(f.publishedDate, loc);
  const date =
    dateRaw && !Number.isNaN(Date.parse(dateRaw))
      ? new Date(dateRaw).toISOString()
      : new Date().toISOString();
  const bodyDoc = f.body;
  const html = richTextToHtml(bodyDoc);

  return {
    id: stableNumericId(entry.sys.id),
    slug,
    date,
    title: { rendered: title },
    excerpt: { rendered: excerptRaw },
    link: `/posts/${slug}`,
    content: { rendered: html },
  };
}

function mapPage(entry: CfEntry, loc: string): WpPage {
  const f = entry.fields;
  const title = String(fieldVal<string>(f.title, loc) ?? "");
  const slug = String(fieldVal<string>(f.slug, loc) ?? "");
  const html = richTextToHtml(f.body);

  return {
    id: stableNumericId(entry.sys.id),
    slug,
    title: { rendered: title },
    content: { rendered: html },
    link: `/pages/${slug}`,
  };
}

export async function fetchPosts(): Promise<WpPost[]> {
  if (!spaceId()) throw new Error("VITE_CONTENTFUL_SPACE_ID is not set");
  const loc = locale();
  const ct = postContentType();
  const data = await fetchCollection({
    content_type: ct,
    order: "-fields.publishedDate",
    limit: "100",
  });
  return data.items.map((e) => mapPost(e, loc));
}

export async function fetchPostBySlug(slug: string): Promise<WpPost | null> {
  if (!spaceId()) throw new Error("VITE_CONTENTFUL_SPACE_ID is not set");
  const loc = locale();
  const ct = postContentType();
  const data = await fetchCollection({
    content_type: ct,
    "fields.slug": slug,
    limit: "1",
  });
  const entry = data.items[0];
  return entry ? mapPost(entry, loc) : null;
}

export async function fetchPages(): Promise<WpPage[]> {
  if (!spaceId()) throw new Error("VITE_CONTENTFUL_SPACE_ID is not set");
  const loc = locale();
  const ct = pageContentType();
  const data = await fetchCollection({
    content_type: ct,
    order: "sys.createdAt",
    limit: "100",
  });
  return data.items.map((e) => mapPage(e, loc));
}

export async function fetchPageBySlug(slug: string): Promise<WpPage | null> {
  if (!spaceId()) throw new Error("VITE_CONTENTFUL_SPACE_ID is not set");
  const loc = locale();
  const ct = pageContentType();
  const data = await fetchCollection({
    content_type: ct,
    "fields.slug": slug,
    limit: "1",
  });
  const entry = data.items[0];
  return entry ? mapPage(entry, loc) : null;
}
