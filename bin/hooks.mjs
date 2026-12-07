// Lets the CLI load the kit's TypeScript source (types are stripped natively, Node 22.18 or later):
// resolves extensionless relative imports to .ts or /index.ts, and JSON imports as JSON.
// Only files inside this kit are touched; the kit is found from this file's own location, never from a folder name.
import { existsSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";

const KIT_ROOT = new URL("../", import.meta.url).href;
const ours = (url) => url?.startsWith(KIT_ROOT);

// Stripping types is flagged experimental on Node 22 and 24; say it once here instead of on every run.
const emitWarning = process.emitWarning;
process.emitWarning = (w, ...rest) => (String(w).includes("stripTypeScriptTypes") ? undefined : emitWarning.call(process, w, ...rest));

export async function resolve(specifier, context, next) {
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && ours(context.parentURL)) {
    if (specifier.endsWith(".json")) {
      const r = await next(specifier, context);
      return { ...r, importAttributes: { type: "json" } };
    }
    if (!/\.[cm]?[jt]s$/.test(specifier)) {
      for (const ext of [".ts", "/index.ts"]) {
        const url = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
      }
    }
  }
  return next(specifier, context);
}

// Node refuses to strip types from a file inside node_modules, and a site installs this kit there.
// Stripping them here instead lets `site-kit check .` run the same from a clone, a link or an install.
export async function load(url, context, next) {
  if (url.endsWith(".ts") && ours(url)) {
    const source = stripTypeScriptTypes(readFileSync(fileURLToPath(url), "utf8"), { mode: "strip" });
    return { format: "module", source, shortCircuit: true };
  }
  return next(url, context);
}
