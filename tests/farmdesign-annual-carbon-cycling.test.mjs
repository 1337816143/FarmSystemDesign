import test from 'node:test';
import assert from 'node:assert/strict';
import {project,declared} from './fixtures/farmdesign-carbon-soil-synthetic.mjs';
import {evaluateAnnualCarbonSoilAndCycling as expand,evaluateAnnualCarbonSoilTerms as prior,CARBON_CYCLING_SCHEMA} from '../farmdesign-nutrients/engines/annual-carbon-soil-transfers.js';
import {calculateComponent,specification} from '../farmdesign-nutrients/bridge.js';

// Independent calculations from the public, fabricated project's crop, herd and manure records.
const area=2.25,g=.8,feed=1000/2.5*(1-.2)*.46,product=2*.1*365*.25*.45;
const bedding=(1000/2.5*.5+1000/2.5*.2)*.46,digesterC=100*.9*.45,cropManure=bedding+digesterC;
const manureStart=[305.6,64/3,64*4/15].map(x=>x*.46);
const stable=manureStart.map((x,i)=>x*(1-[.16,.3,.06][i])),sum=xs=>xs.reduce((a,b)=>a+b,0);
const own=sum(stable)+20.25*.3,purchased=.5*40*.5*.4,manure=own+purchased;
const manureInputs=sum(manureStart)-bedding+cropManure+purchased,cropNet=feed+cropManure-80*.45;
const soilDecayOM=area*10000*.2*1000*.001*.01*g;
const ordinaryLossC=sum(stable.map((x,i)=>x*(1-[.4,.36,.28][i]/g)));
const fertilizerLossOM=2*purchased*(1-.32/g);
const immobilization=310+manure-.5*(soilDecayOM+2*ordinaryLossC+fertilizerLossOM+20.25*.7);
const close=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-8,a+' differs from '+b);
const get=(r,k)=>r.ratios.find(x=>x.key===k||x.id===k);
const review=(x,c,extra)=>({schema:CARBON_CYCLING_SCHEMA,farmId:x.farmId,
 fieldOMReviewed:true,dormantHerdIds:c.manure?.dormantHerdIds??[],animal:c.manure?.beforeTreatment.animal??null,...extra});
const calculate=(d=project(),c=declared(d),x)=>expand(d,c,review(d,c,x)).cycling;
const statuses=(r)=>[...r.ratios,...r.immobilization].map(x=>x.status);
const web=(d,extra={})=>calculateComponent('carbonSoil',d,{...Object.fromEntries(specification('carbonSoil',d).fields.map(x=>[x.key,x.number?'2.25':'confirmed'])),...extra});

