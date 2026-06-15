/**
 * The Muse scraper.
 *
 * Free public JSON API: https://www.themuse.com/api/public/jobs
 * Has a first-class "Design" category. We still title-filter to drop graphic /
 * non-software design roles the category bundles in.
 */
import type { ScrapedJob } from "./types";
import { isDesignRole } from "../relevance";

const MAX_PAGES = 3;

export async function scrapeTheMuse(): Promise<ScrapedJob[]> {
  const seen = new Set<string>();
  const results: ScrapedJob[] = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    try {
      const res = await fetch(
        `https://www.themuse.com/api/public/jobs?category=Design&page=${page}`,
        { headers: { Accept: "application/json" } }
      );
      if (!res.ok) break;
      const data = await res.json();
      const jobs = (data.results ?? []) as Record<string, unknown>[];
      if (jobs.length === 0) break;

      for (const job of jobs) {
        const refs = (job.refs as Record<string, unknown>) || {};
        const url = (refs.landing_page as string) || "";
        const title = (job.name as string) || "";
        if (!url || !title || seen.has(url)) continue;
        if (!isDesignRole(title)) continue;
        seen.add(url);

        const company = ((job.company as Record<string, unknown>)?.name as string) || "";
        const locations = ((job.locations as Record<string, unknown>[]) || [])
          .map((l) => l.name as string)
          .filter(Boolean);

        results.push({
          url,
          title,
          company,
          salary: null,
          location: locations.join(", ") || "Remote",
          description: (job.contents as string) || "",
          source: "The Muse",
          posted_at: job.publication_date
            ? new Date(job.publication_date as string).toISOString()
            : null,
        });
      }
    } catch {
      break;
    }
  }

  return results;
}
