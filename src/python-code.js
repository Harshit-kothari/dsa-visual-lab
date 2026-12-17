// Passive, reviewed Python source. It is displayed or downloaded, never evaluated.
let loading;
export async function pythonSource(problemId, approachId) {
  loading ||= fetch(new URL('../data/python-solutions.json', import.meta.url)).then(response => {
    if (!response.ok) throw new Error('The bundled Python solutions could not load. Rebuild the application.');
    return response.json();
  }).then(data => {
    if (data.schemaVersion !== 1 || data.language !== 'python') throw new Error('Unsupported Python source bundle.');
    return data;
  }).catch(error => { loading = null; throw error; });
  const data = await loading, source = data.problems?.[problemId]?.[approachId];
  if (!source || typeof source.code !== 'string' || typeof source.algorithm !== 'string') throw new Error('This approach has no reviewed Python implementation.');
  return source;
}

const KEYWORDS = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
export function tokenizePython(source) {
  source = String(source);
  const pattern = /#[^\n]*|(?:[rRuUbBfF]{0,2})(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(?:0[xX][\da-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?)\b|\b[A-Za-z_]\w*\b/g;
  const tokens = [];
  for (const match of source.matchAll(pattern)) {
    const value = match[0], start = match.index;
    const type = value.startsWith('#') ? 'comment' : /^[rRuUbBfF]{0,2}['"]/.test(value) ? 'string' : /^\d/.test(value) ? 'number' : KEYWORDS.has(value) ? 'keyword' : 'identifier';
    tokens.push({ type, value, start, end: start + value.length });
  }
  return tokens;
}

export function pythonProgram(source) {
  return `${source.code}\nif __name__ == "__main__":\n    import json\n    import sys\n    sys.stdin.reconfigure(encoding="utf-8-sig")\n    print(json.dumps(solve(json.load(sys.stdin)), ensure_ascii=True, allow_nan=False))\n`;
}
