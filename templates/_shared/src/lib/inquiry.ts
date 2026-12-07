import type { InquiryOptions } from "@iserlabs/site-kit/inquiry";
import { site } from "./site";

/**
 * How this site's inquiry route is set up. The form asks what the work would cost and what it
 * would pay off unless settings.inquiry.askCostAndPayoff is off. Mail goes out only when RESEND_API_KEY is set on the host.
 */
export function inquiryOptions(): InquiryOptions {
  const host = new URL(site.url).hostname.replace(/^www\./, "");
  const to = site.inquiry.to;
  return {
    from: `${site.name.replace(/[<>"]/g, "")} <noreply@${host}>`,
    to,
    contactEmail: to,
    fields: site.inquiry.askCostAndPayoff ? ["cost", "payoff"] : [],
    subject: (f) => `New inquiry from ${f.name} on ${site.name}`,
  };
}
