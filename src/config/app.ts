import identity from "../../app.identity.json";
export const appIdentity = identity;
export const appPages = [
  { key: "page-2", title: "Page 2", icon: "numeric-2-box-outline" },
  { key: "page-1", title: "Page 1", icon: "numeric-1-box-outline" },
  { key: "page-3", title: "Page 3", icon: "numeric-3-box-outline" },
] as const;
export const initialPageIndex = appPages.findIndex(page => page.key === "page-1");
