"use client";

import { type FormEvent, useState } from "react";

type State =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done"; text: string }
  | { kind: "error"; text: string };

/** Posts to /api/inquiry. Asks what the work would cost and what it would pay off (when the settings say so), then tells the visitor the truth about what happened. */
export function InquiryForm({ askCostAndPayoff }: { askCostAndPayoff: boolean }) {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = (await res.json()) as { ok: boolean; notice?: string; error?: string };
      if (body.ok) setState({ kind: "done", text: body.notice ?? "Your message was sent." });
      else
        setState({ kind: "error", text: body.error ?? "Something went wrong. Please try again." });
    } catch {
      setState({ kind: "error", text: "Something went wrong. Please try again." });
    }
  }

  return (
    <form className="inquiry" onSubmit={submit}>
      <label>
        Your name
        <input name="name" required autoComplete="name" />
      </label>
      <label>
        Email
        <input name="email" type="email" required autoComplete="email" />
      </label>
      <label>
        Message
        <textarea name="message" rows={5} />
      </label>
      {askCostAndPayoff ? (
        <>
          <label>
            What would this cost you?
            <textarea name="cost" rows={3} />
          </label>
          <label>
            What would it pay off for you?
            <textarea name="payoff" rows={3} />
          </label>
        </>
      ) : null}
      <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="trap" />
      <button type="submit" className="button" disabled={state.kind === "sending"}>
        {state.kind === "sending" ? "Sending" : "Send"}
      </button>
      {state.kind === "done" || state.kind === "error" ? (
        <p role="status" className={state.kind}>
          {state.text}
        </p>
      ) : null}
    </form>
  );
}
