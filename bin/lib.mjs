/** Files every site copied by hand; the kit holds the one true copy. */
export const MANAGED = [
  { kit: "files/vercel-ignore.sh", site: "scripts/ci/vercel-ignore.sh" },
  { kit: "files/protect.sh", site: "scripts/protect.sh" },
  { kit: "files/renovate.json", site: "renovate.json" },
];

/** Masks what differs between two builds of the same source: build ids, hashed asset names, nonces. */
export function normalize(body) {
  return (
    body
      .replace(/\/_next\/static\/[^"'\s)\\]+/g, "/_next/static/~")
      .replace(/"buildId":"[^"]+"/g, '"buildId":"~"')
      .replace(/\\"b\\":\\"[^\\]+\\"/g, '\\"b\\":\\"~\\"')
      .replace(/"b":"[^"]+"/g, '"b":"~"')
      .replace(/dpl=[A-Za-z0-9_-]+/g, "dpl=~")
      .replace(/nonce="[^"]+"/g, 'nonce="~"')
      // Per-request tracing tags (Sentry): differ on every request, even from one server against itself.
      .replace(/<meta name="(sentry-trace|baggage)" content="[^"]*"\/?>/g, '<meta name="$1" content="~"/>')
      .replace(/sentry-trace_id=[0-9a-f]+/g, "sentry-trace_id=~")
      .replace(/sentry-sample_rand=[0-9.]+/g, "sentry-sample_rand=~")
      // Server-action ids: 40+ hex chars that change with the build folder (Bodhicitta, Columbus proofs 12/6).
      .replace(/\b[0-9a-f]{40,42}(&quot;|\\?")(,|:)/g, "ACTIONID$1$2")
  );
}
