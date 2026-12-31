import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersCacheConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersCacheConfig();

export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: "weroof-homes",
    // Tegora: wraps vinext/server/fetch-handler to add video byte ranges.
    entrypoint: "./worker/entry.ts",
    compatibilityDate: "2026-10-14",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      // Tegora: Workers Static Assets ignores Range, so the scroll-scrubbed hero video
      // could not seek. See worker/entry.ts.
      // Videos (.mp4) still run through worker/entry.ts for Range support; everything
      // else under public/ goes straight to the asset server.
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*", "!/assets/photos/*", "!/assets/brands/*", "!/assets/*.png", "!/assets/roof-install/*.jpg", "!/roof-static.css"],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
      VINEXT_KV_CACHE: bindings.kv(),
      // Tegora: every form is delivered to the weroof-leads Worker (D1 + JobNimbus)
      // over this binding; lib/platform.ts crmFetch(). Worker-to-Worker over
      // *.workers.dev 404s, so never point CRM_WEBHOOK_URL at a public URL instead.
      LEADS_INTAKE: bindings.worker({ worker: "weroof-leads" }),
      // Replaces Upstash: 5 form posts per visitor IP per minute.
      FORM_RATE_LIMIT: bindings.rateLimit({ namespace: "4101", simple: { limit: 5, period: 60 } }),
      // Host is ignored (the binding routes it); must be https for lib/leads.ts.
      CRM_WEBHOOK_URL: bindings.text("https://weroof-leads.internal/"),
      // Keep "false" until launch: it is what sets noindex.
      SITE_LAUNCH_READY: bindings.text("true"), // Eric approved offer + town pages 2026-10-16
      // ── Client console (/os), ported from JB Athletics / K&E (worker/console). ──
      // Console store: visit counters, phone taps, change requests.
      STORE: bindings.kv({ id: "d681ce4849a74f99a4e52a0a2d17bfb1" }),
      // Same single-tenant lead DB the weroof-leads intake Worker writes; Leads tab reads it.
      LEADS_DB: bindings.d1({ name: "weroof-leads", id: "235b5da9-5e0e-4448-92ab-fb705fd405bd" }),
      // Must equal the intake Worker's CLIENT_ID (row scope for every leads query).
      CLIENT_ID: bindings.text("we-roof-homes"),
      // Private: photos attached to questions and change requests. No public URL.
      UPLOADS: bindings.r2({ name: "weroof-console-uploads" }),
      // Tegora OS (slug "weroof"): questions, goals, rankings. Token = CONSOLE_TOKEN_WEROOF there.
      TOS: bindings.worker({ worker: "tegora-ops" }),
      CONSOLE_TOKEN: bindings.secret(),
      // Google reviews on the home + Reviews pages (lib/google-reviews.ts, Places API New).
      // Key: tegora-os project, restricted to places.googleapis.com, GetPlace capped at
      // 150/day (worst case ~$100/mo; at his traffic, inside Google's free allowance).
      GOOGLE_PLACES_API_KEY: bindings.secret(),
      // Place ID of his Google profile "We Roof Homes" (CID 15457695933644111948).
      GOOGLE_PLACE_ID: bindings.text("ChIJd-CeZwvbt4kRTIDboo3EhNY"),
      // Console notifications to Andrew only, from Tegora's onboarded sender. Text only.
      EMAIL: bindings.sendEmail({ allowedSenderAddresses: ["notifications@send.tegora.ai"] }),
      CF_ACCOUNT_ID: bindings.text("05eb1f649b1c97655bf18c51ed9df442"),
      // Cloudflare Web Analytics site (auto-installed beacon since 2026-10-15): bot-free visits for
      // the Results tab. Also needs the CF_ANALYTICS_API_TOKEN secret (Account Analytics: Read).
      CF_RUM_SITE_TAG: bindings.text("10bffaf77d2e49b49f241ad9a706678d"),
      // AI receptionist (worker/console/reception.ts): the line it answers and the ElevenLabs agent.
      // Secrets RECEPTION_TOKEN + ELEVENLABS_API_KEY are set with wrangler secret put.
      RECEPTION_NUMBER: bindings.text("+12402215867"),
      ELEVENLABS_AGENT_ID: bindings.text("agent_3501m960hvacez3ravsw5a2djfn6"),
      RECEPTION_TOKEN: bindings.secret(),
      ELEVENLABS_API_KEY: bindings.secret(),
      // Access app "We Roof Homes — website updates" (setup-access.py). Not secrets.
      // The AUD pins sign-ins to THIS app, so another client's console token can't open this one.
      ACCESS_TEAM_DOMAIN: bindings.text("wispy-bread-522a.cloudflareaccess.com,tegora.cloudflareaccess.com"),
      ACCESS_KEYS_FROM: bindings.text("tegora.cloudflareaccess.com"),
      ACCESS_AUD: bindings.text("14725b63fe3764ae068096fc9762b757e4587f391f04705e21358082a79d49b3"),
      CRM_WEBHOOK_SECRET: bindings.secret(),
      TURNSTILE_SECRET_KEY: bindings.secret(),
      // Calculator PDF reports via Cloudflare Email Service (send.weroofhomes.com
      // is onboarded). Locked to that one sender so the binding can't be used to
      // send as anyone else. lib/calculator-email.ts; text only (html is dropped).
      ESTIMATE_EMAIL: bindings.sendEmail({ allowedSenderAddresses: ["estimates@send.weroofhomes.com"] }),
      // Plain address only: the binding mishandles "Name <address>" (launch SOP).
      ESTIMATE_EMAIL_FROM: bindings.text("estimates@send.weroofhomes.com"),
      // Replies to the PDF email reach the owner (Eric), not the no-reply sender.
      ESTIMATE_EMAIL_REPLY_TO: bindings.text("eric.nguyen@weroofhomes.com"),
    },
  }),
});
