// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import svelte from "@astrojs/svelte";

// https://astro.build/config
export default defineConfig({
  site: "https://richardchin.co.uk",
  integrations: [mdx(), sitemap(), svelte()],
  // Fully static output: every route is prerendered to dist/ at build time.
  output: "static",
});
