function val(v){
  if (Array.isArray(v)) return v.join(', ');
  return typeof v === 'string' ? v.trim() : '';
}

export function buildSummary(schema, values, meta = {}){
  const lines = [`Project kickoff answers: ${meta.clientName || ''}`.trim(), ''];
  for (const step of schema){
    const rows = [];
    for (const f of step.fields){
      const v = val(values[f.name]);
      if (v) rows.push(`${f.label}: ${v}`);
    }
    if (rows.length){
      lines.push(`## ${step.title}`, ...rows, '');
    }
  }
  return lines.join('\n').trim();
}
