import { describe, expect, it } from "vitest";
import { createInquiryHandler, type InquiryMail } from "./handler";

const req = (body: unknown, headers: Record<string, string> = { host: "x.com", origin: "https://x.com" }) =>
  new Request("https://x.com/api/inquiry", { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });

function make(opts: { mailOk?: boolean; stored?: boolean } = {}) {
  const sent: InquiryMail[] = [];
  const handler = createInquiryHandler({
    from: "X <noreply@x.com>",
    contactEmail: "hello@x.com",
    fields: ["cost", "payoff"],
    env: { LEAD_TO_EMAIL: "leads@x.com" },
    send: async (m) => {
      sent.push(m);
      return opts.mailOk ?? true;
    },
    save: opts.stored === undefined ? undefined : async () => ({ stored: opts.stored as boolean, reference: "R1" }),
  });
  return { handler, sent };
}

describe("inquiry route (dry run: nothing goes on the wire)", () => {
  it("sends the lead with cost and payoff, one-line name", async () => {
    const { handler, sent } = make();
    const res = await handler(req({ name: "Ann\nLee", email: "a@b.co", message: "Hi", cost: "$5k", payoff: "bookings", extra: "dropped" }));
    expect(await res.json()).toEqual({ ok: true, mailed: true });
    expect(sent[0]?.to).toBe("leads@x.com");
    expect(sent[0]?.text).toBe("Name: Ann Lee\nEmail: a@b.co\nMessage: Hi\nCost: $5k\nPayoff: bookings");
  });
  it("refuses another site's form", async () => {
    expect((await make().handler(req({ name: "a", email: "a@b.co" }, { host: "x.com", origin: "https://evil.com" }))).status).toBe(403);
  });
  it("drops a bot quietly", async () => {
    const { handler, sent } = make();
    expect(await (await handler(req({ name: "a", email: "a@b.co", company: "spam" }))).json()).toEqual({ ok: true });
    expect(sent).toHaveLength(0);
  });
  it("asks for name and a real email", async () => {
    expect((await make().handler(req({ name: "a", email: "nope" }))).status).toBe(400);
    expect((await make().handler(req("not json"))).status).toBe(400);
  });
  it("mail failed but lead stored: says so with the reference", async () => {
    const body = await (await make({ mailOk: false, stored: true }).handler(req({ name: "a", email: "a@b.co" }))).json();
    expect(body.mailed).toBe(false);
    expect(body.notice).toContain("R1");
  });
  it("mail failed and nothing stored: an honest failure, never fake success", async () => {
    const res = await make({ mailOk: false }).handler(req({ name: "a", email: "a@b.co" }));
    expect(res.status).toBe(502);
    expect((await res.json()).error).toContain("hello@x.com");
  });
  it("with no address anywhere: a plain error, nothing is mailed", async () => {
    const sent: InquiryMail[] = [];
    const handler = createInquiryHandler({
      from: "X <noreply@x.com>",
      env: {},
      send: async (m) => {
        sent.push(m);
        return true;
      },
    });
    const res = await handler(req({ name: "a", email: "a@b.co" }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain("not set up");
    expect(sent).toHaveLength(0);
  });
  it("the site's own address wins over LEAD_TO_EMAIL", async () => {
    const sent: InquiryMail[] = [];
    const handler = createInquiryHandler({
      from: "X <noreply@x.com>",
      to: "site@x.com",
      env: { LEAD_TO_EMAIL: "host@x.com" },
      send: async (m) => {
        sent.push(m);
        return true;
      },
    });
    await handler(req({ name: "a", email: "a@b.co" }));
    expect(sent[0]?.to).toBe("site@x.com");
  });
});
