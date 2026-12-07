#!/usr/bin/env node
/**
 * Serves the intake form on this computer: node bin/intake-serve.mjs [port]
 * Open http://localhost:4173/intake/ . The form reads its questions from src/intake/questions,
 * so the kit's root is what gets served (read only).
 */
import { readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.argv[2] ?? 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
// Exactly what the form loads: its own folder, the questions and profile table, and the template fonts.
const OPEN = ["/intake/", "/src/intake/", "/src/settings/profiles.json", "/templates/_shared/src/app/fonts/"];

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let path = normalize(decodeURIComponent(url.pathname));
  if (path.endsWith("/")) path += "index.html";
  const file = join(ROOT, path);
  const reply = (status, type, body) => {
    res.writeHead(status, { "content-type": type, "x-robots-tag": "noindex" });
    res.end(body);
  };
  if (!OPEN.some((p) => path.startsWith(p)) || !file.startsWith(ROOT)) return reply(404, "text/plain", "Not found\n");
  try {
    if (!statSync(file).isFile()) return reply(404, "text/plain", "Not found\n");
    reply(200, TYPES[extname(file)] ?? "application/octet-stream", readFileSync(file));
  } catch (e) {
    if (e.code === "ENOENT") return reply(404, "text/plain", "Not found\n");
    console.error(`intake: could not read ${file}: ${e.message}`);
    reply(500, "text/plain", "Could not read that file.\n");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`intake form: http://localhost:${PORT}/intake/`));
