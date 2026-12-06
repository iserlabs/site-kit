import type { Metadata } from "next";
import { InquiryForm } from "@/components/inquiry-form";

export const metadata: Metadata = { title: "Inquire" };

/* Inquiry is the default for every home. A home whose owner bought direct booking carries its
   listing id (see bookAction in lib/homes.ts); the booking widget goes here when that is bought. */
export default function Book() {
  return (
    <div className="page">
      <h1>Inquire</h1>
      <InquiryForm />
    </div>
  );
}
