/* POST /api/inquire: one showing request from the listing site (site-kit listing profile, lifted from the first listing build).
   Order (signing-and-forms-mail-standard.md): 1) the agent's alert, reply-to the visitor; 2) only if that
   went, the visitor's receipt, reply-to the agent. Each send awaited, its result logged on one greppable line.
   Email exception: "for-sale listing showing forms" in ~/.claude/docs/outward-exceptions.md (Jake 2026-12-06).
   SENDING IS OFF until Jake approves it: listing.json inquiry.sendingApproved true WITH approvedBy (copied into
   _listing.json by tools/build.sh), AND INQUIRY_SENDING=on on the live site. Until both, every request is
   checked, logged and answered honestly ("not switched on yet"), and nothing goes on the wire.
   Env: RESEND_API_KEY, INQUIRY_SENDING=on, INQUIRY_TO (default the agent), INQUIRY_FROM (default the listing's
   own domain), INQUIRY_RECEIPT=0 turns the visitor copy off, DRY_RUN_TOKEN for a test run. */
'use strict';
const crypto = require('crypto');
const { LISTING, receipt, alert } = require('./_mail.js');

const TO = process.env.INQUIRY_TO || LISTING.email;
const FROM = process.env.INQUIRY_FROM || `${LISTING.name} <${LISTING.from}>`;
const SEND_RECEIPT = process.env.INQUIRY_RECEIPT !== '0';
const FALLBACK = `Please call or text ${LISTING.agent} at ${LISTING.phone}, or email ${LISTING.email}.`;
const MAIL_API = 'https://api.resend.com/emails';

const hits = new Map(); // best effort, per warm instance: 5 requests per address per 10 minutes
function limited(ip) {
  const now = Date.now(), win = 10 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < win);
  list.push(now); hits.set(ip, list);
  return list.length > 5;
}

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);

async function deliver(key, msg, idem) {
  const r = await fetch(MAIL_API, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': idem },
    body: JSON.stringify(msg),
    signal: AbortSignal.timeout(12000), // a hung mail service answers the visitor in 12 seconds, not never
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${out.message || out.name || 'failed'}`);
  return out.id;
}

// Posts only from this site's own pages: the real domain, or this project's own preview links on this team.
// Curl can still set any origin, so the rate limit and the robot checks still stand behind it.
const TAG = `${LISTING.slug}/inquire`;
const reEsc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SITE_RE = new RegExp(`^https://(www\\.)?${reEsc(LISTING.siteLabel)}$`);
const PREVIEW_RE = new RegExp(`^https://${reEsc(LISTING.vercelProject)}-[a-z0-9]{9}-${reEsc(LISTING.vercelTeam)}\\.vercel\\.app$`);
const fromSite = (o) => SITE_RE.test(o || '') || PREVIEW_RE.test(o || '');
// The approval gate: the facts file must carry the approval, and the live site must switch it on.
const sendingOn = () => LISTING.sendingApproved === true && !!LISTING.approvedBy && process.env.INQUIRY_SENDING === 'on';
const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y); };

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Use the form on the page.' }); }
  if (!fromSite(req.headers.origin)) return res.status(403).json({ error: `Please use the form on ${LISTING.siteLabel}. ` + FALLBACK });
  // A test run with the private DRY_RUN_TOKEN goes through every check and returns both emails unsent.
  const dry = !!process.env.DRY_RUN_TOKEN && same(req.headers['x-dry-run'], process.env.DRY_RUN_TOKEN);

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || typeof b !== 'object') return res.status(400).json({ error: 'Something went wrong with that request. ' + FALLBACK });

  // quiet drops for robots: the hidden field filled in, or the form sent in under 3 seconds
  if (clean(b.company, 200) || (Number(b.t) && Date.now() - Number(b.t) < 3000)) {
    console.log(`[${TAG}] dropped: robot signal`);
    return res.status(200).json({ ok: true, first: '', copy: false });
  }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (limited(ip)) return res.status(429).json({ error: 'Too many requests in a few minutes. ' + FALLBACK });

  const q = {
    name: clean(b.name, 120), email: clean(b.email, 200).toLowerCase(), phone: clean(b.phone, 40),
    times: clean(b.times, 300), agent: ['yes', 'no'].includes(b.agent) ? b.agent : '',
    agentName: clean(b.agentName, 120), message: clean(b.message, 3000), via: clean(b.via, 60), at: new Date(),
  };
  if (q.name.length < 2) return res.status(400).json({ error: 'Please add your name.', field: 'name' });
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(q.email)) return res.status(400).json({ error: 'Please check your email address.', field: 'email' });

  const record = JSON.stringify({ name: q.name, email: q.email, phone: q.phone, via: q.via });
  const key = process.env.RESEND_API_KEY;
  if (!sendingOn() && !dry) {
    console.error(`[${TAG}] NOT SENT: sending not approved yet (listing.json inquiry.sendingApproved, INQUIRY_SENDING). Lead:`, record);
    return res.status(503).json({ error: 'The form is not switched on yet. ' + FALLBACK });
  }
  if (!key) {
    console.error(`[${TAG}] NOT SENT: RESEND_API_KEY unset. Lead:`, record);
    return res.status(503).json({ error: 'The form is not switched on yet. ' + FALLBACK });
  }
  const idem = crypto.createHash('sha256').update(q.email + '|' + q.name + '|' + q.message + '|' + Math.floor(Date.now() / 60000)).digest('hex').slice(0, 40);

  const a = alert(q);
  if (dry) {
    const r = receipt(q);
    console.log(`[${TAG}] dry run for ${q.email}: nothing sent`);
    return res.status(200).json({ ok: true, dryRun: true, alert: { from: FROM, to: [TO], reply_to: q.email, subject: a.subject },
      receipt: SEND_RECEIPT ? { from: FROM, to: [q.email], reply_to: TO, subject: r.subject } : null });
  }
  try {
    const id = await deliver(key, { from: FROM, to: [TO], reply_to: q.email, subject: a.subject, html: a.html, text: a.text }, 'a-' + idem);
    console.log(`[${TAG}] alert sent to ${TO} id=${id} lead=${q.email}`);
  } catch (e) {
    console.error(`[${TAG}] ALERT FAILED to ${TO}: ${e.message}. Lead:`, record);
    return res.status(502).json({ error: 'We could not send that just now. ' + FALLBACK });
  }

  let copy = false;
  if (SEND_RECEIPT) {
    const r = receipt(q);
    try {
      const id = await deliver(key, { from: FROM, to: [q.email], reply_to: TO, subject: r.subject, html: r.html, text: r.text }, 'r-' + idem);
      console.log(`[${TAG}] receipt sent to ${q.email} id=${id}`);
      copy = true;
    } catch (e) {
      console.error(`[${TAG}] RECEIPT FAILED to ${q.email}: ${e.message} (the agent's alert did go)`);
    }
  }
  return res.status(200).json({ ok: true, first: q.name.split(/\s+/)[0], copy });
};
