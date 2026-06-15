/**
 * Remote OK scraper.
 *
 * Free public JSON API: https://remoteok.com/api (optionally ?tag=design).
 * The first array element is a legal/metadata notice and is skipped.
 */
import type { ScrapedJob } from "./types";
import { isDesignRole } from "../relevance";

const TAGS = ["design", "ux", "ui"];

function salaryFrom(job: Record<string, unknown>): string | null {
  const min = job.salary_min as number | undefined;
  const max = job.salary_max as number | undefined;
  if (min && max) return `$${min.toLocaleString()} – $${max.toLocaleString()}`;
  if (max) return `Up to $${max.toLocaleString()}`;
  return null;
}

export async function scrapeRemoteOK(): Promise<ScrapedJob[]> {
  const seen = new Set<string>();
  const results: ScrapedJob[] = [];

  for (const tag of TAGS) {
    try {
      const res = await fetch(`https://remoteok.com/api?tag=${encodeURIComponent(tag)}`, {
        headers: {
          // Remote OK blocks requests without a normal UA.
          "User-Agent": "Mozilla/5.0 (compatible; FuriaeJobBot/1.0; +https://my-jobs-eight.vercel.app)",
          Accept: "application/json",
        },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as Record<string, unknown>[];
      for (const job of data) {
        // Skip the leading legal notice and malformed rows.
        const url = (job.url as string) || "";
        const title = (job.position as string) || "";
        if (!url || !title || seen.has(url)) continue;
        if (!isDesignRole(title)) continue;
        seen.add(url);
        results.push({
          url,
          title,
          company: (job.company as string) || "",
          salary: salaryFrom(job),
          location: (job.location as string) || "Remote",
          description: (job.description as string) || "",
          source: "Remote OK",
          posted_at: job.date ? new Date(job.date as string).toISOString() : null,
        });
      }
    } catch {
      // skip failing requests
    }
  }

  return results;
}
