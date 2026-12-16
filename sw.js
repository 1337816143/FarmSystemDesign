/* Only same-origin app assets. Never bulk-download/cache OpenStreetMap raster tiles. */
const VERSION='0.4.36';
const SCOPE=new URL(self.registration.scope),SCOPE_KEY=encodeURIComponent(SCOPE.pathname);
const CACHE=`farmsystem-shell-${SCOPE_KEY}-v${VERSION}`;
const LANGUAGE_SHELL=['./src/editorial-shell.js','./src/workbench-shell.js','./src/display-language.js','./src/farmdesign/i18n.js','./src/offline-language.js','./src/route-b-language.js'];
const FARMSTEPS_SHELL=['./farmsteps.css','./src/farmsteps/ui.js','./src/farmsteps/model.js','./src/farmsteps/worker.js','./src/farmsteps/identity.generated.js','./src/farmsteps/fixtures.js','./docs/FARMSTEPS.md'];
const SHELL=['./','./index.html','./styles.css','./studio.css','./research.css','./language.css','./redesign.css','./route-b-lab.css','./version.json','./vendor/leaflet.js','./vendor/leaflet.css','./src/version.js','./src/research.js','./src/hainan-atlas.js','./src/regional-data.js','./data/hainan/landcover-preview.png','./data/hainan/landcover-main-island-summary.json','./data/hainan/soil-ph-preview.png','./data/hainan/soil-ph-values.png','./data/hainan/soil-soc-preview.png','./data/hainan/soil-soc-values.png','./data/hainan/county-reference-2017.geojson','./src/i18n.js','./src/translations.generated.js','./src/evidence.generated.js','./icon.svg','./manifest.webmanifest','./src/app.js','./src/data.js','./src/model.js','./src/results.js','./src/frozen-run.js','./src/metric-contracts.js','./src/engine-identity.generated.js','./src/release-state.js','./src/provenance-ui.js','./src/map.js','./src/charts.js','./src/utils.js','./src/optimizer.worker.js'];
SHELL.push('./src/farmdesign/annual-regular-constraint.js','./src/farmdesign/annual-regular-panel.js','./docs/FARMDESIGN_REGULAR_LABOUR_LIMIT.md');
SHELL.push('./src/farmdesign/annual-product-ledgers.js','./src/farmdesign/annual-product-ledgers-panel.js','./docs/FARMDESIGN_PRODUCT_LEDGERS.md');
SHELL.push('./src/farmdesign/annual-enterprise-costs.js','./src/farmdesign/annual-enterprise-costs-panel.js','./docs/FARMDESIGN_ENTERPRISE_COSTS.md');
SHELL.push('./src/farmdesign/annual-profit-constraint.js','./src/farmdesign/annual-profit-panel.js','./docs/FARMDESIGN_OPERATING_PROFIT_LIMIT.md');
SHELL.push('./src/farmdesign/crop-diversity.js');
SHELL.push('./docs/FARMDESIGN_NATIVE_DECISION_REPLAY.md','./src/farmdesign/land-interval-panel.js','./src/farmdesign/land-interval-probe.js','./src/farmdesign/native-decision-contract.js','./src/farmdesign/native-reference-replay.js');
SHELL.push('./src/farmdesign/native-candidate-panel.js','./src/farmdesign/native-candidate-review.js','./docs/FARMDESIGN_SAVED_DECISIONS.md');
SHELL.push('./src/farmdesign/native-objective-review.js','./src/farmdesign/native-objective-forms.js','./src/farmdesign/annual-crop-energy-objective.js');
SHELL.push('./farmdesign-nutrients/engines/annual-environmental-objectives.js','./docs/FARMDESIGN_CROP_ENERGY_OBJECTIVE.md','./docs/FARMDESIGN_ENVIRONMENTAL_OBJECTIVES.md','./docs/FARMDESIGN_OBJECTIVE_EVIDENCE.md');
SHELL.push('./src/map-tools.js','./src/map-geolocation.js','./src/model-provenance.js','./docs/MODEL_VERSION_REGISTER.md',...FARMSTEPS_SHELL,'./src/twin/model.js','./src/twin/ui.js','./docs/research/CASE_VILLAGE_DIGITAL_TWIN.md');
SHELL.push('./src/study-records.js','./src/study-ui.js','./src/working-context.js','./src/scenario-batch.js','./src/scenario-batch-ui.js','./src/study-worker.js');
SHELL.push(...LANGUAGE_SHELL,'./src/spatial-inputs.js','./data/derived/spatial-inputs-2025.json','./src/atlas-status.js','./src/local-classification.js','./src/coverage-panel.js','./src/cover-summary.js','./src/landcover-layer.js','./src/regional-raster.js','./src/regional-atlas-layers.js','./vendor/geotiff.js','./vendor/proj4.js');
SHELL.push('./route-b/index.html','./route-b/src/app.js','./route-b/src/build.generated.js','./route-b/src/dated-contract.js','./route-b/src/dated-errors.js','./route-b/src/dated-events.mjs','./route-b/src/dated-ui.en.js','./route-b/src/dated-ui.js','./route-b/src/engine.js','./route-b/src/fixture.js','./route-b/src/i18n.js','./route-b/src/np-interface.js','./route-b/src/recovery.js','./route-b/src/research.en.js','./route-b/src/research.js','./route-b/src/ui-dynamic.en.js','./route-b/src/ui-static.en.js','./route-b/styles.css');
SHELL.push('./src/manure-np.js','./src/manure-np-input.js','./src/manure-np-ui.js','./docs/ROUTE_A_NP_CONTRACT.md');
SHELL.push('./offline.html','./src/offline-ui.js','./src/offline-bundle.js','./src/offline-downloads.js');
SHELL.push('./src/farmdesign/browser-workbench.js','./src/farmdesign/case-catalog.js','./src/farmdesign/browser-state.js','./src/farmdesign/browser-panels.js','./src/farmdesign/native-land-review.js','./src/farmdesign/browser-search.worker.js','./src/farmdesign/accounting.js','./src/farmdesign/browser-optimizer.js','./src/farmdesign/input-panel.js');
SHELL.push('./src/farmdesign/study-preview.js','./src/farmdesign/study-preview-panel.js','./src/farmdesign/household-study.js','./src/farmdesign/crop-digestion.js','./src/farmdesign/emissions-components.js','./docs/FARMDESIGN_HOUSEHOLD_STUDY.md','./docs/FARMDESIGN_CROP_DIGESTION.md','./docs/FARMDESIGN_EMISSIONS_COMPONENTS.md');
SHELL.push('./src/farmdesign/study-optional-panel.js','./src/farmdesign/soil-balances.js','./src/farmdesign/feed-study.js','./docs/FARMDESIGN_SOIL_STUDY.md','./docs/FARMDESIGN_FEED_STUDY.md');
SHELL.push('./src/farmdesign/annual-herd-contract.js','./src/farmdesign/annual-herd-panel.js','./docs/FARMDESIGN_ANNUAL_HERD_LABOUR.md');
SHELL.push('./src/farmdesign/annual-household-food-contract.js','./src/farmdesign/annual-household-food-panel.js',
 './src/farmdesign/annual-household-food.js','./src/farmdesign/annual-household-food-demo.js','./docs/FARMDESIGN_HOUSEHOLD_FOOD.md');
