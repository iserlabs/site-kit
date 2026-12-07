import { houseRules } from "@/lib/homes";
import { site } from "@/lib/site";

/** House rules per booking site. Same rules, said the way each site allows them. */
export function HouseRules() {
  if (site.modules.houseRulesPerChannel === false) return null;
  return (
    <section>
      <h2>House rules by booking site</h2>
      <dl className="facts">
        {houseRules().map((r) => (
          <div key={r.label} style={{ display: "contents" }}>
            <dt>{r.label}</dt>
            <dd>{r.pets}</dd>
          </div>
        ))}
      </dl>
      {site.petsNote ? <p>{site.petsNote}</p> : null}
    </section>
  );
}
