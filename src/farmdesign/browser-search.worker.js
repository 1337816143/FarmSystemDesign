// Dedicated worker: no native API, network, or shared server state.
import {optimizeBrowser} from './browser-optimizer.js';
import {evaluateAccounting} from './accounting.js';

self.addEventListener('message', async ({data:{document, options}}) => {
  try {
    const report = await optimizeBrowser(document, options, {
      evaluate:evaluateAccounting,
      onProgress:({generation,evaluations,feasible,frontier}) =>
        self.postMessage({type:'progress', generation, evaluations, feasible, frontier})
    });
    // Only move numeric changes back to the UI. Never overwrite a project with
    // full documents supplied by the optimizer, and don't clone all 24 tables N times.
    const {candidates:points,...metadata} = report;
    const candidates = points.map(({document:ignore,...candidate})=>candidate);
    self.postMessage({type:'result', report:{...metadata,candidates}});
  } catch(error) {
    self.postMessage({type:'error', message:String(error.message || error)});
  }
});
