import { INDEXNOW_KEY } from "@/lib/indexnow";

// The IndexNow key file: search engines fetch it to confirm our pings come from the site's owner.
export const dynamic = "force-static";

export function GET() {
  return new Response(INDEXNOW_KEY, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
