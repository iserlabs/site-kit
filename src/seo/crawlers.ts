/**
 * The AI search and assistant crawlers every kit site welcomes by name, so a future
 * default-deny can never quietly drop the site from answer engines. Union of the lists
 * Columbus, Tiffany Homes and Bodhicitta carried by hand (2026-12-06).
 *
 * Googlebot and Bingbot are deliberately absent: robots groups are most-specific-wins,
 * so naming them would make them skip the catch-all group's rules.
 */
export const KIT_AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Amazonbot",
  "meta-externalagent",
  "cohere-ai",
] as const;
