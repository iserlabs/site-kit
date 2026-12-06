function isObj(v){ return v && typeof v === 'object' && !Array.isArray(v); }

function deepMerge(a, b){
  if (!isObj(a) || !isObj(b)) return b === undefined ? a : b;
  const out = { ...a };
  for (const k of Object.keys(b)){
    out[k] = isObj(a[k]) && isObj(b[k]) ? deepMerge(a[k], b[k]) : b[k];
  }
  return out;
}

export function mergeConfig(base = {}, preset = {}, config = {}){
  const merged = deepMerge(deepMerge(base, preset), config);
  merged.custom = [
    ...(base.custom || []), ...(preset.custom || []), ...(config.custom || [])
  ];
  return merged;
}
