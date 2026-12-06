import { mergeConfig } from './lib/merge.js';
import { computeProgress } from './lib/progress.js';
import { buildSummary } from './lib/summary.js';
import { buildPageHTML, buildSchema, IC_CLIP, IC_CHECK } from './lib/markup.js';
import { ANSWERS_FILENAME, buildAnswersFile } from './lib/answers.js';
import { INTAKE_SETS, VARIANT_LABELS } from '../src/intake/profiles.mjs';

/* The questions live in the kit (src/intake/questions), so this page is served from the kit's root (see `pnpm intake`). */
const QUESTIONS = new URL('../src/intake/questions/', import.meta.url);
const CHOICE_KEY = 'sitekit-intake:choice:v1';

async function loadJSON(path){
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return r.json();
}

/* What this form asks of nobody: no logo, no client name. A neutral shell the questions fill. */
const SHELL = {
  client: { name: '', sendTarget: '' },
  brand: { brandLabel: 'Site kickoff' }
};

/* ---------- color helpers: derive the warm token set from a few config values ---------- */
function hexToRgb(h){
  h = String(h || '').replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function toHex(x){ return Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0'); }
function mix(a, b, amt){
  const x = hexToRgb(a), y = hexToRgb(b);
  return '#' + toHex(x.r + (y.r - x.r) * amt) + toHex(x.g + (y.g - x.g) * amt) + toHex(x.b + (y.b - x.b) * amt);
}

function applyBrand(brand){
  const b = brand || {};
  const p = b.palette || {};
  const root = document.documentElement.style;
  const accent = p.accent || '#b26a48';
  const accent2 = p.accent2 || accent;
  const bg = p.bg || '#f6f0e6';
  const ink = p.ink || '#332f29';
  const set = {
    '--clay': accent,
    '--clayd': p.accentDark || mix(accent, '#000000', 0.16),
    '--sage': accent2,
    '--saged': p.accent2Dark || mix(accent2, '#000000', 0.22),
    '--cream': bg,
    '--cream2': p.bg2 || mix(bg, '#000000', 0.05),
    '--paper': p.paper || mix(bg, '#ffffff', 0.42),
    '--ink': ink,
    '--muted': p.muted || mix(ink, bg, 0.42),
    '--line': p.line || mix(bg, ink, 0.16)
  };
  for (const k in set) root.setProperty(k, set[k]);
}

function setFavicon(accent, letter){
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'>` +
    `<circle cx='16' cy='16' r='14.5' fill='none' stroke='${accent}' stroke-width='1.8'/>` +
    `<text x='16' y='22' font-family='Georgia,serif' font-weight='600' font-size='17' fill='${accent}' text-anchor='middle'>${letter}</text></svg>`;
  const link = document.querySelector('link[rel="icon"]') || document.createElement('link');
  link.rel = 'icon';
  link.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
  document.head.appendChild(link);
}

/* ---------- render + wire ---------- */
function render(merged, choice){
  const schema = buildSchema(merged);
  document.getElementById('app').innerHTML = buildPageHTML(merged);
  window.__intake = { merged, choice, schema };
  wire(schema);
  document.getElementById('change-profile')?.addEventListener('click', () => {
    try { localStorage.removeItem(CHOICE_KEY); } catch {}
    showPicker();
  });
}

function wire(schema){
  const form = document.querySelector('.ob-form');
  const bar = document.querySelector('.progbar i');
  const pb = document.querySelector('.progbar');
  const railLinks = [...document.querySelectorAll('#rail a')];
  const values = {};
  window.__intake.values = values;

  function collect(){
    form.querySelectorAll('input, textarea').forEach(el => {
      if (el.name === 'company_hp') return;
      if (el.type === 'checkbox'){
        const arr = new Set(values[el.name] || []);
        el.checked ? arr.add(el.value) : arr.delete(el.value);
        values[el.name] = [...arr];
      } else if (el.type === 'radio'){
        if (el.checked) values[el.name] = el.value;
      } else {
        values[el.name] = el.value;
      }
    });
    const { pct, perStep } = computeProgress(schema, values);
    if (bar) bar.style.width = pct + '%';
    if (pb) pb.setAttribute('aria-valuenow', String(pct));
    railLinks.forEach((a, i) => {
      a.classList.remove('done', 'partial');
      if (perStep[i] === 'done') a.classList.add('done');
      else if (perStep[i] === 'partial') a.classList.add('partial');
    });
  }

  if ('IntersectionObserver' in window){
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting){
          const id = en.target.id;
          railLinks.forEach(a => a.classList.toggle('active', a.dataset.target === id));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('.step').forEach(s => spy.observe(s));
  }

  const { profile, variant } = window.__intake.choice;
  const key = `sitekit-intake:${profile}:${variant}:v1`;
  let t;
  function save(){
    try { localStorage.setItem(key, JSON.stringify(values)); } catch {}
    const s = document.querySelector('.saved');
    if (s){ s.classList.add('show'); clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove('show'), 1500); }
  }
  function restore(){
    let data;
    try { data = JSON.parse(localStorage.getItem(key) || 'null'); } catch { return; }
    if (!data) return;
    Object.assign(values, data);
    form.querySelectorAll('input, textarea').forEach(el => {
      const v = data[el.name];
      if (el.type === 'checkbox') el.checked = Array.isArray(v) && v.includes(el.value);
      else if (el.type === 'radio') el.checked = v === el.value;
      else if (v != null) el.value = v;
    });
  }

  form.addEventListener('input', () => { collect(); clearTimeout(t); t = setTimeout(save, 500); });
  form.addEventListener('change', () => { collect(); save(); });

  restore();
  collect();
  wireSave();
  wireCopy();
  wireClear(key, form, collect);
}

function setStatus(msg, kind){
  const s = document.querySelector('.form-status');
  if (!s) return;
  s.textContent = msg;
  s.className = 'form-status' + (kind ? ' is-' + kind : '');
}

async function doCopy(text){
  if (navigator.clipboard?.writeText){ await navigator.clipboard.writeText(text); return; }
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
  document.body.appendChild(ta); ta.select();
  const ok = document.execCommand('copy'); document.body.removeChild(ta);
  if (!ok) throw new Error('copy failed');
}

/* Downloads sitekit-answers.json: { profile, variant, values }, the file `site-kit new --answers` reads. */
function wireSave(){
  const btn = document.getElementById('save-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const { choice, values } = window.__intake;
    const file = buildAnswersFile(choice.profile, choice.variant, values);
    if (!Object.keys(file.values).length){ setStatus('Fill in a few answers first, then save.', 'note'); return; }
    const blob = new Blob([JSON.stringify(file, null, 2) + '\n'], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = ANSWERS_FILENAME;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setStatus(`Saved as ${ANSWERS_FILENAME} in your downloads. Send us that file. If a download does not work, use Copy my answers instead.`, 'note');
  });
}

function wireCopy(){
  const btn = document.getElementById('copy-btn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const { schema, values, merged } = window.__intake;
    const text = buildSummary(schema, values, { clientName: merged.client?.name });
    if (text.split('\n').length < 2){ setStatus('Fill in a few answers first, then copy.', 'note'); return; }
    try {
      await doCopy(text);
      btn.innerHTML = `Copied ${IC_CHECK}`;
      const to = merged.client?.sendTarget;
      setStatus(`Copied. Now open a new email${to ? ' to ' + to : ''} and paste it in, then send.`, 'note');
      setTimeout(() => { btn.innerHTML = `Copy my answers ${IC_CLIP}`; }, 3000);
    } catch {
      setStatus('Could not copy automatically. Select your answers and copy them manually.', 'err');
    }
  });
}

