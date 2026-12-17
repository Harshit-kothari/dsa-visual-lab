// Display wording for the corresponding reviewed Python implementations.
const overrides = {
  'binary-search/native-index-of': {
    name: 'Python list.index (linear)',
    idea: 'Use list.index to find the first matching position; return -1 when it raises ValueError.',
    steps: ['Validate the sorted input.', 'Call values.index(target).', 'Catch ValueError when there is no match.', 'Return the matching index or -1.'],
    sourceAdaptation: ''
  },
  'binary-search/bundled-library-bisect': {
    name: 'Python bisect_left',
    idea: 'Find the insertion position with Python’s bisect_left, then verify that the target is present.',
    steps: ['Validate the sorted input and target.', 'Call bisect_left(values, target).', 'Find the first position whose value is at least target.', 'Verify equality at the returned insertion index.'],
    sourceAdaptation: ''
  },
  'number-of-1-bits/reference-built-in-function': {
    idea: 'Format the unsigned integer in binary and count its one digits using Python built-ins.',
    steps: ['Format n with bin(n).', 'Count the one characters with str.count.', 'Return that count.']
  },
  'encode-and-decode-strings/length-prefix': {
    idea: 'Write a length-prefixed record. For compatibility with saved records, lengths count UTF-16 code units; the Python implementation handles this through UTF-16 bytes.'
  },
  'lru-cache/ordered-map': { name: 'OrderedDict with explicit recency' }
};

export function pythonTeaching(problemId, approach) {
  return { ...approach, ...overrides[`${problemId}/${approach.id}`] };
}

export function pythonQuestionText(text) {
  return String(text).replace('JavaScript Unicode code points', 'Unicode code points').replace('JavaScript Number', 'a floating-point number');
}
