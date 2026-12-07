import type { Metadata } from "next";
import { InquiryForm } from "@/components/inquiry-form";
import { homes } from "@/lib/homes";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Inquire" };

/* Inquiry is the default for every home. A home whose owner bought direct booking carries its
   listing id (see bookAction in lib/homes.ts); the booking widget goes here when that is bought. */
export default async function Book({ searchParams }: { searchParams: Promise<{ home?: string }> }) {
  const { home } = await searchParams;
  const named = homes().find((h) => h.slug === home);
  return (
    <div className="page">
      <h1>Inquire</h1>
      {named ? <p>About {named.name}</p> : null}
      <InquiryForm askCostAndPayoff={site.inquiry.askCostAndPayoff} />
    </div>
  );
}
