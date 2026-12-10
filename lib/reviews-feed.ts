import type { GoogleReviewsResult } from "./google-reviews";

/** One /api/google-reviews request per page view, shared by the hero pill and the review strip. */
let feed: Promise<GoogleReviewsResult | null> | undefined;
export function loadReviews() {
  feed ??= fetch("/api/google-reviews", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d: (GoogleReviewsResult & { available: boolean }) | null) => (d?.available ? d : null))
    .catch(() => null);
  return feed;
}
