/** Answer lists and consent wording for the /insurance-claims form. Shared by the browser form and the API schema. */
export const CONCERNS = [
  "Wind / missing shingles",
  "Possible hail damage",
  "Leaks / water stains",
  "Debris / fallen branches",
  "Not sure — I’d like someone to take a look",
] as const;
export const TIMINGS = ["Within the past week", "1–4 weeks ago", "1–3 months ago", "More than 3 months ago", "I’m not sure"] as const;
export const CLAIM = ["No", "Yes", "Not sure"] as const;

/** The exact wording the homeowner agrees to; stored with every request. */
export const STORM_CONSENT_TEXT =
  "I agree that WeRoof LLC may call me about this inspection request and email me if I provide an email address. This is not consent to marketing messages, and I am not committing to repairs or filing an insurance claim.";
export const STORM_CONSENT_VERSION = "2026-10-28";
