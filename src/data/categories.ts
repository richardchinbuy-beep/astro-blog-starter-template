/**
 * Category metadata driving navigation, chips, category pages and colors.
 * Colors map to CSS custom properties defined in src/styles/global.css.
 */
export const CATEGORIES = [
  {
    slug: "history",
    label: "History",
    colorVar: "--cat-history",
    glyph: "⌛\uFE0E",
    description:
      "Paradoxes, turning points and the long arcs of the past — read as systems under pressure.",
  },
  {
    slug: "science",
    label: "Science",
    colorVar: "--cat-science",
    glyph: "⌬",
    description:
      "Cognition, biology, physics — the discovered ruleset the universe runs on.",
  },
  {
    slug: "simulations",
    label: "Simulations",
    colorVar: "--cat-simulations",
    glyph: "◈",
    description:
      "Agent-based models, cellular automata and interactive physics you can run in the browser.",
  },
  {
    slug: "current-affairs",
    label: "Current Affairs",
    colorVar: "--cat-current-affairs",
    glyph: "⌖",
    description:
      "Geopolitics, strategy and the state of the world, modelled explicitly.",
  },
  {
    slug: "tech",
    label: "Tech",
    colorVar: "--cat-tech",
    glyph: "⎔",
    description:
      "Tools, engineering notes and the machinery behind this site.",
  },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

const bySlug = new Map(CATEGORIES.map((c) => [c.slug, c]));

export function getCategory(slug: string) {
  return bySlug.get(slug as CategorySlug);
}
