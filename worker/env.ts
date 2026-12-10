/**
 * Tegora: the Cloudflare bindings the client console (/os) uses, read from the
 * Worker env in worker/entry.ts. The site's own Next.js code never sees these;
 * it uses lib/platform.ts. Bindings are declared in cloudflare.config.ts.
 */
export interface Env {
  /** Static files, including the /os console pages built into public/os. */
  ASSETS: Fetcher;
  /** Console store: visit counters (stats:), phone taps (calls:), change requests (request:). */
  STORE: KVNamespace;
  /** We Roof Homes' lead database (D1 weroof-leads), written by the weroof-leads intake Worker. */
  LEADS_DB: D1Database;
  /** Row scope for leads queries. Must match the intake Worker's CLIENT_ID: "we-roof-homes". */
  CLIENT_ID: string;
  /** Private R2 bucket (weroof-console-uploads): photos on questions and change requests. */
  UPLOADS?: R2Bucket;
  /** Tegora OS over a service binding: questions, goals, rankings. */
  TOS?: Fetcher;
  /** Same value as this client's console token in tegora-ops; opens only We Roof Homes' data there. Secret. */
  CONSOLE_TOKEN?: string;
  /** Cloudflare Access for /os. Unset = leads and rankings fail closed. */
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  /** Bearer tokens for our own scripts. Secrets. */
  LEADS_TOKEN?: string;
  REQUESTS_TOKEN?: string;
  /** Change requests are emailed here. Defaults to andrew@tegora.ai. */
  REQUESTS_NOTIFY_TO?: string;
  /** Cloudflare Web Analytics (bot-free visits). All three or none. */
  CF_ANALYTICS_API_TOKEN?: string;
  CF_ACCOUNT_ID?: string;
  CF_RUM_SITE_TAG?: string;
  /** AI receptionist (worker/console/reception.ts). LEADS_INTAKE + CRM_* are the same
   *  binding and secret the website forms use; the rest are set for the receptionist. */
  LEADS_INTAKE?: Fetcher;
  CRM_WEBHOOK_URL?: string;
  CRM_WEBHOOK_SECRET?: string;
  /** Bearer key the ElevenLabs save_lead tool sends. Secret. */
  RECEPTION_TOKEN?: string;
  /** ElevenLabs key for register-call. Secret. */
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_AGENT_ID?: string;
  /** The Twilio line the receptionist answers, E.164. */
  RECEPTION_NUMBER?: string;
  /** Notifications to Andrew from notifications@send.tegora.ai (text only: html is silently dropped). */
  EMAIL?: { send(message: Record<string, unknown>): Promise<unknown> };
}
