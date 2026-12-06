import type { SiteSettings } from "../settings";

export type LlmsSection = { title: string; links: { label: string; path: string; note?: string }[] };

/**
 * The plain-text file answer engines read (/llms.txt): the site's name, one line on what it
 * is, then sections of links. Text comes from the site's own content, never invented here.
 */
export function buildLlmsTxt(site: SiteSettings, summary: string, sections: LlmsSection[]): string {
  const lines = [`# ${site.name}`, "", `> ${summary.trim()}`, ""];
  for (const s of sections) {
    lines.push(`## ${s.title}`, "");
    for (const l of s.links) lines.push(`- [${l.label}](${site.url}${l.path})${l.note ? `: ${l.note}` : ""}`);
    lines.push("");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}
