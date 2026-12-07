// The launch kit's one script (served from the site, so the strict script rule allows it). Written out by tools/kit.py.
// Copy a caption or the subject: the clipboard when the browser allows it, else select the words so a long press copies them.
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-copy]');
  if (!b) return;
  const el = document.getElementById(b.dataset.copy), was = b.dataset.label || (b.dataset.label = b.textContent);
  try { await navigator.clipboard.writeText(el.dataset.text || el.textContent); b.textContent = 'Copied'; }
  catch { const r = document.createRange(); r.selectNodeContents(el); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selected, now copy'; }
  setTimeout(() => { b.textContent = was; }, 2600);
});

// Save a Reel: on an iPhone the share sheet offers Save Video, which puts it in Photos. The share has to start from a
// tap, so the first tap fetches the file and the second opens the sheet. Anywhere else it stays a plain download.
const ready = {};
document.addEventListener('click', async (e) => {
  const a = e.target.closest('a[data-share]');
  if (!a || !navigator.canShare) return;
  const url = a.dataset.share, name = url.split('/').pop(), type = 'video/mp4';
  if (!navigator.canShare({ files: [new File([''], name, { type })] })) return;
  e.preventDefault();
  if (ready[url]) { try { await navigator.share({ files: [ready[url]] }); } catch {} return; }
  const label = a.firstChild, was = label.textContent;
  label.textContent = 'Getting it ready ';
  try { const r = await fetch(url); ready[url] = new File([await r.blob()], name, { type }); label.textContent = 'Ready: tap to save '; }
  catch { label.textContent = was; location.href = url; }
});

// The plan as a checklist. Ticks are kept on this device only.
const KEY = '%%storage_key%%', steps = [...document.querySelectorAll('.plan .step')];
let done = new Set();
try { done = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch {}
function paint() {
  const next = steps.find((s) => !done.has(s.dataset.i));
  steps.forEach((s) => {
    const d = done.has(s.dataset.i);
    s.classList.toggle('done', d); s.classList.toggle('next', s === next);
    const b = s.querySelector('.tick'); b.setAttribute('aria-pressed', d); b.querySelector('.tl').textContent = d ? 'Done' : 'Mark done';
  });
  document.querySelector('.bar i').style.width = (done.size / steps.length * 100) + '%';
  document.querySelector('.pc').textContent = done.size + ' of ' + steps.length + ' done';
  const go = document.getElementById('next');
  const nx = document.querySelector('#nx b');
  if (next) { go.hidden = false; go.href = '#' + next.id; nx.textContent = next.querySelector('.day').textContent + ', ' + next.querySelector('h3').textContent; }
  else { go.hidden = true; nx.textContent = 'every step is done'; }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.tick'); if (!b) return;
  const i = b.closest('.step').dataset.i;
  done.has(i) ? done.delete(i) : done.add(i);
  try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch {}
  paint();
});
paint();
