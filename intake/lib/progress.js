function filled(v){
  if (Array.isArray(v)) return v.length > 0;
  return typeof v === 'string' && v.trim() !== '';
}

export function computeProgress(steps, values){
  let total = 0, done = 0;
  const perStep = steps.map(step => {
    let any = false, allReq = true, reqCount = 0;
    for (const f of step.fields){
      total++;
      const ok = filled(values[f.name]);
      if (ok) { done++; any = true; }
      if (!f.optional){ reqCount++; if (!ok) allReq = false; }
    }
    if (reqCount > 0 && allReq) return 'done';
    if (reqCount === 0 && any) return 'done';
    return any ? 'partial' : 'empty';
  });
  const pct = total ? Math.round((done / total) * 100) : 0;
  return { pct, perStep };
}
