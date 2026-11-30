import {searchPlans} from './model.js';
import {FARMSTEPS_IDENTITY} from './identity.generated.js';
self.onmessage=e=>{try{const result=searchPlans(e.data,{onProgress:progress=>self.postMessage({type:'progress',...progress})});self.postMessage({type:'result',result:{...result,engineSource:FARMSTEPS_IDENTITY}});}catch(error){self.postMessage({type:'error',code:error.code||'calculation',detail:error.detail||''});}};
