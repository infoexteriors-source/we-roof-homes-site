/**
 * Cloudflare Workers bindings, read when the site runs on Workers (vinext).
 * Under `next dev` and the node test runner the import fails and every helper
 * falls back to the original behaviour, so nothing else needs to know which
 * platform it is on.
 */
type RateLimiter = { limit(options: { key: string }): Promise<{ success: boolean }> };
type Fetcher = { fetch: typeof fetch };
/** Cloudflare Email Service send binding (subset used here). */
export type EmailSender = {
  send(message: {
    to: string; from: string; subject: string; text: string; replyTo?: string;
    attachments?: { filename: string; content: ArrayBuffer; type: string; disposition: "attachment" }[];
  }): Promise<unknown>;
};
type WorkerEnv = { FORM_RATE_LIMIT?: RateLimiter; LEADS_INTAKE?: Fetcher; ESTIMATE_EMAIL?: EmailSender };

let cached: Promise<WorkerEnv> | undefined;
export function workerEnv(): Promise<WorkerEnv> {
  cached ??= import(/* @vite-ignore */ "cloudflare:workers")
    .then((m) => (m.env ?? {}) as WorkerEnv)
    .catch(() => ({}));
  return cached;
}

/** Visitor IP. Cloudflare sets cf-connecting-ip; Vercel and proxies set the others. */
export function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0] ||
    request.headers.get("x-forwarded-for")?.split(",")[0] ||
    "local"
  ).trim();
}

/**
 * The fetch used for CRM delivery. On Workers the intake Worker is reached by
 * service binding: a Worker calling another Worker over *.workers.dev gets a
 * 404, and the binding also skips the public internet entirely.
 */
export async function crmFetch(): Promise<typeof fetch> {
  const binding = (await workerEnv()).LEADS_INTAKE;
  return binding ? binding.fetch.bind(binding) : fetch;
}
