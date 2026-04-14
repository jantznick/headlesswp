import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app/App";
import type { ClientInitialData } from "./lib/initialData";
import "./index.css";

/**
 * Dev-only entry: full React app for `npm run dev` (live WordPress, fast refresh).
 * Production static HTML does **not** load this file — only `site-client.ts` is included.
 */
declare global {
  interface Window {
    __INITIAL_DATA__?: ClientInitialData;
  }
}

const el = document.getElementById("root");
if (!el) throw new Error("Root element #root not found");

const data = window.__INITIAL_DATA__;
const tree = (
  <StrictMode>
    <BrowserRouter>
      <App
        staticExport={data?.staticExport}
        initialBlog={data?.blog}
        initialPost={data?.post}
        initialPage={data?.page}
        initialPagesNav={data?.pagesNav}
      />
    </BrowserRouter>
  </StrictMode>
);

createRoot(el).render(tree);
