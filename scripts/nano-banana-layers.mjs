#!/usr/bin/env node
// Split one real WeRoof project photo into aligned transparent layers with Nano Banana 3,
// so the homepage hero can move sky, house/roof and foreground at different scroll speeds.
//
// Usage:
//   node scripts/nano-banana-layers.mjs <photo> [--out public/assets/hero-layers] [--prompt "..."]
// Example:
//   node scripts/nano-banana-layers.mjs assets/roof-home-source.jpg
//
// Needs GEMINI_API_KEY in .env.local (Google AI Studio key with billing on).
// Writes layer-00.png (back) ... layer-NN.png (front) plus manifest.json to the output folder.
// The model is told not to add, remove or change anything: the layers must rebuild the
// original photo exactly. Always check the result before publishing it.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const API_URL = process.env.NANO_BANANA_API_URL || "https://generativelanguage.googleapis.com/v1beta/interactions";
const MODEL = process.env.NANO_BANANA_MODEL || "gemini-nano-banana-3";

const DEFAULT_PROMPT = [
  "Decompose the layers in this image.",
  "Return the sky and distant background as the first layer, then the house with its roof,",
  "then any foreground elements (trees, shrubs, fences, ladders, people) as separate transparent PNG layers.",
  "Every layer must stay pixel-aligned with the original photo at the same size.",
  "Do not add, remove, restyle or relight anything; stacking the layers must recreate the original photo exactly.",
  "Fill only the hidden areas behind cut-out objects, matching the surrounding real background.",
].join(" ");

async function loadEnvFile(file) {
  if (!existsSync(file)) return;
  const text = await readFile(file, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
}

function parseArgs(argv) {
  const args = { input: "", out: "public/assets/hero-layers", prompt: DEFAULT_PROMPT };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out") args.out = argv[++i];
    else if (argv[i] === "--prompt") args.prompt = argv[++i];
    else if (!args.input) args.input = argv[i];
  }
  return args;
}

function mimeFor(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  throw new Error(`Unsupported image type: ${ext} (use .jpg, .png or .webp)`);
}

// Collect every image block in the response, in order, wherever the API nests it.
function collectImages(node, found = []) {
  if (Array.isArray(node)) { for (const item of node) collectImages(item, found); return found; }
  if (!node || typeof node !== "object") return found;
  const mime = node.mime_type || node.mimeType;
  if (typeof node.data === "string" && typeof mime === "string" && mime.startsWith("image/")) {
    found.push({ mime, data: node.data });
    return found;
  }
  for (const value of Object.values(node)) collectImages(value, found);
  return found;
}

// Same response with the base64 removed, so it can be saved for debugging.
function stripData(node) {
  if (Array.isArray(node)) return node.map(stripData);
  if (!node || typeof node !== "object") return node;
  return Object.fromEntries(Object.entries(node).map(([key, value]) =>
    key === "data" && typeof value === "string" ? [key, `<${value.length} base64 chars>`] : [key, stripData(value)]));
}

async function main() {
  await loadEnvFile(".env.local");
  await loadEnvFile(".env");
  const { input, out, prompt } = parseArgs(process.argv.slice(2));

  if (!input) {
    console.error("Usage: node scripts/nano-banana-layers.mjs <photo> [--out folder] [--prompt text]");
    process.exit(1);
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is missing. Add GEMINI_API_KEY=your_key to .env.local and run again.");
    process.exit(1);
  }

  const image = await readFile(input);
  const body = {
    model: MODEL,
    input: [
      { type: "image", mime_type: mimeFor(input), data: image.toString("base64") },
      { type: "text", text: prompt },
    ],
    response_format: [{ type: "image", mime_type: "image/png" }],
    generation_config: { thinking_level: "high", thinking_summaries: "none" },
  };

  console.log(`Sending ${input} (${Math.round(image.length / 1024)} KB) to ${MODEL}...`);
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify(body),
  });
  const json = await response.json().catch(() => ({}));

  await mkdir("output", { recursive: true });
  await writeFile("output/nano-banana-last-response.json", JSON.stringify(stripData(json), null, 2));

  if (!response.ok) {
    console.error(`API error ${response.status}:`, json.error?.message || JSON.stringify(json).slice(0, 800));
    console.error("Full response (images removed) saved to output/nano-banana-last-response.json");
    process.exit(1);
  }

  const images = collectImages(json);
  if (!images.length) {
    console.error("The model returned no images. See output/nano-banana-last-response.json");
    process.exit(1);
  }

  await mkdir(out, { recursive: true });
  const layers = [];
  for (const [index, img] of images.entries()) {
    const ext = img.mime === "image/jpeg" ? "jpg" : img.mime === "image/svg+xml" ? "svg" : "png";
    const file = `layer-${String(index).padStart(2, "0")}.${ext}`;
    await writeFile(path.join(out, file), Buffer.from(img.data, "base64"));
    layers.push({ file, order: index });
    console.log(`  saved ${path.join(out, file)}`);
  }

  const manifest = {
    source: input,
    model: MODEL,
    createdAt: new Date().toISOString(),
    note: "Layers split from a real WeRoof project photo. Layer 00 is the back (sky); the last layer is the front.",
    layers,
  };
  await writeFile(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`Done: ${layers.length} layers. Open ${out} and check them before using them on the site.`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
