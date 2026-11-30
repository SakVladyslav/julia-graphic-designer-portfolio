import { describe, expect, it } from "vitest";

import { caseChunkHeadLinks } from "../../../utils/ssr/caseChunkHeadLinks";

const manifest = {
  "index.html": {
    file: "assets/index-aaa.js",
    name: "index",
    src: "index.html",
    isEntry: true,
    dynamicImports: ["src/pages/project/ProjectCasePage.tsx"],
    css: ["assets/index-aaa.css"],
  },
  "src/pages/project/ProjectCasePage.tsx": {
    file: "assets/ProjectCasePage-bbb.js",
    name: "ProjectCasePage",
    src: "src/pages/project/ProjectCasePage.tsx",
    isDynamicEntry: true,
    imports: ["_case-only-ccc.js", "index.html"],
    css: ["assets/ProjectCasePage-bbb.css"],
  },
  "_case-only-ccc.js": {
    file: "assets/case-only-ccc.js",
    css: ["assets/case-only-ccc.css"],
  },
};

describe("caseChunkHeadLinks", () => {
  it("links the case chunk CSS from the manifest on a project route", () => {
    const links = caseChunkHeadLinks("/projects/lovespace", manifest);

    expect(links).toContain('<link rel="stylesheet" crossorigin href="/assets/case-only-ccc.css">');
    expect(links).toContain(
      '<link rel="stylesheet" crossorigin href="/assets/ProjectCasePage-bbb.css">',
    );
    expect(links).toContain(
      '<link rel="modulepreload" crossorigin href="/assets/ProjectCasePage-bbb.js">',
    );
    expect(links).not.toContain("index-aaa.css");
    expect(links).not.toContain("<style");
    expect(links).not.toContain("<script");
  });

  it("leaves the home page and the missing page without the case CSS", () => {
    expect(caseChunkHeadLinks("/", manifest)).toBe("");
    expect(caseChunkHeadLinks("/404", manifest)).toBe("");
  });

  it("refuses a project route when the manifest has no case chunk", () => {
    expect(() => caseChunkHeadLinks("/projects/lovespace", {})).toThrow(
      "Vite manifest has no ProjectCasePage chunk",
    );
  });
});
