import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const root = join(import.meta.dirname, "..");
const dist = join(root, "dist");
const templatePath = join(dist, "index.html");
const template = readFileSync(templatePath, "utf8");

if (template.includes('property="og:title"')) {
  throw new Error("Prerender expected the built index.html to have no share tags yet");
}

const manifestPath = join(dist, ".vite", "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const serverEntry = pathToFileURL(join(dist, "server", "entry-server.js")).href;
const { caseChunkHeadLinks, renderPages } = await import(serverEntry);
const pages = await renderPages();
const assetsDir = join(dist, "assets");
const arrowFile = readdirSync(assetsDir).find(
  (name) => name.startsWith("hero-arrow-") && name.endsWith(".svg"),
);

function alignBundledAssets(html) {
  if (arrowFile === undefined) {
    return html;
  }

  return html.replaceAll(/\/assets\/hero-arrow-[^"']+/g, `/assets/${arrowFile}`);
}

function escapeText(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
}

function addCaseChunkLinks(html, pathname) {
  const links = caseChunkHeadLinks(pathname, manifest);
  if (links === "") {
    return html;
  }

  // After the entry stylesheet, so case rules come later in the cascade.
  // That matches the order the lazy chunk used when it appended its own link.
  const withLinks = html.replace(/\n[ \t]*<\/head>/, `\n    ${links}\n  </head>`);
  if (withLinks === html) {
    throw new Error("Prerender could not find the document head", {
      cause: { pathname },
    });
  }
  return withLinks;
}

for (const page of pages) {
  if (!/<title>[\s\S]*?<\/title>/.test(template)) {
    throw new Error("Prerender could not find the document title", {
      cause: { pathname: page.pathname },
    });
  }

  const titled = template.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${escapeText(page.title)}</title>\n    ${page.head}`,
  );

  const withBody = titled.replace(
    '<div id="root"></div>',
    `<div id="root">${alignBundledAssets(page.html)}</div>`,
  );
  if (withBody === titled) {
    throw new Error("Prerender could not find the root element", {
      cause: { pathname: page.pathname },
    });
  }

  const file = join(dist, page.output);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, addCaseChunkLinks(withBody, page.pathname));
  console.log(`prerendered ${page.pathname} -> ${page.output}`);
}

rmSync(join(dist, ".vite"), { recursive: true, force: true });
rmSync(join(dist, "server"), { recursive: true, force: true });
