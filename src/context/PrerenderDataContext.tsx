import { createContext, useContext } from "react";
import type { WpPage, WpPost } from "../lib/wp";

export type PrerenderRouteData = {
  initialPost?: WpPost;
  initialPage?: WpPage;
};

const PrerenderDataContext = createContext<PrerenderRouteData>({});

export function PrerenderDataProvider({
  value,
  children,
}: {
  value: PrerenderRouteData;
  children: React.ReactNode;
}) {
  return (
    <PrerenderDataContext.Provider value={value}>{children}</PrerenderDataContext.Provider>
  );
}

export function usePrerenderRouteData(): PrerenderRouteData {
  return useContext(PrerenderDataContext);
}
