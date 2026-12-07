/* Listing inquiry mail (site-kit listing profile, lifted from the first listing build): the buyer's receipt and the
   agent's alert, on the site letterhead. Design 0+ (picked by Jake 2026-12-06): the charcoal band, stone body and
   charcoal footer, with the email design standard's floor met: hidden preheader, light only, Gmail auto-links
   neutralized, a full-width 52px button with an Outlook twin, a status line first, unknowns "Not given".
   Built for Gmail: tables and inline styles only, fonts fall back to Georgia and Arial.
   Every listing fact comes from listing.json: tools/build.sh writes api/_listing.json from it. Nothing invented.
   Rendered for review by tools/inquiry_preview.mjs; sent only by api/inquire.js, and only once approved. */
'use strict';

const LISTING = require('./_listing.json');
const L = LISTING;

const K = L.colors;
const C = { dusk: K.dusk, stone: K.stone, ground: '#e4dfd6', ink: K.ink, slate: K.slate,
  gold: K.gold, goldText: K.goldText, rule: '#d9d1c3', foot: '#c9c4bb', fine: '#a8a39b' };
const SERIF = `'${L.fonts.serif}', Georgia, 'Times New Roman', serif`;
const SANS = `'${L.fonts.sans}', Arial, Helvetica, sans-serif`;
const P = `margin:0 0 18px 0;font-family:${SANS};font-size:16px;line-height:26px;color:${C.ink};`;
const TOUR = L.site + '/#tour';
const NOT_GIVEN = 'Not given';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* Gmail and Apple Mail turn dates, times, weekdays, phone-like numbers and street addresses into blue
   links. A zero-width non-joiner inside each digit run and after the first letter of a weekday or month
   name breaks their pattern without changing what a reader sees. */
const ZW = '‌';
const WORDS = /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|tomorrow|today|tonight|morning|evening|evenings|afternoon|weekend|weekday|weekdays|noon)\b/gi;
function nz(s) {
  const t = String(s == null ? '' : s)
    .replace(/\d{2,}/g, (m) => m.split('').join(ZW))
    .replace(/(\d)([:.,\/-])(\d)/g, `$1${ZW}$2${ZW}$3`)
    .replace(WORDS, (w) => w[0] + ZW + w.slice(1))
    .replace(/\b(AM|PM)\b/g, (m) => m[0] + ZW + m[1])
    .replace(/(\d) /g, `$1${ZW} `);
  return esc(t);
}
const nzbr = (s) => nz(s).replace(/\r?\n/g, '<br>');

const telOf = (p) => 'tel:' + String(p).replace(/[^\d+]/g, '').replace(/^(\d{10})$/, '+1$1');
const first = (q) => String(q.name || '').trim().split(/\s+/)[0] || 'there';

/* Every link carries our own color, so Gmail never paints its blue on it. */
const mailLink = (e, color) => `<a href="mailto:${esc(e)}" style="color:${color};text-decoration:underline;word-break:break-all;">${esc(e)}</a>`;
const telLink = (p, color) => `<a href="${telOf(p)}" style="color:${color};text-decoration:underline;white-space:nowrap;">${esc(p)}</a>`;
const mapsHref = 'https://maps.google.com/?q=' + encodeURIComponent(L.address);
const addrLink = (color) => `<a href="${mapsHref}" style="color:${color};text-decoration:none;font-size:13px;">${nz(L.address)}</a>`;
const siteLink = (color) => `<a href="${L.site}" style="color:${color};text-decoration:underline;">${esc(L.siteLabel)}</a>`;

