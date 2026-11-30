import { caseCopy } from "../../constants/caseCopy.ts";
import { listProjectCases } from "../../constants/projectCases.ts";
import { publishedProjectIds } from "../../constants/publishedProjectIds.ts";

import { assertCaseIdsLocked } from "./caseIdsLock.ts";
import { sitePages } from "./sitePages.ts";
import type { PrerenderPage } from "./sitePages.ts";

/**
 * Pages written at build time. One file per address a crawler can request.
 * Imports every case body for the id lock, so only the build may call it.
 */
export function prerenderPages(): readonly PrerenderPage[] {
  assertCaseIdsLocked(
    publishedProjectIds(),
    listProjectCases().map((projectCase) => projectCase.id),
    caseCopy.map((item) => item.id),
  );

  return sitePages();
}
