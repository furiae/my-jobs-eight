/**
 * Single source of truth for "is this a design role Chris cares about."
 *
 * Used at scrape-ingest time so broad aggregators (Indeed, Dice, Monster,
 * LinkedIn, Reddit, …) can't dump unrelated jobs onto the board. High precision
 * is intentional: better to drop a borderline title than show a sales/eng role.
 */

// Strong positive signals — if the title contains any of these, it's in.
const STRONG = [
  "product designer",
  "ux designer",
  "ui designer",
  "ux/ui",
  "ui/ux",
  "web designer",
  "visual designer",
  "interaction designer",
  "experience designer",
  "brand designer",
  "design lead",
  "lead designer",
  "design manager",
  "design director",
  "director of design",
  "head of design",
  "principal designer",
  "staff designer",
  "design systems",
  "creative director",
  "figma",
];

// Non-software design disciplines and adjacent-but-not-design roles. If any of
// these appear, reject even when a weak signal (e.g. "designer", "ux") matches.
const EXCLUDE = [
  "graphic designer",
  "motion designer",
  "game designer",
  "sound designer",
  "instructional designer",
  "fashion designer",
  "interior designer",
  "industrial designer",
  "mechanical designer",
  "electrical designer",
  "packaging designer",
  "print designer",
  "textile designer",
  "cad designer",
  "landscape designer",
  "hardware designer",
  "lighting designer",
  "set designer",
  "costume designer",
  "content designer",
  "jewelry",
  "floral",
  // adjacent roles that share "ux"/"design" tokens but aren't design jobs.
  // Use specific "researcher" (not bare "research") so titles like
  // "Product Designer, Research Platform" aren't wrongly excluded.
  "ux researcher",
  "user researcher",
  "design researcher",
  "ux writer",
  "ux engineer",
  "design engineer",
  "design technologist",
];

// Weak signals — accepted only when no EXCLUDE term is present. Deliberately
// omits bare "design" (would catch "Design Program Manager", "DesignOps").
// Non-design roles (Sales/Recruiter/Engineer) have no token here, so they're
// rejected without needing explicit excludes.
const WEAK = ["designer", "ux", "ui"];

export function isDesignRole(title: string | null | undefined): boolean {
  if (!title) return false;
  const lower = title.toLowerCase();

  if (EXCLUDE.some((kw) => lower.includes(kw))) return false;
  if (STRONG.some((kw) => lower.includes(kw))) return true;

  // Weak match must be a whole-word hit ("UX", "UI", "design", "designer"),
  // not a substring inside another word.
  return WEAK.some((kw) => new RegExp(`\\b${kw}\\b`).test(lower));
}
