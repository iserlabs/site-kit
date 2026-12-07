import { buildLlmsTxt } from "@iserlabs/site-kit/llms";
import { pageRoutes } from "@iserlabs/site-kit/settings";
import { indexable, site, summary } from "@/lib/site";

export const dynamic = "force-static";

const plain = { "content-type": "text/plain; charset=utf-8" };

export function GET() {
  if (!indexable()) return new Response("Not published yet.\n", { status: 404, headers: plain });
  const body = buildLlmsTxt(site, summary ?? site.name, [
    { title: "Pages", links: pageRoutes(site).map((r) => ({ label: r.label, path: r.path })) },
  ]);
  return new Response(body, { headers: plain });
}
