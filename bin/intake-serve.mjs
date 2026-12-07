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
const OPEN = ["/intake/", "/src/intake/", "/templates/_shared/src/app/fonts/"];

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let path = normalize(decodeURIComponent(url.pathname));
  if (path.endsWith("/")) path += "index.html";
  const file = join(ROOT, path);
  const allowed = OPEN.some((p) => path.startsWith(p));
  try {
    if (!allowed || !file.startsWith(ROOT) || !statSync(file).isFile()) throw new Error("no");
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "x-robots-tag": "noindex" });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("Not found\n");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`intake form: http://localhost:${PORT}/intake/`));
