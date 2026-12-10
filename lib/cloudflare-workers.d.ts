// Minimal type for the Workers runtime module; full types come from `cf workers types`.
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}