SHELL.push('./src/farmdesign/annual-animal-products-contract.js','./src/farmdesign/annual-animal-products-panel.js','./docs/FARMDESIGN_ANNUAL_ANIMAL_PRODUCTS.md');
SHELL.push('./src/farmdesign/annual-structure.js','./src/farmdesign/annual-structure-panel.js','./docs/FARMDESIGN_ANNUAL_STRUCTURE.md');
SHELL.push('./farmdesign-nutrients/index.html','./farmdesign-nutrients/preview.css','./farmdesign-nutrients/preview.js','./farmdesign-nutrients/bridge.js','./farmdesign-nutrients/demo.mjs','./farmdesign-nutrients/engines/fertilizer-imports.js','./farmdesign-nutrients/engines/soil-components.js','./farmdesign-nutrients/engines/bedding-to-manure.js','./farmdesign-nutrients/engines/crop-product-flows.js','./docs/FARMDESIGN_NUTRIENT_PILOT.md');
SHELL.push('./farmdesign-nutrients/engines/bedding-use.js','./docs/FARMDESIGN_BEDDING_USE.md');
SHELL.push('./farmdesign-nutrients/engines/native-npk-direct.js','./docs/FARMDESIGN_DIRECT_NPK_COMPONENTS.md');
SHELL.push('./farmdesign-nutrients/engines/annual-farm-gate.js','./docs/FARMDESIGN_FARM_GATE_NPK.md');
SHELL.push('./farmdesign-nutrients/engines/annual-carbon-gate.js','./docs/FARMDESIGN_CARBON_GATE.md');
SHELL.push('./farmdesign-nutrients/engines/annual-carbon-soil-transfers.js','./docs/FARMDESIGN_CARBON_SOIL_TRANSFERS.md');
SHELL.push('./farmdesign-nutrients/engines/annual-soil-losses.js','./docs/FARMDESIGN_SOIL_LOSSES.md');
SHELL.push('./farmdesign-nutrients/engines/animal-product-flows.js','./docs/FARMDESIGN_ANIMAL_PRODUCT_FLOWS.md');
SHELL.push('./farmdesign-feed/index.html','./farmdesign-feed/pilot.css','./farmdesign-feed/pilot.js','./farmdesign-feed/demo.mjs','./src/farmdesign/annual-feed-intake.js','./docs/FARMDESIGN_ANNUAL_FEED_INTAKE.md','./farmdesign-feed/energy-panel.js','./src/farmdesign/annual-feed-energy.js','./docs/FARMDESIGN_ANNUAL_FEED_ENERGY.md');
SHELL.push('./src/farmdesign/annual-feed-self-supply.js','./farmdesign-feed/self-supply-panel.js','./docs/FARMDESIGN_ANNUAL_FEED_SELF_SUPPLY.md');
SHELL.push('./farmdesign-nutrients/engines/manure-dry-matter.js','./farmdesign-feed/manure-dry-matter-demo.mjs','./farmdesign-feed/manure-dry-matter-panel.js','./docs/FARMDESIGN_MANURE_DRY_MATTER.md');
SHELL.push('./farmdesign-nutrients/engines/manure-storage.js','./farmdesign-feed/manure-storage-panel.js','./docs/FARMDESIGN_MANURE_STORAGE.md');
SHELL.push('./farmdesign-nutrients/engines/crop-digestate.js','./farmdesign-feed/crop-digestate-panel.js','./farmdesign-feed/crop-digestate-demo.mjs','./docs/FARMDESIGN_CROP_DIGESTATE.md');
SHELL.push('./src/farmdesign/annual-manure-sites.js','./farmdesign-feed/manure-sites-panel.js','./docs/FARMDESIGN_ANNUAL_MANURE_SITES.md');
SHELL.push('./src/farmdesign/native-pesticide-ledger.js','./docs/FARMDESIGN_PESTICIDE_LEDGER.md');
SHELL.push('./src/farmdesign/release-evidence.js','./docs/FARMDESIGN_BROWSER_RELEASE.md');
SHELL.push('./farmdesign.css','./src/farmdesign/ui.js','./src/farmdesign/api.js','./src/farmdesign/document.js','./src/farmdesign/input-controls.js','./src/farmdesign/original-ui.js','./src/farmdesign/original-language.js','./docs/FARMDESIGN_ORIGINAL_INTERFACE.md','./data/farmdesign/author-cases-2019.json','./data/farmdesign/native-field-map.json');
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 // Only replace this scope's app shell. Full bundles and user state are preserved.
 for(const key of await caches.keys()){
   if(key===CACHE)continue;
   if(key.startsWith(`farmsystem-shell-${SCOPE_KEY}-`)){await caches.delete(key);continue;}
   if(/^farmsystem-v\d+\.\d+\.\d+-/.test(key)){
     const legacy=await caches.open(key),entries=await legacy.keys();
     if(entries.length && entries.every(r=>{const u=new URL(r.url);return u.origin===SCOPE.origin&&u.pathname.startsWith(SCOPE.pathname);}))await caches.delete(key);
   }
 }
 await self.clients.claim();
})());});
async function completeBundleResponse(request){
 try{
   const meta=await caches.open(`farmsystem-full-meta-v1-${SCOPE_KEY}`);
   const active=await meta.match(new URL(`offline-active-v${encodeURIComponent(VERSION)}.json`,SCOPE));if(!active)return null;
   const identity=await active.json();if(identity.version!==VERSION||!/^[a-f0-9]{64}$/.test(identity.id))return null;
   const full=await caches.open(`farmsystem-full-v1-${SCOPE_KEY}-${identity.id}`);
   const marker=await full.match(new URL('offline-manifest.json',SCOPE));if(!marker)return null;
   const manifest=await marker.json();if(manifest.id!==identity.id)return null;
   const url=new URL(request.url);url.search='';url.hash='';if(url.pathname.endsWith('/'))url.pathname+='index.html';
   const response=await full.match(url);if(!response)return null;
   const range=request.headers.get('Range');if(!range)return response;
   const data=await response.arrayBuffer(),size=data.byteLength,match=/^bytes=(\d*)-(\d*)$/.exec(range);
   if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}});
   const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
   const end=match[1]?(match[2]?Math.min(Number(match[2]),size-1):size-1):size-1;
   if(start>=size||end<start)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}});
   const headers=new Headers(response.headers);headers.delete('Content-Encoding');headers.set('Content-Range',`bytes ${start}-${end}/${size}`);headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');
   return new Response(data.slice(start,end+1),{status:206,headers});
 }catch{return null;}
}

