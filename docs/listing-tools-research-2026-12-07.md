# Listing-launch tooling: GitHub research (report only, nothing installed)

Today 2026-12-07. VERIFIED = stars, last push, license read from GitHub API (gh api) today; READMEs read for rows marked R. INFERRED = my judgment of fit, or knowledge not read on a page today.

## Top 15, ranked by value to this service

| # | Tool (URL) | Does (deliverable #) | Stars | Last push | License | Install | Cost | Risk |
|---|---|---|---|---|---|---|---|---|
| 1 | Remotion github.com/remotion-dev/remotion | Code-driven video: Ken Burns on stills, 1920x1080 + 720x1280 from one composition, Reels, captions (2) | 78.2k | 2026-12-07 | Custom: free for individuals, nonprofits, for-profits up to 3 employees; company license above that (R) | npm | Free under 3 staff, else paid | FLAG license; heavy render; check headcount before use |
| 2 | remotion-dev/skills github.com/remotion-dev/skills | 14 Claude Code skills (render, captions, docs, best practices) (2) | 8.9k | 2026-12-07 | none declared on repo (R) | `npx remotion skills add` | Free | Only useful if Remotion adopted; no license file |
| 3 | WeasyPrint github.com/Kozea/WeasyPrint | HTML/CSS to PDF; bleed via @page, no browser (4) | 9.8k | 2026-12-04 | BSD-3 | pip | Free | Weaker CSS than Chrome; good second engine to compare |
| 4 | Paged.js github.com/pagedjs/pagedjs | Print CSS (marks, bleed, running heads) inside Playwright, fits your existing build (4) | 1.6k | 2026-11-14 | MIT | npm | Free | Slow on big pages; low maintenance cadence |
| 5 | Satori github.com/vercel/satori | JSX/HTML to SVG/PNG for OG images, sized per placement (6, 9 ad sizes, 3 carousel) | 14.3k | 2026-12-03 | MPL-2.0 (file-level copyleft, fine unmodified) | npm (also inside @vercel/og in vercel/next.js, MIT) | Free | Limited CSS subset; fonts must be loaded |
| 6 | Segno github.com/heuer/segno | Python QR: SVG, error-correction level, quiet zone, print-ready (5) | 825 | 2026-07-23 | BSD-3 | pip | Free | Small project, stable |
| 7 | Shlink github.com/shlinkio/shlink | Self-hosted short links with per-link visit stats = per-piece QR tracking (5, 8) | 5.5k | 2026-11-22 | MIT | Docker | Free + hosting | Needs a server and DB |
| 8 | Umami github.com/umami-software/umami | Privacy-light analytics, API for weekly report (8) | 40.6k | 2026-12-07 | MIT | Docker or cloud | Free self-host / paid cloud | Needs Postgres/MySQL |
| 9 | React Email github.com/resend/react-email | Email as components: follow-up, weekly report, broker invite (8, 9) | 20.0k | 2026-12-06 | MIT | npm | Free | Active |
| 10 | MJML github.com/mjmlio/mjml | Responsive email markup compiler, alternative to #9 (8, 9) | 18.3k | 2026-12-07 | MIT | npm | Free | Pick one of 9/10, not both |
| 11 | schema-dts github.com/google/schema-dts | Typed JSON-LD so RealEstateListing/Residence markup fails at build, not live (10) | 1.3k | 2026-11-01 | Apache-2.0 | npm | Free | Types only; you still write the data. Validate with Google Rich Results (not a repo) |
| 12 | Figma Context MCP (Framelink) github.com/GLips/Figma-Context-MCP | Reads Figma frames for code (R) (1, 4) | 16.4k | 2026-11-15 | MIT | npx + Figma token | Free | Only if a designer hands over Figma; read-only |
| 13 | Taxiway github.com/1612elphi/Taxiway | macOS PDF preflight: 55 checks, add bleed, CMYK, downsample (R) (4) | 35 | 2026-11-25 | Apache-2.0 | Mac app | Free | Tiny, interactive, not scriptable (INFERRED); good for a human final check |
| 14 | floorplan-to-vector github.com/YImingZHANG615/floorplan-to-vector | Agent skill: floor plan to SVG/DXF with wall and door rules (R) (7) | 2 | 2026-10-15 | MIT | release zip | Free | Very new, 2 stars; Windows-first offline bundle; try on one plan before trusting |
| 15 | anthropics/skills github.com/anthropics/skills | Official skills: pdf, webapp-testing, canvas-design, frontend-design, mcp-builder (4, 1) | 205k | 2026-12-04 | README says Apache 2.0 (R); repo license field empty | Plugin marketplace | Free | Only cherry-pick pdf and webapp-testing; rest overlaps what you own |

