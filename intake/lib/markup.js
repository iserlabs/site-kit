/* Pure HTML builders (no DOM access) so the rendered markup is unit-testable. */

export const IC_CLIP = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M6 15V5.5A2.5 2.5 0 0 1 8.5 3H16"/></svg>`;
export const IC_CHECK = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l6 6L20 6"/></svg>`;

const SHORT = new Set(['text', 'email', 'tel', 'url']);

export function buildSchema(merged){
  const steps = [];
  for (const id of merged.order || []){
    const s = merged.sections?.[id];
    if (!s || s.enabled === false) continue;
    const fields = (s.fields || []).filter(f => f.enabled !== false);
    for (const c of merged.custom || []){ if (c.section === id) fields.push(c); }
    steps.push({ id, title: s.title, lead: s.lead, fields });
  }
  steps.push({
    id: 'anything', title: 'Anything else',
    lead: 'Anything on your mind, or that we did not ask about. This comes straight to us.',
    fields: [{ name: 'anything', label: 'Anything else you want us to know', type: 'textarea', optional: true }]
  });
  return steps;
}

function optHint(f){
  return (f.optional ? ' <span class="hint">(optional)</span>' : '') + (f.hint ? ` <span class="hint">${f.hint}</span>` : '');
}
function inputType(f){ return ({ email: 'email', tel: 'tel', url: 'url' })[f.type] || 'text'; }

function shortFieldHTML(f){
  const ph = f.placeholder ? ` placeholder="${f.placeholder}"` : '';
  return `<div class="field"><label for="f_${f.name}">${f.label}${optHint(f)}</label>
    <input id="f_${f.name}" name="${f.name}" type="${inputType(f)}"${ph}></div>`;
}

function fullFieldHTML(f){
  if (f.type === 'note') return `<p class="step-note">${f.label}</p>`;
  if (f.type === 'textarea'){
    const ph = f.placeholder ? ` placeholder="${f.placeholder}"` : '';
    return `<div class="field full"><label for="f_${f.name}">${f.label}${optHint(f)}</label>
      <textarea id="f_${f.name}" name="${f.name}"${ph}></textarea></div>`;
  }
  if (f.type === 'checkbox-group' || f.type === 'radio-group'){
    const t = f.type === 'checkbox-group' ? 'checkbox' : 'radio';
    const items = (f.options || []).map(o =>
      `<label class="pillopt"><input type="${t}" name="${f.name}" value="${o}"><span>${o}</span></label>`).join('');
    return `<div class="field full"><label>${f.label}${optHint(f)}</label><div class="pillset">${items}</div></div>`;
  }
  return `<div class="field full">${shortFieldHTML(f).replace('<div class="field">', '').replace(/<\/div>$/, '')}</div>`;
}

function stepHTML(step, n){
  const num = String(n).padStart(2, '0');
  let out = '', buf = [];
  const flush = () => {
    if (!buf.length) return;
    if (buf.length === 1) out += fullFieldHTML(buf[0]);
    else out += `<div class="f-grid">${buf.map(shortFieldHTML).join('')}</div>`;
    buf = [];
  };
  for (const f of step.fields){
    if (SHORT.has(f.type || 'text')) buf.push(f);
    else { flush(); out += fullFieldHTML(f); }
  }
  flush();
  return `<fieldset class="step" id="s_${step.id}" data-step="${step.title}">
    <div class="step-h"><span class="step-n" aria-hidden="true">${num}</span><h2>${step.title}</h2></div>
    ${step.lead ? `<p class="step-note">${step.lead}</p>` : ''}
    ${out}
  </fieldset>`;
}

function railHTML(schema){
  const items = schema.map(s =>
    `<a href="#s_${s.id}" data-target="s_${s.id}">
       <span class="rdot"><svg viewBox="0 0 24 24"><path d="M4 12l6 6L20 6"/></svg></span>
       <span class="rl">${s.title}</span></a>`).join('');
  return `<nav class="rail" aria-label="Sections"><div class="rail-h">Your progress</div><div id="rail">${items}</div></nav>`;
}

