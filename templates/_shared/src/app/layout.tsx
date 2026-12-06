import "@iserlabs/site-kit/hero.css";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import JsonLd from "@/components/json-ld";
import { indexable, schemaOrg, site, summary } from "@/lib/site";
import "./globals.css";

/* Literata for headings, Schibsted Grotesk for reading. Both are SIL Open Font License
   files shipped in ./fonts (the license text sits beside them), served from this site, never from Google. */
const display = localFont({
  src: "./fonts/literata.woff2",
  variable: "--font-display",
  weight: "400 900",
  display: "swap",
  fallback: ["Georgia", "serif"],
});
const text = localFont({
  src: "./fonts/schibsted-grotesk.woff2",
  variable: "--font-text",
  weight: "400 900",
  display: "swap",
  fallback: ["Helvetica Neue", "Arial", "sans-serif"],
});

export const viewport: Viewport = { colorScheme: "light", viewportFit: "cover" };

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  ...(summary ? { description: summary } : {}),
  robots: indexable() ? { index: true, follow: true } : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>
        <JsonLd schema={schemaOrg()} />
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
