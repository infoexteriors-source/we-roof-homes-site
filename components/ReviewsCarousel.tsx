"use client";
/**
 * Rotating Google review strip directly under the homepage hero (Andrew, 2026-10-28):
 * real reviews, seen fast. Reads the same live /api/google-reviews feed as the
 * reviews page, so new Google reviews show up here without a code change.
 * Auto-advances every 7s; pauses on hover/focus and never auto-moves for
 * visitors who ask for reduced motion.
 */
import { useEffect, useState } from "react";
import type { GoogleReviewsResult } from "@/lib/google-reviews";
import { loadReviews } from "@/lib/reviews-feed";

const INTERVAL = 7000;

export function ReviewsCarousel() {
  const [data, setData] = useState<GoogleReviewsResult | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    loadReviews().then((d) => { if (d?.reviews.length) setData(d); });
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const total = data?.reviews.length ?? 0;
  useEffect(() => {
    if (total < 2 || paused || still) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % total), INTERVAL);
    return () => clearTimeout(t);
  }, [index, total, paused, still]);

  if (!data) return <section className="review-strip review-strip-empty" aria-hidden="true" />;
  const go = (step: number) => setIndex((i) => (i + step + total) % total);

  return (
    <section
      className="review-strip"
      aria-roledescription="carousel"
      aria-label="Homeowner reviews from Google"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="wrap review-strip-inner">
        <div className="review-strip-score">
          <p className="eyebrow">WHAT OUR HOMEOWNERS SAY</p>
          {data.rating !== undefined && (
            <p className="review-strip-rating">
              <strong>{data.rating.toFixed(1)}</strong>
              <span aria-hidden="true">★★★★★</span>
            </p>
          )}
          <p className="review-strip-count">
            {data.count !== undefined ? `Rated ${data.rating?.toFixed(1)} out of 5 on Google from ${data.count} ${data.count === 1 ? "rating" : "ratings"}` : "Reviews on Google"}
          </p>
          <a className="review-strip-all" href={data.placeUrl} target="_blank" rel="noopener noreferrer">Read every review on <span translate="no">Google Maps</span> ↗</a>
        </div>

        {/* Every review sits in the same grid cell, so the card is always as tall as the longest one
            and nothing below it jumps when the review changes. */}
        <div className="review-strip-stage" aria-live={paused || still ? "polite" : "off"}>
          {data.reviews.map((r, i) => (
            <figure className={`review-strip-card${i === index ? " is-active" : ""}`} key={r.id} aria-hidden={i !== index} aria-roledescription="slide" aria-label={`${i + 1} of ${total}`}>
          <span className="review-strip-stars" aria-label={`${r.rating} out of 5 stars`}>{"★".repeat(Math.round(r.rating))}</span>
          <blockquote><p>{r.text}</p></blockquote>
          <figcaption>
            {r.authorPhotoUrl ? <img src={r.authorPhotoUrl} alt="" width="44" height="44" referrerPolicy="no-referrer" /> : <span className="google-review-avatar" aria-hidden="true">{r.author.slice(0, 1).toUpperCase()}</span>}
            <span><strong>{r.author}</strong>{r.relativePublished && <small>Google review · {r.relativePublished}</small>}</span>
            <a href={r.url} target="_blank" rel="noopener noreferrer">Full review ↗</a>
          </figcaption>
            </figure>
          ))}
        </div>

        {total > 1 && (
          <div className="review-strip-controls">
            <button type="button" onClick={() => go(-1)} aria-label="Previous review">←</button>
            <div className="review-strip-dots">
              {data.reviews.map((r, i) => <button key={r.id} type="button" aria-label={`Show review ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)} />)}
            </div>
            <button type="button" onClick={() => go(1)} aria-label="Next review">→</button>
          </div>
        )}
      </div>
    </section>
  );
}
