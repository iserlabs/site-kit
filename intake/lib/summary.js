function val(f, v){
  const label = x => f.options?.find(o => o.value === x)?.label ?? x;
  if (Array.isArray(v)) return v.map(label).join(', ');
  return typeof v === 'string' ? label(v.trim()) : '';
}

export function buildSummary(schema, values){
  const lines = ['Site kickoff answers:', ''];
  for (const step of schema){
    const rows = [];
    for (const f of step.fields){
      const v = val(f, values[f.name]);
      if (v) rows.push(`${f.label}: ${v}`);
    }
    if (rows.length){
      lines.push(`## ${step.title}`, ...rows, '');
    }
  }
  return lines.join('\n').trim();
}
