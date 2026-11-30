const META_DESCRIPTION_LIMIT = 160;

export function clampMetaDescription(text: string): string {
  const normalized = text.replaceAll(/\s+/g, " ").trim();
  if (normalized.length <= META_DESCRIPTION_LIMIT) {
    return normalized;
  }

  const room = META_DESCRIPTION_LIMIT - 1;
  const sliced = normalized.slice(0, room);
  const boundary = sliced.lastIndexOf(" ");
  const cut = boundary >= 80 ? sliced.slice(0, boundary) : sliced;
  return `${cut.trimEnd()}…`;
}
