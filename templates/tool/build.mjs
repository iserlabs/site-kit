// Builds public/index.html from data/snapshot.json. The page says when its numbers were taken.
// snapshot.mjs (yours) writes data/snapshot.json; refresh.sh runs both on the JindoBox timer.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { defineSite } from "@iserlabs/site-kit/settings";
import { asOfHtml, checkToolPage, toolHead } from "@iserlabs/site-kit/tool";

const site = defineSite(JSON.parse(readFileSync("sitekit.json", "utf8")));
const snap = JSON.parse(readFileSync("data/snapshot.json", "utf8"));
const takenAt = new Date(snap.takenAt);
if (Number.isNaN(takenAt.getTime())) throw new Error("data/snapshot.json needs takenAt (an ISO time)");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rows = Array.isArray(snap.rows) ? snap.rows : [];
const cols = rows.length ? Object.keys(rows[0]) : [];
const table = rows.length
  ? `<div class="sk-scroll"><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows
      .map((r) => `<tr>${cols.map((c) => `<td>${esc(r[c])}</td>`).join("")}</tr>`)
      .join("")}</tbody></table></div>`
  : "<p>Nothing in this snapshot yet.</p>";

const html = `<!doctype html>
<html lang="en">
<head>
${toolHead(site.name)}
<link rel="stylesheet" href="/tool.css">
</head>
<body>
<main class="sk-page">
<h1>${esc(site.name)}</h1>
${asOfHtml(takenAt, site.timeZone)}
${table}
</main>
</body>
</html>
`;

const errs = checkToolPage(html);
if (errs.length) throw new Error(`page fails the tool check: ${errs.join("; ")}`);
mkdirSync("public", { recursive: true });
writeFileSync("public/index.html", html);
copyFileSync(createRequire(import.meta.url).resolve("@iserlabs/site-kit/tool.css"), "public/tool.css");
console.log(`built public/index.html (${rows.length} rows, taken ${takenAt.toISOString()})`);
