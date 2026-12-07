/**
 * The inquiry route every kit site uses: POST /api/inquiry.
 *
 * Built from the best of the four hand copies (Columbus's version, 2026-12-06): same-origin
 * guard, honeypot, one-line fields, size limits, send by Resend, record the lead either way,
 * and tell the visitor the truth about what happened. Never fakes success.
 *
 * Mail goes on the wire only when RESEND_API_KEY is set on the deployed site. Tests and proofs
 * pass `send` to capture the message without sending it.
 */

export type InquiryFields = Record<string, string | undefined> & { name?: string; email?: string; message?: string };
export type InquiryMail = { from: string; to: string; replyTo: string; subject: string; text: string };
export type SaveResult = { stored: boolean; reference?: string };

export type InquiryOptions = {
  /** Display name and address mail is sent from, e.g. "Tiffany Homes <noreply@tiffanyhomescolorado.com>". */
  from: string;
  /** Where leads go. When omitted, LEAD_TO_EMAIL is read at request time; with neither, the form answers with an error and mails nothing. */
  to?: string;
  /** Contact address named to the visitor when nothing worked. Omit when the site has none to show. */
  contactEmail?: string;
  subject?: (f: InquiryFields) => string;
  /** Extra fields kept, in order, after name, email and message (e.g. "cost", "payoff", "dates"). */
  fields?: string[];
  maxLength?: number;
  /** Records the lead so it is never lost when mail fails. Omit only when mail is the record. */
  save?: (f: InquiryFields, outcome: { mailed: boolean }) => Promise<SaveResult>;
  /** Replaces the Resend call (tests, dry runs). Return true when the mail was accepted. */
  send?: (mail: InquiryMail) => Promise<boolean>;
  env?: Record<string, string | undefined>;
};

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin") ?? request.headers.get("referer");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

async function resendSend(apiKey: string, mail: InquiryMail): Promise<boolean> {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: mail.from, to: [mail.to], reply_to: mail.replyTo, subject: mail.subject, text: mail.text }),
    });
    if (!res.ok) console.error(`inquiry: the mail service refused the lead (status ${res.status})`);
    return res.ok;
  } catch (e) {
    console.error(`inquiry: could not reach the mail service (${e instanceof Error ? e.message : String(e)})`);
    return false;
  }
}

export function createInquiryHandler(opts: InquiryOptions) {
  const max = opts.maxLength ?? 5000;
  const keep = ["name", "email", "message", ...(opts.fields ?? [])];

  return async function POST(request: Request): Promise<Response> {
    if (!sameOrigin(request)) return json({ ok: false, error: "Forbidden." }, 403);

    let raw: Record<string, unknown>;
    try {
      raw = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ ok: false, error: "Invalid request body." }, 400);
    }
    if (typeof raw.company === "string" && raw.company.trim() !== "") return json({ ok: true });

    const f: InquiryFields = {};
    for (const k of keep) {
      const v = raw[k];
      if (typeof v !== "string") continue;
      if (v.length > max) return json({ ok: false, error: `The ${k} you entered is too long. Please shorten it and try again.` }, 400);
      f[k] = k === "message" ? v.trim() : oneLine(v);
    }
    if (!f.name || !f.email || !/.+@.+\..+/.test(f.email))
      return json({ ok: false, error: "Please include your name and a valid email." }, 400);

    const env = opts.env ?? process.env;
    const to = opts.to ?? env.LEAD_TO_EMAIL;
    if (!to && !opts.save) {
      console.error("inquiry: no address to deliver leads to (set inquiry.to in sitekit.json or LEAD_TO_EMAIL on the host)");
      return json({ ok: false, error: "This form is not set up to receive messages yet. Please try again later." }, 503);
    }
    const subject = opts.subject ? opts.subject(f) : `New inquiry from ${f.name}`;
    const text = keep
      .filter((k) => f[k])
      .map((k) => `${k[0]?.toUpperCase()}${k.slice(1)}: ${f[k]}`)
      .join("\n");
    const apiKey = env.RESEND_API_KEY;
    let mailed = false;
    if (to) {
      const mail: InquiryMail = { from: opts.from, to, replyTo: f.email, subject, text };
      mailed = opts.send ? await opts.send(mail) : apiKey ? await resendSend(apiKey, mail) : false;
    }
    const saved = opts.save ? await opts.save(f, { mailed }) : { stored: false };

    if (mailed) return json({ ok: true, mailed: true });
    if (saved.stored)
      return json({
        ok: true,
        mailed: false,
        reference: saved.reference,
        notice: `We have your request and someone will come back to you${saved.reference ? `. Your reference is ${saved.reference}` : ""}.${opts.contactEmail ? ` If you would rather not wait, email ${opts.contactEmail}.` : ""}`,
      });
    const reach = opts.contactEmail ? ` Please email ${opts.contactEmail}.` : " Please try again later.";
    return json({ ok: false, error: `We couldn't send your request.${reach}` }, 502);
  };
}
