import { after } from "next/server";
import { SITE_URL } from "@/lib/seo";

// IndexNow tells Bing (which feeds ChatGPT search and Copilot), Yandex, Seznam
// and Naver that a page changed, so they recrawl it now instead of whenever
// they next visit. The key is public by design: the search engine checks that
// it is served at KEY_LOCATION to prove we own the host.

export const INDEXNOW_KEY = process.env.INDEXNOW_KEY || "a1ae6bd098ee820dda8d3bccbf2b0874";
export const INDEXNOW_KEY_PATH = "/indexnow-key.txt";

/** Pages that list Core studios, announced when a studio is added, edited or removed. */
export const CORE_PAGES = ["/edition-2027/core", "/edition/core", "/"];

const ENDPOINT ="https://api.indexnow.org/indexnow";

/** Pings only from the live site, so previews and local saves never announce URLs. */
function enabled() {
  return process.env.VERCEL_ENV === "production" || process.env.INDEXNOW_FORCE === "1";
}

/**
 * Queue the given site paths (e.g. "/magazine/my-post") to be announced after
 * the response is sent. Failures are logged and never affect the CMS save.
 */
export function pingIndexNow(paths: (string | null | undefined)[]) {
  if (!enabled()) return;
  const urlList = [...new Set(paths.filter((p): p is string => !!p))].map((p) => `${SITE_URL}${p.startsWith("/") ? p : `/${p}`}`);
  if (!urlList.length) return;

  after(async () => {
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host: new URL(SITE_URL).host,
          key: INDEXNOW_KEY,
          keyLocation: `${SITE_URL}${INDEXNOW_KEY_PATH}`,
          urlList,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      // 200 = accepted, 202 = accepted while the key is being checked.
      if (res.status !== 200 && res.status !== 202) {
        console.error(`[indexnow] ${res.status} for ${urlList.join(", ")}: ${await res.text().catch(() => "")}`);
      }
    } catch (err) {
      console.error("[indexnow] Ping failed:", err);
    }
  });
}