const TZ = { timeZone: 'America/New_York' };
const when = (at) => (at instanceof Date ? at : new Date(at || Date.now()));
function received(at) {
  return new Intl.DateTimeFormat('en-US', { ...TZ, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(when(at)) + ' Eastern';
}
function receivedShort(at) {
  return new Intl.DateTimeFormat('en-US', { ...TZ, weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(when(at));
}

const VIA = { brochure: 'The QR code in the brochure', sign: 'The QR code on the sign', table: 'The QR code on the open house table card' };
const viaOf = (q) => (q.via ? VIA[q.via] || q.via : 'Not from a QR code');

/* Every question on the form, in form order: [label, value, kind]. An empty answer stays empty here
   and prints as "Not given", never blank. */
function rows(q) {
  const agent = q.agent === 'yes' ? (q.agentName ? `Yes, ${q.agentName}` : 'Yes, name not given') : q.agent === 'no' ? 'No' : '';
  return [
    ['Name', q.name, 'text'],
    ['Email', q.email, 'email'],
    ['Phone', q.phone, 'phone'],
    ['Best times to see the house', q.times, 'text'],
    ['Working with an agent', agent, 'text'],
    ['Message', q.message, 'text'],
  ].map(([k, v, t]) => [k, v && String(v).trim() ? String(v).trim() : '', t]);
}
const rowsText = (q) => rows(q).map(([k, v]) => `${k}: ${v || NOT_GIVEN}`);

function valueHtml(v, t) {
  if (!v) return `<span style="color:${C.slate};font-style:italic;">${NOT_GIVEN}</span>`;
  if (t === 'email') return mailLink(v, C.goldText);
  if (t === 'phone') return telLink(v, C.goldText);
  return nzbr(v);
}

function table(list) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.rule};margin:6px 0 26px 0;">` +
    list.map(([k, v, t]) => `<tr><td style="padding:12px 0;border-bottom:1px solid ${C.rule};">` +
      `<div style="font-family:${SANS};font-size:13px;line-height:18px;color:${C.slate};">${esc(k)}</div>` +
      `<div style="font-family:${SANS};font-size:16px;line-height:25px;color:${C.ink};padding-top:3px;word-break:break-word;">${valueHtml(v, t)}</div></td></tr>`).join('') +
    '</table>';
}

/* The one primary action: full width inline (a phone with styles stripped still gets it); the class lets
   desktop readers that keep the style block size it to its words. VML twin for Outlook. */
function button(href, label) {
  return `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${esc(href)}" style="height:52px;v-text-anchor:middle;width:300px;" arcsize="4%" stroke="f" fillcolor="${C.dusk}"><w:anchorlock/><center style="color:${C.stone};font-family:Arial,sans-serif;font-size:16px;">${esc(label)}</center></v:roundrect><![endif]-->` +
    `<!--[if !mso]><!-- --><table role="presentation" class="btn" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;"><tr>` +
    `<td bgcolor="${C.dusk}" align="center" style="background-color:${C.dusk};border-radius:2px;">` +
    `<a class="btn-a" href="${esc(href)}" style="display:block;padding:16px 24px;font-family:${SANS};font-size:16px;line-height:20px;font-weight:500;color:${C.stone};text-decoration:none;text-align:center;border-radius:2px;">${esc(label)}</a>` +
    `</td></tr></table><!--<![endif]-->`;
}

const preheaderHtml = (s) => `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:transparent;opacity:0;">${esc(s)}${'&#8199;&#847;'.repeat(60)}</div>`;

function head(title) {
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" style="color-scheme:light only;"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(title)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
:root{color-scheme:light only;supported-color-schemes:light only}
@font-face{font-family:'Newsreader';src:url(${L.site}/fonts/d4-newsreader-latin.woff2) format('woff2');font-weight:200 800;font-style:normal}
@font-face{font-family:'Instrument Sans';src:url(${L.site}/fonts/d4-instrument-sans-var.woff2) format('woff2');font-weight:400 500;font-style:normal}
body{margin:0;padding:0;width:100%!important;-webkit-text-size-adjust:100%}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important;font-size:inherit!important;font-family:inherit!important;font-weight:inherit!important;line-height:inherit!important}
@media (min-width:600px){.btn{width:auto!important}.btn-a{display:inline-block!important;padding:16px 32px!important}}
</style></head>`;
}

function shell({ title, preheader, eyebrow, body, footerNote }) {
  return `${head(title)}
<body style="margin:0;padding:0;background-color:${C.ground};">
${preheaderHtml(preheader)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.ground}" style="background-color:${C.ground};">
<tr><td align="center" style="padding:16px 8px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">
<tr><td bgcolor="${C.dusk}" style="background-color:${C.dusk};padding:28px 24px 24px 24px;">
  <div style="font-family:${SANS};font-size:12px;line-height:16px;letter-spacing:2.4px;text-transform:uppercase;color:${C.gold};">${esc(eyebrow)}</div>
  <div style="font-family:${SERIF};font-weight:300;font-size:30px;line-height:38px;color:${C.stone};padding-top:6px;"><a href="${L.site}" style="color:${C.stone};text-decoration:none;">${nz(L.name)}</a></div>
</td></tr>
<tr><td bgcolor="${C.stone}" style="background-color:${C.stone};padding:30px 24px 22px 24px;">
${body}
</td></tr>
<tr><td bgcolor="${C.dusk}" style="background-color:${C.dusk};padding:28px 24px;">
  <div style="font-family:${SERIF};font-weight:300;font-size:22px;line-height:28px;color:${C.stone};">${esc(L.agent)}</div>
  <div style="font-family:${SANS};font-size:12px;line-height:18px;letter-spacing:1.6px;text-transform:uppercase;color:${C.gold};padding-top:6px;">${esc(L.broker)}</div>
  <div style="font-family:${SANS};font-size:15px;line-height:26px;color:${C.foot};padding-top:14px;">
    ${mailLink(L.email, C.stone)}<br>${telLink(L.phone, C.stone)}<br>${siteLink(C.stone)}
  </div>
  <div style="font-family:${SANS};font-size:13px;line-height:19px;color:${C.fine};padding-top:18px;">${addrLink(C.fine)}</div>
  ${footerNote ? `<div style="font-family:${SANS};font-size:13px;line-height:19px;color:${C.fine};padding-top:10px;">${footerNote}</div>` : ''}
  <div style="font-family:${SANS};font-size:12px;line-height:18px;color:${C.fine};padding-top:10px;">Equal Housing Opportunity</div>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
}

const flag = (s, mb) => `<div style="font-family:${SANS};font-size:16px;line-height:24px;color:${C.goldText};border-left:3px solid ${C.goldText};padding:2px 0 2px 12px;margin:0 0 ${mb}px 0;">${s}</div>`;

/* 1) To the person who filled in the form: where the request stands, their answers back, in the agent's voice. */
function receipt(q) {
  const f = first(q);
  const subject = `${f}, I have your showing request for ${L.name}`;
  const preheader = 'I will reply personally to set a time. Your answers are below to check.';
  const body = `${flag(`Request received ${nz(receivedShort(q.at))}. Next, I reply to set a time.`, 22)}
<h1 style="margin:0 0 18px 0;font-family:${SERIF};font-weight:300;font-size:30px;line-height:36px;color:${C.ink};">Thank you, ${esc(f)}</h1>
<p style="${P}">Your request for a private showing of ${nz(L.name)} in ${esc(L.town)} has reached me. I will reply personally to set a time that works for you.</p>
<p style="${P}">Here is what you sent, for your records:</p>
${table(rows(q))}
<a href="${L.site}" style="display:block;margin:0 0 18px 0;"><img src="${L.photo}" width="552" alt="${esc(L.photoAlt)}" style="width:100%;max-width:552px;height:auto;display:block;border:0;font-family:${SANS};font-size:14px;color:${C.slate};"></a>
<p style="${P}">If you would like to look around before we meet, the full 3D walk-through of ${esc(L.tourWhat)} is on the site.</p>
${button(TOUR, 'Walk through in 3D')}
<p style="${P}padding-top:22px;">To add anything, reply to this email, or call or text me at ${telLink(L.phone, C.goldText)}.</p>
<p style="margin:0 0 4px 0;font-family:${SANS};font-size:16px;line-height:26px;color:${C.ink};">${esc(L.agentFirst)}</p>`;
  const text = [`Request received ${receivedShort(q.at)}. Next, I reply to set a time.`, '', `Thank you, ${f}`, '',
    `Your request for a private showing of ${L.name} in ${L.town} has reached me. I will reply personally to set a time that works for you.`, '',
    'Here is what you sent, for your records:', '', ...rowsText(q), '',
    `The full 3D walk-through of ${L.tourWhat}: ${TOUR}`, '',
    `To add anything, reply to this email, or call or text me at ${L.phone}.`, '', L.agentFirst, '',
    `${L.agent}, ${L.broker}`, L.email, L.phone, L.siteLabel, L.address, 'Equal Housing Opportunity'].join('\n');
  return { subject, preheader, html: shell({ title: subject, preheader, eyebrow: L.place, body }), text };
}

/* 2) To the agent: who is waiting and the one action first, then every answer and where they came from. */
function alert(q) {
  const f = first(q);
  const subject = `${q.name} would like to see ${L.name}`;
  const preheader = `Best times: ${q.times || 'not given'}. Received ${receivedShort(q.at)}.`;
  const replyHref = `mailto:${q.email}?subject=${encodeURIComponent('Your showing of ' + L.name)}`;
  const extra = [['Received', received(q.at), 'text'], ['Came from', viaOf(q), 'text']];
  const body = `${flag('Waiting on you: reply to set a time.', 18)}
<h1 style="margin:0 0 12px 0;font-family:${SERIF};font-weight:300;font-size:30px;line-height:36px;color:${C.ink};">${esc(q.name)} would like to see the house</h1>
<p style="${P}">Reply to this email and it goes straight to ${esc(f)}.</p>
${button(replyHref, 'Reply to ' + f)}
<p style="${P}padding-top:16px;">${q.phone ? `Or call ${telLink(q.phone, C.goldText)}` : 'No phone number given.'}</p>
${table(rows(q).concat(extra))}
<p style="margin:0;font-family:${SANS};font-size:16px;line-height:24px;color:${C.slate};">${esc(f)} also got a copy of these answers, signed by you, with your email and phone.</p>`;
  const text = ['Waiting on you: reply to set a time.', '', `${q.name} would like to see the house`, '',
    `Reply to this email and it goes straight to ${f}.`, q.phone ? `Or call ${q.phone}` : 'No phone number given.', '',
    ...rowsText(q), ...extra.map(([k, v]) => `${k}: ${v}`), '',
    `${f} also got a copy of these answers, signed by you, with your email and phone.`, '', `From the showing form on ${L.siteLabel}.`].join('\n');
  return { subject, preheader, html: shell({ title: subject, preheader, eyebrow: 'Showing request', body,
    footerNote: `From the showing form on ${siteLink(C.fine)}.` }), text };
}

module.exports = { LISTING, receipt, alert, rows, esc };
