import { sitePages } from "./sitePages.ts";
import type { PrerenderPage } from "./sitePages.ts";

export interface ResolvedHead {
  page: PrerenderPage;
  /** Path used in canonical and og:url. Unknown addresses keep their own path. */
  canonicalPath: string;
}

function normalizePathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

/**
 * Share card for the address the browser is showing.
 * Unknown addresses reuse the not-found card and stay noindex.
 */
export function headForPath(pathname: string): ResolvedHead | undefined {
  const normalized = normalizePathname(pathname);
  const pages = sitePages();
  const found = pages.find((page) => page.pathname === normalized);
  if (found !== undefined) {
    return { page: found, canonicalPath: found.pathname };
  }

  const missing = pages.find((page) => page.pathname === "/404");
  if (missing === undefined) {
    return undefined;
  }

  return { page: missing, canonicalPath: normalized === "" ? "/" : normalized };
}
