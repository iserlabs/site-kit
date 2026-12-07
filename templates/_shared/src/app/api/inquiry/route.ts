import { createInquiryHandler } from "@iserlabs/site-kit/inquiry";
import { inquiryOptions } from "@/lib/inquiry";
import { site } from "@/lib/site";

/** The route answers only when settings.inquiry.enabled is on. */
export const POST = site.inquiry.enabled
  ? createInquiryHandler(inquiryOptions())
  : () => new Response("Not found", { status: 404 });