function wireClear(key, form, collect){
  const btn = document.getElementById('clear-draft');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (!confirm('Clear everything you have entered and start fresh?')) return;
    try { localStorage.removeItem(key); } catch {}
    form.reset();
    const v = window.__intake.values;
    for (const k in v) delete v[k];
    collect();
  });
}

/* ---------- profile first, then that profile's questions ---------- */
function showPicker(){
  applyBrand({});
  setFavicon('#b26a48', 'S');
  document.title = 'Site kickoff';
  const profiles = Object.entries(INTAKE_SETS);
  document.getElementById('app').innerHTML = `<main id="main" class="picker">
    <span class="eyebrow">A private working space</span>
    <h1>What are we building?</h1>
    <p class="lead">Pick one. The questions that follow are only the ones that matter for it.</p>
    <fieldset><legend>The site is</legend><div class="pillset">${profiles.map(([id, p]) =>
      `<label class="pillopt"><input type="radio" name="profile" value="${id}"><span>${p.label}</span></label>`).join('')}</div></fieldset>
    <fieldset id="variant-set" hidden><legend>What kind of business</legend><div class="pillset">${INTAKE_SETS.client.variants.map(v =>
      `<label class="pillopt"><input type="radio" name="variant" value="${v}"><span>${VARIANT_LABELS[v] || v}</span></label>`).join('')}</div></fieldset>
    <button class="btn" type="button" id="start" disabled>Start</button>
  </main>`;
  const start = document.getElementById('start');
  const variantSet = document.getElementById('variant-set');
  const pick = () => {
    const profile = document.querySelector('input[name=profile]:checked')?.value;
    const variant = document.querySelector('input[name=variant]:checked')?.value;
    variantSet.hidden = profile !== 'client';
    start.disabled = !profile || (profile === 'client' && !variant);
    return { profile, variant: profile === 'client' ? variant : INTAKE_SETS[profile]?.variants[0] };
  };
  document.querySelector('.picker').addEventListener('change', pick);
  start.addEventListener('click', () => {
    const choice = pick();
    try { localStorage.setItem(CHOICE_KEY, JSON.stringify(choice)); } catch {}
    startForm(choice);
  });
}

async function startForm(choice){
  const [base, variant] = await Promise.all([
    loadJSON(new URL('_base.json', QUESTIONS)),
    loadJSON(new URL(`${choice.variant}.json`, QUESTIONS)).catch(() => ({}))
  ]);
  const merged = mergeConfig(base, variant, SHELL);
  applyBrand(merged.brand);
  document.title = 'Site kickoff';
  setFavicon('#b26a48', 'S');
  render(merged, choice);
}

/* ---------- boot ---------- */
function boot(){
  let choice = null;
  try { choice = JSON.parse(localStorage.getItem(CHOICE_KEY) || 'null'); } catch {}
  if (choice?.profile && choice?.variant) startForm(choice);
  else showPicker();
}
boot();
