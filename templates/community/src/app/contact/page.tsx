import type { Metadata } from "next";
import { InquiryForm } from "@/components/inquiry-form";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return (
    <div className="page">
      <h1>Contact</h1>
      <InquiryForm />
    </div>
  );
}
