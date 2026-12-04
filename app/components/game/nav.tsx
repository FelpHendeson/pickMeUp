"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type TabId = "base" | "heroes" | "tower" | "portal" | "more";

export type Route =
  | { name: "base" }
  | { name: "heroes" }
  | { name: "hero"; heroId: string }
  | { name: "tower" }
  | { name: "portal" }
  | { name: "more" }
  | { name: "infirmary" }
  | { name: "training" }
  | { name: "expeditions" }
  | { name: "dailyPortal" }
  | { name: "synthesis" }
  | { name: "jobs" }
  | { name: "inventory" }
  | { name: "missions" }
  | { name: "relics" }
  | { name: "library" }
  | { name: "settings" };

const TAB_OF: Record<Route["name"], TabId> = {
  base: "base",
  infirmary: "base",
  training: "base",
  expeditions: "base",
  dailyPortal: "base",
  synthesis: "portal",
  jobs: "base",
  heroes: "heroes",
  hero: "heroes",
  tower: "tower",
  portal: "portal",
  more: "more",
  inventory: "more",
  missions: "more",
  relics: "more",
  library: "more",
  settings: "more",
};

type NavValue = {
  route: Route;
  tab: TabId;
  go: (route: Route) => void;
  back: () => void;
  tabTo: (tab: TabId) => void;
};

const NavContext = createContext<NavValue | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<Route[]>([{ name: "base" }]);
  const route = stack[stack.length - 1];

  const scrollTop = () => {
    if (typeof window !== "undefined") window.requestAnimationFrame(() => window.scrollTo({ top: 0 }));
  };

  const go = useCallback((next: Route) => {
    setStack((current) => [...current, next]);
    scrollTop();
  }, []);

  const back = useCallback(() => {
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
    scrollTop();
  }, []);

  const tabTo = useCallback((tab: TabId) => {
    setStack([{ name: tab } as Route]);
    scrollTop();
  }, []);

  const value = useMemo<NavValue>(() => ({ route, tab: TAB_OF[route.name], go, back, tabTo }), [route, go, back, tabTo]);
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav(): NavValue {
  const value = useContext(NavContext);
  if (!value) throw new Error("useNav precisa de NavProvider");
  return value;
}

/** Converte alvos antigos (targetTab das trilhas/relatórios) em rotas da nova interface. */
export function routeFromLegacyTab(tab: string | undefined | null): Route {
  switch (tab) {
    case "tower":
      return { name: "tower" };
    case "heroes":
    case "formation":
      return { name: "heroes" };
    case "summon":
    case "recruitment":
      return { name: "portal" };
    case "expeditions":
      return { name: "expeditions" };
    case "inventory":
      return { name: "inventory" };
    case "missions":
      return { name: "missions" };
    case "relics":
      return { name: "relics" };
    case "library":
      return { name: "library" };
    case "settings":
    case "about":
      return { name: "settings" };
    default:
      return { name: "base" };
  }
}
