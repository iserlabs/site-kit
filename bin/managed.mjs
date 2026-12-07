import { readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Files every site used to copy by hand; the kit holds the one true copy in files/, laid out exactly
 * as it sits in a site (files/scripts/protect.sh is a site's scripts/protect.sh). Adding a file there adds it here.
 */
export function managedFiles(kitRoot, except = []) {
  const walk = (dir, prefix) =>
    readdirSync(join(kitRoot, "files", dir), { withFileTypes: true }).flatMap((e) => {
      const site = join(prefix, e.name);
      return e.isDirectory() ? walk(join(dir, e.name), site) : [{ kit: join("files", site), site }];
    });
  return walk("", "").filter((m) => !except.includes(m.site));
}
