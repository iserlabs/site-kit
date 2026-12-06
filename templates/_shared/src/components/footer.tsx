import { site, telHref } from "@/lib/site";

/** The phone shows only when the settings carry a number, as a tap-to-call link. */
export function Footer() {
  const { number, tapToCall } = site.phone;
  return (
    <footer className="site-footer">
      <span>{site.name}</span>
      {number ? tapToCall ? <a href={telHref(number)}>{number}</a> : <span>{number}</span> : null}
    </footer>
  );
}