const META_ICONS = {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7z"/>',
  mail: '<path d="M4 5h16v11H8l-4 4z"/>'
};
function metaHTML(meta){
  const items = meta || [
    { icon: 'clock', text: 'About 10 quiet minutes' },
    { icon: 'shield', text: 'Private, saved as you go' },
    { icon: 'mail', text: 'Comes straight to us' }
  ];
  return items.map(m =>
    `<span><svg viewBox="0 0 24 24">${META_ICONS[m.icon] || META_ICONS.clock}</svg> ${m.text}</span>`).join('');
}

export function mastheadHTML(brand, client){
  const kicker = brand.brandLabel || 'Project Kickoff';
  const wordmark = brand.wordmark || client.name || 'Project Kickoff';
  if (brand.logo){
    return `<span class="tb-brand"><img class="tb-logo" src="${brand.logo}" alt="${wordmark}">
      <span class="tb-word"><span class="tb-kick">${kicker}</span></span></span>`;
  }
  const letter = (brand.mark || wordmark).trim().charAt(0).toUpperCase();
  return `<span class="tb-brand"><span class="seal" aria-hidden="true"><span>${letter}</span></span>
    <span class="tb-word"><span class="tb-name">${wordmark}</span><span class="tb-kick">${kicker}</span></span></span>`;
}

export function buildPageHTML(merged){
  const brand = merged.brand || {};
  const hero = brand.hero || {};
  const client = merged.client || {};
  const schema = buildSchema(merged);
  const mailto = client.sendTarget
    ? `mailto:${client.sendTarget}?subject=${encodeURIComponent((client.name || 'Project') + ' kickoff')}` : '';
  const seeSite = brand.seeSite
    ? `<a class="btn ghost" style="min-height:40px;padding:9px 18px;font-size:.9rem" href="${brand.seeSite}" target="_blank" rel="noopener">See the site</a>` : '';

  const topbar = `<div class="topbar"><div class="wrap">
    ${mastheadHTML(brand, client)}
    <div class="tb-right"><span class="saved" aria-live="polite">Draft saved</span><button type="button" class="tb-change" id="change-profile">Change what we are building</button>${seeSite}</div>
  </div><div class="progbar" role="progressbar" aria-label="Kickoff progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div></div>`;

  const heroSec = `<section class="ob-hero"><div class="wrap">
    <span class="eyebrow">${hero.eyebrow || 'A private working space'}</span>
    <h1>${hero.title || "Let's build your website together."}</h1>
    <p class="lead">${hero.lead || hero.intro || 'Take your time. Answer what feels easy first, and skip anything you are not sure about. There is no wrong way to do this.'}</p>
    <div class="ob-meta">${metaHTML(hero.meta)}</div>
  </div></section>`;

  const steps = schema.map((s, i) => stepHTML(s, i + 1)).join('');
  const submit = `<div class="submit-zone">
    <h2>Send it to us</h2>
    <p>When you are ready, save your answers as a file and send it to us, or copy them and paste them into an email or message. You do not have to fill in everything. Send what you have and we will do the rest together.</p>
    <div class="submit-row">
      <button class="btn" type="button" id="save-btn">Save my answers</button>
      <button class="btn ghost" type="button" id="copy-btn">Copy my answers ${IC_CLIP}</button>
      ${mailto ? `<a class="btn ghost" id="mail-btn" href="${mailto}">Email ${client.sendTarget}</a>` : ''}
    </div>
    <p class="form-status" role="status" aria-live="polite"></p>
    ${mailto ? `<div class="mail-to">Our email: <a href="${mailto}">${client.sendTarget}</a></div>` : ''}
    <p class="draftline">Your answers save on this device as you type. <button type="button" id="clear-draft">Clear and start over</button></p>
  </div>`;

  const footNote = merged.footer?.note || 'Your answers stay on this device until you copy and send them. Nothing is submitted automatically.';
  const foot = `<footer class="ob-foot"><div class="wrap">
    <span>&copy; 2026 ${client.name ? client.name + '. ' : ''}Private project kickoff.</span>
    <span>${footNote}</span>
  </div></footer>`;

  const shell = `<div class="shell">${railHTML(schema)}
    <main id="main"><form class="ob-form" novalidate>
      <input type="text" name="company_hp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
      ${steps}${submit}
    </form></main></div>`;

  return topbar + heroSec + shell + foot;
}
