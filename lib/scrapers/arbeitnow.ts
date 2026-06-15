/**
 * Arbeitnow scraper.
 *
 * Free public JSON API: https://www.arbeitnow.com/api/job-board-api (paginated).
 * Broad board, so we filter to design roles by title.
 */
import type { ScrapedJob } from "./types";
import { isDesignRole } from "../relevance";

const MAX_PAGES = 3;

export async function scrapeArbeitnow(): Promise<ScrapedJob[]> {
  const seen = new Set<string>();
  const results: ScrapedJob[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    try {
      const res = await fetch(`https://www.arbeitnow.com/api/job-board-api?page=${page}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) break;
      const data = await res.json();
      const jobs = (data.data ?? []) as Record<string, unknown>[];
      if (jobs.length === 0) break;

      for (const job of jobs) {
        const url = (job.url as string) || "";
        const title = (job.title as string) || "";
        if (!url || !title || seen.has(url)) continue;
        if (!isDesignRole(title)) continue;
        seen.add(url);

        const created = job.created_at as number | undefined;
        results.push({
          url,
          title,
          company: (job.company_name as string) || "",
          salary: null,
          location: (job.location as string) || (job.remote ? "Remote" : ""),
          description: (job.description as string) || "",
          source: "Arbeitnow",
          posted_at: created ? new Date(created * 1000).toISOString() : null,
        });
      }
    } catch {
      break;
    }
  }

  return results;
}
