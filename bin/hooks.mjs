// Lets the CLI load the kit's TypeScript source on Node 24 (types are stripped natively):
// resolves extensionless relative imports to .ts or /index.ts, and JSON imports as JSON.
import { existsSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";

export async function resolve(specifier, context, next) {
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.includes("/site-kit/")) {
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
  if (url.startsWith("file:") && url.endsWith(".ts") && url.includes("/site-kit/")) {
    const source = stripTypeScriptTypes(readFileSync(fileURLToPath(url), "utf8"), { mode: "strip" });
    return { format: "module", source, shortCircuit: true };
  }
  return next(url, context);
}
