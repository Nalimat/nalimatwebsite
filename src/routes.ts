import { insights } from "@/content/insights";

type ChangeFrequency = "weekly" | "monthly" | "yearly";
export type SitemapEntry = {
  path: string;
  priority: number;
  changeFrequency: ChangeFrequency;
  lastModified?: string;
  /** false: prerendered, but left out of sitemap.xml (e.g. a page with no content yet). */
  listed?: boolean;
};

/** Static pages, in sitemap order (formerly src/app/sitemap.ts). */
const pages: SitemapEntry[] = [
  { path: "/", priority: 1, changeFrequency: "monthly" },
  { path: "/products", priority: 0.9, changeFrequency: "monthly" },
  { path: "/services", priority: 0.9, changeFrequency: "monthly" },
  { path: "/industries", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about", priority: 0.7, changeFrequency: "yearly" },
  // Listed (and linked from the footer) once the first article is published.
  { path: "/insights", priority: 0.6, changeFrequency: "weekly", listed: insights.length > 0 },
  { path: "/careers", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.8, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/cookies", priority: 0.3, changeFrequency: "yearly" },
];

/** Every URL that is prerendered to static HTML; all but `listed: false` go in sitemap.xml. */
export const sitemapEntries: SitemapEntry[] = [
  ...pages,
  ...insights.map((post) => ({
    path: `/insights/${post.slug}`,
    lastModified: post.date,
    changeFrequency: "yearly" as const,
    priority: 0.5,
  })),
];