test('three ratios, two immobilization bases and unchanged previous report',()=>{
 const d=project(),c=declared(d),claim=review(d,c),old=structuredClone({d,c,claim});
 const {cycling:r,...untouched}=expand(d,c,claim);
 assert.deepEqual({d,c,claim},old);assert.deepEqual(untouched,prior(d,c));
 assert.equal(r.ratios.length,3);assert.equal(r.immobilization.length,2);
 for(const [key,num,den] of [['AnimalEfficiency',product,feed],['ManureEfficiency',manure,manureInputs],['SoilCropEfficiency',cropNet,manure]]){
  const got=get(r,key);close(got.value,100*num/den);close(got.numerator,num);close(got.denominator,den);
  assert.equal(got.unit,'%');assert.equal(got.flowUnit,'kg C/year');
 }
 assert(get(r,'SoilCropEfficiency').value>100);
 for(const [row,n,unit] of [[r.immobilization[0],immobilization,'kg C/year'],[r.immobilization[1],immobilization/area,'kg C/ha/year']]){
  close(row.value,n);assert.equal(row.unit,unit);
 }
});
test('signed result changes with soil decay and fertilizer, but not erosion',()=>{
 const d=project();d.tables.ENV[0].OmDegradationRate=30;
 const expected=immobilization-.5*29*soilDecayOM;assert(expected<0);
 let r=calculate(d);
 close(r.immobilization[0].value,expected);close(r.immobilization[1].value,expected/area);
 d.tables.ENV[0].ErosionAmount*=19;
 r=calculate(d);close(r.immobilization[0].value,expected);
 d.tables.FRT[0].Amount+=10;
 r=calculate(d);close(r.immobilization[0].value,expected+.4);
 close(get(r,'AnimalEfficiency').value,100*product/feed);
 close(get(r,'ManureEfficiency').value,100*(manure+1)/(manureInputs+1));
 close(get(r,'SoilCropEfficiency').value,100*cropNet/(manure+1));
});
test('missing or unsupported field inputs do not erase unrelated ratios',()=>{
 assert.deepEqual(statuses(calculate(project(),undefined,{fieldOMReviewed:false})),['finite','finite','finite','unavailable','unavailable']);
 const noPotential=project();delete noPotential.tables.ENV[0].ActiveOM;
 assert.equal(calculate(noPotential).immobilization[0].reason,'carbon-cycle-soil-decay');
 const badManure=project();badManure.tables.MAN[0].HumificationCoeff=0;
 assert.equal(calculate(badManure).immobilization[0].reason,'carbon-cycle-manure-humification');
 for(const x of [null,undefined,0,-.01,.81,'0.32']){
  const d=project();if(x===undefined)delete d.tables.FRT[0].HumificationCoeff;else d.tables.FRT[0].HumificationCoeff=x;
  const r=calculate(d);
  assert.deepEqual(statuses(r),['finite','finite','finite','unavailable','unavailable']);
  assert.equal(r.immobilization[0].reason,'carbon-cycle-fertilizer-humification');
 }
 const d=project();d.tables.FRT[0].Amount=0;delete d.tables.FRT[0].HumificationCoeff;delete d.tables.FRT[0].DMContent;
 close(calculate(d).immobilization[0].value,immobilization-purchased+.5*fertilizerLossOM);
});
test('unresolved and outside-scope inputs do not yield proxy ratios or immobilization',()=>{
 const d=project();d.tables.FRT[0].DMContent=0;
 const r=calculate(d);assert.deepEqual(statuses(r),['finite','unavailable','unavailable','unavailable','unavailable']);
 assert(r.immobilization.every(x=>x.reason==='carbon-fertilizer-zero-dm'));
 const cfr=project();cfr.tables.CFR.push({CfrID:1,CrpID:1,FrtID:1,Amount:7});
 assert.deepEqual(statuses(calculate(cfr)),statuses(r));
 const noPurchases=project();noPurchases.tables.FRT=[];
 assert.deepEqual(statuses(calculate(noPurchases)),statuses(r));
 const off=project();off.tables.MAN[0].FractionToSoil=.5;
 assert.deepEqual(statuses(calculate(off)),Array(5).fill('unavailable'));
 const bad=project();bad.tables.PRD[0].ToBurning=1;
 assert.throws(()=>calculate(bad),{code:'carbon-crop-fuel'});
 assert.throws(()=>calculate(project(),undefined,{archivedAnswer:5}),{code:'carbon-cycling-review'});
 assert.throws(()=>web(project(),{area:'2.5'}),{code:'transfer-area'});
});
test('zero recorded feed gives an undefined ratio even when animal-product carbon is positive',()=>{
 const x=project();x.tables.PRD[0].ToAnimals=0;const r=get(calculate(x),'AnimalEfficiency');
 close(r.numerator,product);assert.equal(r.denominator,0);
 assert.equal(r.value,null);assert.equal(r.reason,'carbon-zero-denominator');
});
test('workbench bridge uses distinct confirmations and no proxy goals',()=>{
 const x=project(), full=web(x), r=full.cycling;
 assert.deepEqual(Object.keys(r),['ratios','immobilization']);
 assert(!Object.hasOwn(full.groups[0],'ratio'));assert.equal(full.rows.length,6);
 close(get(r,'AnimalEfficiency').result.value,100*product/feed);
 close(r.immobilization[0].value,immobilization);
 for(const [flag,want] of [['cs-om-field',['finite','finite','finite','unavailable','unavailable']],
  ['cs-manure-storage',['finite','unavailable','unavailable','unavailable','unavailable']],
  ['cs-fertilizer',['finite','unavailable','unavailable','unavailable','unavailable']],
  ['cs-fresh',Array(5).fill('unavailable')],['cs-erosion',Array(5).fill('finite')]]){
  const changed=web(x,{[flag]:''}).cycling;
  assert.deepEqual([...changed.ratios.map(m=>m.result),...changed.immobilization].map(m=>m.state),want,flag);
 }
});