Also verified, lower rank: Lighthouse (Apache-2.0, 31k) for speed gate; lingo.dev (Apache-2.0, 5.4k, 2026-12-02) AI translation of site strings, needs LLM key, human review needed; visioncortex/vtracer (MIT, 7.7k) traces raster to SVG, bad for plans with text; Plausible (AGPL-3.0, 30k) is fine self-hosted but AGPL; Vercel Analytics (MIT, 521) is a client package, its data API is not reviewed here; zxing (Apache-2.0, 34k) to scan-test QRs in CI; Cloudinary MCP (MIT but 10 stars, needs Cloudinary account, remote servers) for resizing ad sets; Revideo (MIT, 4.3k, last push 2026-07-15) and Motion Canvas (MIT, 20.8k, 2026-07-02) are MIT alternatives to Remotion; pikepdf (MPL-2.0, 2.8k) can read box sizes and image resolution for a scripted preflight (INFERRED use).

## Install first (3 to 5)

1) Segno plus zxing check: plain, high-reliability QR with a scan test in CI, and no license worry.
2) Shlink (or Umami events): gives each printed piece its own tracked short link and feeds the weekly report.
3) Satori / @vercel/og: one template makes OG images, carousel slides and ad sizes from listing.json.
4) schema-dts: types the structured data so bad markup never ships.
5) Remotion plus its skills, ONLY after confirming your headcount is under 4 (the free tier ends there); otherwise use Revideo (MIT).

## Gaps found (no good repo)

- Print preflight scripted: no maintained open-source tool found. Nearest is Taxiway (manual) or a small pikepdf/poppler script you write.
- OG link-preview checker for iMessage/WhatsApp/LinkedIn/Facebook: searches returned only stale Chrome extensions (2024). Those platforms' own debuggers need a manual look. INFERRED: no automated option.
- schema.org RealEstateListing helper: nothing mature; schema.org vocabulary itself is Apache-2.0 (verified).
- Canva MCP: only 1 to 9 star hobby repos found, none worth it. Figma has the official guide repo (figma/mcp-server-guide, 2.5k, no license field).

## Avoid

- editly (MIT, 5.7k): last push 2025-05-12, over 18 months stale; ffmpeg skill covers the same.
- Dub (dubinc/dub.link, license NOASSERTION, AGPL plus paid enterprise parts, INFERRED): heavy, license unclear. Shlink is simpler.
- Vivliostyle (AGPL-3.0, both repos): strong print engine but AGPL; avoid for client-delivery tooling unless counsel clears it.
- Plausible Community Edition (AGPL-3.0): works, but Umami (MIT) is cleaner.
- Stirling-PDF (98k, license NOASSERTION): custom license mix, large server app; not needed.
- awesome-claude-code (59.6k) and awesome-claude-skills (81k, no license): lists only; third-party skills in them are unvetted code that runs with your permissions. Read each before use.
- Canva hobby MCPs, kozakdenys/qr-code-styling (styled QR lowers scan reliability): skip.
- WeasyPrint under the "weasyprint" org (archived, 1 star, 2023): wrong repo; use Kozea/WeasyPrint.
