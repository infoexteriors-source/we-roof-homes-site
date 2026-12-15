import { test } from "node:test";
import assert from "node:assert/strict";
import { getGoogleReviews, getLiveSiteReviews, parseGooglePlace } from "../lib/google-reviews";

const valid = {
  displayName: { text: "WeRoof LLC" },
  googleMapsUri: "https://www.google.com/maps/place/example",
  rating: 4.8,
  userRatingCount: 37,
  reviews: [{
    name: "places/example/reviews/one",
    rating: 5,
    originalText: { text: "Clear communication and careful work." },
    authorAttribution: {
      displayName: "A homeowner",
      uri: "https://www.google.com/maps/contrib/example",
      photoUri: "https://lh3.googleusercontent.com/example",
    },
    googleMapsUri: "https://www.google.com/maps/reviews/example",
    relativePublishTimeDescription: "2 months ago",
  }],
};

test("accepts attributable reviews from the matching Google Maps listing", () => {
  const result = parseGooglePlace(valid);
  assert.equal(result?.placeName, "WeRoof LLC");
  assert.equal(result?.rating, 4.8);
  assert.equal(result?.count, 37);
  assert.equal(result?.reviews[0].text, "Clear communication and careful work.");
  assert.equal(result?.reviews[0].author, "A homeowner");
  assert.equal(result?.reviews[0].authorPhotoUrl, "https://lh3.googleusercontent.com/example");
});

test("does not attribute another company or unsafe review links to WeRoof", () => {
  assert.equal(parseGooglePlace({ ...valid, displayName: { text: "Another Roofer" } }), null);
  assert.equal(parseGooglePlace({ ...valid, googleMapsUri: "https://example.com/listing" }), null);
  const result = parseGooglePlace({ ...valid, reviews: [{ ...valid.reviews[0], googleMapsUri: "javascript:alert(1)" }] });
  assert.equal(result?.reviews.length, 0);
});

test("hides reviews written by the build team but keeps Google's totals", () => {
  const own = { ...valid.reviews[0], name: "places/example/reviews/two", authorAttribution: { ...valid.reviews[0].authorAttribution, displayName: "Andrew Delgado" } };
  const result = parseGooglePlace({ ...valid, reviews: [valid.reviews[0], own] });
  assert.deepEqual(result?.reviews.map((r) => r.author), ["A homeowner"]);
  assert.equal(result?.count, 37);
});

test("design preview reads the live site's public reviews, and gives up quietly when it can't", async () => {
  const feed = { available: true, ...parseGooglePlace(valid)! };
  const ok = await getLiveSiteReviews(async () => Response.json(feed));
  assert.equal(ok?.reviews[0].author, "A homeowner");
  assert.equal("available" in (ok ?? {}), false);
  assert.equal(await getLiveSiteReviews(async () => Response.json({ available: false }, { status: 503 })), null);
  assert.equal(await getLiveSiteReviews(async () => { throw new Error("offline"); }), null);
});

test("a missing key outside design preview never borrows the live feed", async () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = { key: env.GOOGLE_PLACES_API_KEY, mode: env.NODE_ENV, fetch: globalThis.fetch };
  let called = false;
  delete env.GOOGLE_PLACES_API_KEY;
  env.NODE_ENV = "production";
  globalThis.fetch = async () => { called = true; return new Response(); };
  try {
    assert.equal(await getGoogleReviews(), null);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = saved.fetch;
    if (saved.key === undefined) delete env.GOOGLE_PLACES_API_KEY; else env.GOOGLE_PLACES_API_KEY = saved.key;
    if (saved.mode === undefined) delete env.NODE_ENV; else env.NODE_ENV = saved.mode;
  }
});
