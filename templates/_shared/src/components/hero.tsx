import Link from "next/link";

/** The kit's full-window hero (class sk-hero, sized by @iserlabs/site-kit/hero.css). Text comes from the site's settings only. */
export function Hero({
  title,
  lede,
  cta,
}: {
  title: string;
  lede?: string;
  cta?: { href: string; label: string };
}) {
  return (
    <section className="sk-hero hero">
      <div className="hero-inner">
        <h1>{title}</h1>
        {lede ? <p className="sk-hero-lede">{lede}</p> : null}
        {cta ? (
          <Link className="button" href={cta.href}>
            {cta.label}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
