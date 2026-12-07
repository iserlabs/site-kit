import { mergeConfig } from './lib/merge.js';
import { computeProgress } from './lib/progress.js';
import { buildSummary } from './lib/summary.js';
import { buildPageHTML, buildSchema, IC_CLIP, IC_CHECK } from './lib/markup.js';
import { ANSWERS_FILENAME, buildAnswersFile } from './lib/answers.js';
import { INTAKE_SETS, pagesOf } from '../src/intake/profiles.mjs';

/* The questions live in the kit (src/intake/questions), so this page is served from the kit's root (see `pnpm intake`). */
const QUESTIONS = new URL('../src/intake/questions/', import.meta.url);
const CHOICE_KEY = 'sitekit-intake:choice:v1';

async function loadJSON(path){
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return r.json();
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
    const { schema, values } = window.__intake;
    const text = buildSummary(schema, values);
    if (text.split('\n').length < 2){ setStatus('Fill in a few answers first, then copy.', 'note'); return; }
    try {
      await doCopy(text);
      btn.innerHTML = `Copied ${IC_CHECK}`;
      setStatus('Copied. Now open a new email and paste it in, then send.', 'note');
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
const pill = (name, value, label) => `<label class="pillopt"><input type="radio" name="${name}" value="${value}"><span>${label}</span></label>`;

function showPicker(){
  document.title = 'Site kickoff';
  document.getElementById('app').innerHTML = `<main id="main" class="picker">
    <span class="eyebrow">A private working space</span>
    <h1>What are we building?</h1>
    <p class="lead">Pick one. The questions that follow are only the ones that matter for it.</p>
    <fieldset><legend>The site is</legend><div class="pillset">${Object.entries(INTAKE_SETS).map(([id, p]) => pill('profile', id, p.label)).join('')}</div></fieldset>
    <fieldset id="variant-set" hidden><legend>What kind of business</legend><div class="pillset"></div></fieldset>
    <button class="btn" type="button" id="start" disabled>Start</button>
  </main>`;
  const start = document.getElementById('start');
  const variantSet = document.getElementById('variant-set');
  let shownFor = null;
  const pick = () => {
    const profile = document.querySelector('input[name=profile]:checked')?.value;
    const set = INTAKE_SETS[profile];
    if (profile !== shownFor){
      shownFor = profile;
      variantSet.querySelector('.pillset').innerHTML = (set?.variants || []).map(v => pill('variant', v.id, v.label)).join('');
    }
    variantSet.hidden = !set?.variants;
    const variant = set?.variants ? document.querySelector('input[name=variant]:checked')?.value : set?.variant;
    start.disabled = !profile || !variant;
    return { profile, variant };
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
    loadJSON(new URL(`${choice.variant}.json`, QUESTIONS))
  ]);
  const merged = mergeConfig(base, variant);
  const pages = pagesOf(choice.profile);
  for (const section of Object.values(merged.sections || {})){
    for (const f of section.fields || []){
      if (f.name === 'pages') f.options = f.options.map(slug => ({ value: slug, label: pages[slug]?.label ?? slug }));
    }
  }
  document.title = 'Site kickoff';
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
