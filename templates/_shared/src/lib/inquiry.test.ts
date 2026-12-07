import { createInquiryHandler, type InquiryMail } from "@iserlabs/site-kit/inquiry";
import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/inquiry/route";
import { inquiryOptions } from "@/lib/inquiry";

const lead = (extra: Record<string, string> = {}) =>
  new Request("https://example.com/api/inquiry", {
    method: "POST",
    headers: { "content-type": "application/json", host: "example.com" },
    body: JSON.stringify({
      name: "Ann Lee",
      email: "ann@example.com",
      message: "Hello",
      cost: "A few thousand",
      payoff: "More calls",
      ...extra,
    }),
  });

describe("inquiry route (dry run: nothing is sent)", () => {
  it("carries cost and payoff into the lead", async () => {
    const sent: InquiryMail[] = [];
    const handler = createInquiryHandler({
      ...inquiryOptions(),
      env: { LEAD_TO_EMAIL: "leads@example.com" },
      send: async (m) => {
        sent.push(m);
        return true;
      },
    });
    const res = await handler(lead());
    expect(await res.json()).toEqual({ ok: true, mailed: true });
    expect(sent[0]?.text).toContain("Cost: A few thousand");
    expect(sent[0]?.text).toContain("Payoff: More calls");
  });

  it("tells the truth when no mail key is set: it did not send", async () => {
    const handler = createInquiryHandler({ ...inquiryOptions(), env: { LEAD_TO_EMAIL: "leads@example.com" } });
    expect((await handler(lead())).status).toBe(502);
  });

  it("is mounted as POST", () => {
    expect(typeof POST).toBe("function");
  });
});
