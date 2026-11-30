const PROJECT_CASE_PAGE = "src/pages/project/ProjectCasePage.tsx";

interface ManifestChunk {
  readonly file: string;
  readonly src?: string;
  readonly isEntry?: boolean;
  readonly css?: readonly string[];
  readonly imports?: readonly string[];
}

interface ClientManifest {
  readonly [key: string]: ManifestChunk;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readStringList(value: unknown, key: string, field: string): readonly string[] | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (!Array.isArray(value)) {
    throw new Error("Vite manifest field is not a list", { cause: { key, field } });
  }

  const items: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") {
      throw new Error("Vite manifest field is not a list of strings", { cause: { key, field } });
    }
    items.push(item);
  }
  return items;
}

function readChunk(key: string, raw: unknown): ManifestChunk {
  if (!isRecord(raw) || typeof raw.file !== "string") {
    throw new Error("Vite manifest chunk is missing its file", { cause: { key } });
  }

  if (raw.src !== undefined && typeof raw.src !== "string") {
    throw new Error("Vite manifest chunk src is not a string", { cause: { key } });
  }

  if (raw.isEntry !== undefined && typeof raw.isEntry !== "boolean") {
    throw new Error("Vite manifest chunk isEntry is not a boolean", { cause: { key } });
  }

  const css = readStringList(raw.css, key, "css");
  const imports = readStringList(raw.imports, key, "imports");
  return {
    file: raw.file,
    ...(typeof raw.src === "string" ? { src: raw.src } : {}),
    ...(raw.isEntry === true ? { isEntry: true } : {}),
    ...(css === undefined ? {} : { css }),
    ...(imports === undefined ? {} : { imports }),
  };
}

function readClientManifest(value: unknown): ClientManifest {
  if (!isRecord(value)) {
    throw new Error("Vite manifest is not an object");
  }

  const manifest: Record<string, ManifestChunk> = {};
  for (const [key, raw] of Object.entries(value)) {
    manifest[key] = readChunk(key, raw);
  }
  return manifest;
}

function isProjectCasePath(pathname: string): boolean {
  return /^\/projects\/[^/]+$/.test(pathname);
}

function requireChunk(manifest: ClientManifest, key: string): ManifestChunk {
  const chunk = manifest[key];
  if (chunk === undefined) {
    throw new Error("Vite manifest is missing a chunk", { cause: { key } });
  }
  return chunk;
}

function findCaseChunkKey(manifest: ClientManifest): string {
  for (const [key, chunk] of Object.entries(manifest)) {
    if (chunk.src === PROJECT_CASE_PAGE || key === PROJECT_CASE_PAGE) {
      return key;
    }
  }

  throw new Error("Vite manifest has no ProjectCasePage chunk");
}

function entryKeys(manifest: ClientManifest): string[] {
  const keys: string[] = [];
  for (const [key, chunk] of Object.entries(manifest)) {
    if (chunk.isEntry === true) {
      keys.push(key);
    }
  }
  return keys;
}

function walkChunks(manifest: ClientManifest, key: string, seen: Set<string>): ManifestChunk[] {
  if (seen.has(key)) {
    return [];
  }
  seen.add(key);

  const chunk = requireChunk(manifest, key);
  const nested = (chunk.imports ?? []).flatMap((imported) => walkChunks(manifest, imported, seen));
  return [...nested, chunk];
}

function chunksFrom(manifest: ClientManifest, roots: readonly string[]): ManifestChunk[] {
  const seen = new Set<string>();
  const chunks: ManifestChunk[] = [];
  for (const root of roots) {
    chunks.push(...walkChunks(manifest, root, seen));
  }
  return chunks;
}

function unique(files: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const file of files) {
    if (seen.has(file)) {
      continue;
    }
    seen.add(file);
    result.push(file);
  }
  return result;
}

function assetHref(file: string): string {
  const href = file.startsWith("/") ? file : `/${file}`;
  return href.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function stylesheetLink(file: string): string {
  return `<link rel="stylesheet" crossorigin href="${assetHref(file)}">`;
}

function modulepreloadLink(file: string): string {
  return `<link rel="modulepreload" crossorigin href="${assetHref(file)}">`;
}

/**
 * Head links for the lazy project-case chunk, taken from the Vite client manifest.
 * Entry CSS is already in the built HTML, so those files are left out.
 * Home, 404, and any other non-case route get an empty string.
 */
export function caseChunkHeadLinks(pathname: string, manifestSource: unknown): string {
  const manifest = readClientManifest(manifestSource);
  if (!isProjectCasePath(pathname)) {
    return "";
  }

  const caseKey = findCaseChunkKey(manifest);
  const entryChunks = chunksFrom(manifest, entryKeys(manifest));
  const entryCss = new Set(entryChunks.flatMap((chunk) => chunk.css ?? []));
  const entryFiles = new Set(entryChunks.map((chunk) => chunk.file));
  const caseChunks = chunksFrom(manifest, [caseKey]);
  const stylesheets = unique(
    caseChunks.flatMap((chunk) => chunk.css ?? []).filter((file) => !entryCss.has(file)),
  );
  if (stylesheets.length === 0) {
    throw new Error("Vite manifest ProjectCasePage chunk has no CSS");
  }

  const scripts = unique(
    caseChunks
      .map((chunk) => chunk.file)
      .filter((file) => file.endsWith(".js") && !entryFiles.has(file)),
  );

  return [...stylesheets.map(stylesheetLink), ...scripts.map(modulepreloadLink)].join("\n    ");
}
