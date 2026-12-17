import { getPack } from './registry.js';
import { execute } from './trace.js';

self.onmessage = event => {
  const { requestId, problemId, approachId, input } = event.data;
  try {
    const pack = getPack(problemId);
    if (!pack) throw new Error('This problem has no runner in this release.');
    self.postMessage({ requestId, result: execute(pack, approachId, input) });
  } catch (error) {
    self.postMessage({ requestId, error: error.message || 'The input could not be evaluated.' });
  }
};
