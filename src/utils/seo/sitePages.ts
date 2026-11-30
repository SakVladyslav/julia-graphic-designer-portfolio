import { caseCopy, caseCopyById } from "../../constants/caseCopy.ts";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_OWNER, SITE_ROLE } from "../../constants/site.ts";

import { clampMetaDescription } from "./clampMetaDescription.ts";
import type { SharePage } from "./siteHeadTags.ts";

export interface PrerenderPage {
  pathname: string;
  /** Path inside `dist`, for example `projects/lovespace/index.html`. */
  output: string;
  title: string;
  share: SharePage;
}

function projectPage(id: string): PrerenderPage | undefined {
  const copy = caseCopyById(id);
  if (copy === undefined) {
    return undefined;
  }

  return {
    pathname: `/projects/${id}`,
    output: `projects/${id}/index.html`,
    title: copy.title,
    share: {
      title: copy.title,
      description: clampMetaDescription(copy.description),
      imageFile: OG_IMAGE.file,
      imageAlt: copy.imageAlt,
    },
  };
}

/**
 * Every public address and its share card.
 * Reads share copy only, so the browser bundle does not carry the case bodies.
 */
export function sitePages(): readonly PrerenderPage[] {
  const home: PrerenderPage = {
    pathname: "/",
    output: "index.html",
    title: SITE_OWNER,
    share: {
      title: SITE_OWNER,
      description: SITE_DESCRIPTION,
      imageFile: OG_IMAGE.file,
      imageAlt: OG_IMAGE.alt,
      jobTitle: SITE_ROLE,
    },
  };

  const projects = caseCopy.flatMap((item) => {
    const page = projectPage(item.id);
    return page === undefined ? [] : [page];
  });

  const notFound: PrerenderPage = {
    pathname: "/404",
    output: "404.html",
    title: `Page not found — ${SITE_OWNER}`,
    share: {
      title: `Page not found — ${SITE_OWNER}`,
      description: "This page does not exist.",
      imageFile: OG_IMAGE.file,
      imageAlt: OG_IMAGE.alt,
      robots: "noindex",
    },
  };

  return [home, ...projects, notFound];
}
