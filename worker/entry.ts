/**
 * Tegora: Worker entry wrapping vinext's handler.
 *
 * Workers Static Assets ignores the Range header and always answers 200 with the
 * whole file. The hero roof-build animation (components/HeroRoofBuild.tsx) seeks
 * through an mp4 as the visitor scrolls, and seeking needs 206 Partial Content
 * (Safari will not play video at all without it). Vercel honored ranges, so
 * this only broke on Cloudflare. Videos are therefore routed through this Worker
 * (see runWorkerFirst in cloudflare.config.ts) and sliced here.
 */
import handler from "vinext/server/fetch-handler";
export * from "vinext/server/fetch-handler";
import type { Env } from "./env";
import { countView, handleConsole } from "./console-routes";

type Handler = { fetch(request: Request, env: Env, ctx: unknown): Promise<Response> };

const VIDEO = /^\/assets\/(roof-install|video)\/[\w.-]+\.mp4$/;
// Per-isolate cache: each chunk request would otherwise refetch the whole file.
const files = new Map<string, Promise<{ body: ArrayBuffer; etag: string } | null>>();

function load(env: Env, url: URL) {
  let entry = files.get(url.pathname);
  if (!entry) {
    entry = env.ASSETS.fetch(new Request(new URL(url.pathname, url.origin))).then(async (r) =>
      r.ok ? { body: await r.arrayBuffer(), etag: r.headers.get("etag") || "" } : null,
    );
    files.set(url.pathname, entry);
    entry.then((v) => { if (!v) files.delete(url.pathname); });
  }
  return entry;
}

export async function serveVideo(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!VIDEO.test(url.pathname) || !["GET", "HEAD"].includes(request.method)) return null;
  const file = await load(env, url);
  if (!file) return null;
  const size = file.body.byteLength;
  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
    ...(file.etag ? { ETag: file.etag } : {}),
  });
  const range = request.headers.get("range");
  const m = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range || !m || (m[1] === "" && m[2] === "")) {
    headers.set("Content-Length", String(size));
    return new Response(request.method === "HEAD" ? null : file.body, { status: 200, headers });
  }
  let start: number, end: number;
  if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(request.method === "HEAD" ? null : file.body.slice(start, end + 1), { status: 206, headers });
}

const base = handler as unknown as Handler;
export default {
  ...(handler as object),
  async fetch(request: Request, env: Env, ctx: unknown) {
    // One canonical host (house standard): https://weroofhomes.com. www and
    // http:// both 301 there in a single hop. Preview hosts are left alone.
    const url = new URL(request.url);
    if (url.hostname === "www.weroofhomes.com" || (url.hostname === "weroofhomes.com" && url.protocol === "http:")) {
      return Response.redirect(`https://weroofhomes.com${url.pathname}${url.search}`, 301);
    }
    // The client console (/os) and its API run here, ahead of the Next.js app.
    const fromConsole = await handleConsole(request, env, ctx as ExecutionContext, url);
    if (fromConsole) return fromConsole;
    const response = (await serveVideo(request, env)) ?? (await base.fetch(request, env, ctx));
    countView(request, env, ctx as ExecutionContext, url, response);
    return response;
  },
};
