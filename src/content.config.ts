import { glob } from "astro/loaders";
import { defineCollection, z } from "astro:content";

const CATEGORIES = [
  "history",
  "science",
  "simulations",
  "current-affairs",
  "tech",
] as const;

const blog = defineCollection({
  // Load Markdown and MDX files in the `src/content/blog/` directory.
  loader: glob({ base: "./src/content/blog", pattern: "**/*.{md,mdx}" }),
  // Type-check frontmatter using a schema
  schema: z.object({
    title: z.string(),
    description: z.string(),
    // Transform string to Date object
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    heroImage: z.string().optional(),
    // Posts that exist mainly as an announcement for a standalone interactive page
    // (a simulation under /simulations/ or similar) can point at it; listing cards
    // then link straight to that page instead of the entry.
    standalone: z.string().optional(),
    // The entry hosts the interactive app itself (full page, app scripts + scoped
    // styles); the MDX body renders below it as the about section search indexes.
    appEntry: z.boolean().default(false),
    category: z.enum(CATEGORIES),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
