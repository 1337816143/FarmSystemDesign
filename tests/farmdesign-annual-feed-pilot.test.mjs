import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateAnnualFeedIntake} from '../src/farmdesign/annual-structure.js';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import {feedDemo} from '../farmdesign-feed/demo.mjs';
const claim=d=>({schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,
  tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),certifiedNoProductCropIds:[2]});
test('public fabricated demo reaches annual wrapper and emits only intake and structure',()=>{
 const doc=feedDemo(),copy=structuredClone(doc), c=claim(doc),r=evaluateAnnualFeedIntake(doc,c);
 assert.equal(r.farmId,doc.farmId);assert.equal(r.native,false);assert.equal(r.searchEligible,false);
 assert.deepEqual(doc,copy);
 assert.deepEqual(r.periods.map(p=>Object.values(p.indicators).map(x=>[x.available,x.required])),[[[255,400],[-60,200]],[[85,1060],[-20,530]]]);
 assert.equal(r.periods[0].indicators.EDM.deviationPercent,-36.25);
 assert.deepEqual(r.bounds.map(x=>[x.indicator,x.status]),[['EDM','within'],['STR','outside']]);
});
test('stale or partial confirmation fails without taking claims from imported metadata',()=>{
 const doc=feedDemo(),c=claim(doc);doc.feedIntakeDeclaration=c;
 assert.throws(()=>evaluateAnnualFeedIntake(doc),{code:'feed-coverage-unconfirmed'});
 c.sourceComplete=false;assert.throws(()=>evaluateAnnualFeedIntake(doc,c),{code:'feed-coverage-unconfirmed'});
 c.sourceComplete=true;c.tableCounts.PRD=72;assert.throws(()=>evaluateAnnualFeedIntake(doc,c),{code:'missing-rows-PRD'});
 c.tableCounts.PRD=1;c.certifiedNoProductCropIds=[];assert.throws(()=>evaluateAnnualFeedIntake(doc,c),{code:'feed-no-crop-product-coverage'});
});
test('layout uses version guard, same-farm identity, and confirmed herd arithmetic',()=>{
 const doc=feedDemo(),c=claim(doc);doc.provenance.version='5.0';
 assert.throws(()=>evaluateAnnualFeedIntake(doc,c),{code:'document-version-mode'});
 doc.provenance.version='4.21.7.0';doc.tables.ANM[0].FrmID=432;
 assert.throws(()=>evaluateAnnualFeedIntake(doc,c),{code:'mixed-farm'});
 doc.tables.ANM[0].FrmID=doc.farmId;doc.tables.ANM[0].AnmNumber=3;
 assert.equal(evaluateAnnualFeedIntake(doc,c).periods[0].indicators.EDM.required,600);
});