self.addEventListener('message',e=>{if(e.data?.type==='FARM_SHELL_IDENTITY'&&e.ports?.[0])e.ports[0].postMessage({cache:CACHE,shell:SHELL});});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 // Metadata already revalidates. Revalidate executable/UI assets too, so a warm HTTP
 // cache cannot keep old modules beside a fresh version.json. Large map data keep
 // their existing request/cache behavior; stored plans are never cleared here.
 const relative=u.pathname.slice(new URL(self.registration.scope).pathname.length);
 if(relative.startsWith('api/farmdesign/')||relative.startsWith('api/farmsteps/'))return;
 const shell=e.request.mode==='navigate'||relative.startsWith('farmdesign-nutrients/')||relative.startsWith('farmdesign-feed/')||relative==='version.json'||relative==='offline-manifest.json'||relative==='offline.html'||/^(?:(?:src|route-b\/src)\/.*\.m?js|(?:route-b\/)?(?:[^/]+\.css|index\.html))$/.test(relative);
 e.respondWith(fetch(e.request,shell?{cache:'no-cache'}:undefined).then(r=>{if(r.ok&&e.request.headers?.get('X-Farm-Offline-Bundle')!=='1'){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{}));}return r;}).catch(async()=>{const full=await completeBundleResponse(e.request);if(full)return full;const cache=await caches.open(CACHE),cached=await cache.match(e.request);if(cached)return cached;if(e.request.mode==='navigate'&&relative==='route-b/index.html'){const b=await cache.match('./route-b/index.html');if(b)return b;}if(e.request.mode==='navigate'&&['farmdesign-nutrients/','farmdesign-nutrients/index.html'].includes(relative)){const pilot=await cache.match('./farmdesign-nutrients/index.html');if(pilot)return pilot;}if(e.request.mode==='navigate'&&['farmdesign-feed/','farmdesign-feed/index.html'].includes(relative)){const pilot=await cache.match('./farmdesign-feed/index.html');if(pilot)return pilot;}if(e.request.mode==='navigate')return cache.match('./index.html');return new Response('Offline: this resource has not been cached.',{status:503,headers:{'Content-Type':'text/plain'}});}));
});
