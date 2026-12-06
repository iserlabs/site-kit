import { buildRobots } from "@iserlabs/site-kit/robots";
import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return buildRobots(site);
}
