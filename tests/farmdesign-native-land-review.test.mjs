import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reviewNativeLand} from '../src/farmdesign/native-land-review.js';

const limit=(EntityType,ObjName,Variable,Minimum,Maximum,extra={})=>({EntityType,ObjName,Variable,Minimum,Maximum,CasID:9001,Constrain:true,Objective:false,...extra});
function sample(){return {farmId:9001,tables:{
 ROT:[{RotID:21,Name:'Field.A'},{RotID:22,Name:'Yard'}],
 RCR:[{RcrID:31,RotID:21,CrpID:41,Area:.3},{RcrID:32,RotID:21,CrpID:42,Area:.2},{RcrID:33,RotID:22,CrpID:41,Area:.1},{RcrID:34,RotID:21,CrpID:41,Area:.1}],
 CRP:[{CrpID:41,Name:'Crop A'},{CrpID:42,Name:'Crop B'}],GRP:[{GrpID:51,Name:'Trees.X'}],
 GCR:[{GcrID:1,GrpID:51,CrpID:41},{GcrID:2,GrpID:51,CrpID:41}]},optimization:{indicators:[
 limit('SumArea','Farm','Area',.7,1),limit('SumArea','Field.A','Area',.6,.6),limit('Area','Field.A.Trees.X','Frequency',.5,.8),limit('Area','Yard.Trees.X','Frequency',0,.9),
 limit('HouseholdBudget','HouseholdBudget','FreeBudget',0,99999,{Objective:true,Direction:1}),
 limit('OrganicMatter','Organic matter balance','Balance',0,0,{Constrain:false,Objective:true,Direction:-1})]}};}
test('source review keeps roles and computes farm, rotation, group share (duplicated members count once)',()=>{
 const d=sample(),copy=structuredClone(d),r=reviewNativeLand(d);
 assert.deepEqual(d,copy);
 assert.deepEqual(r.counts,{constraints:5,objectives:2,evaluated:4,pending:1});
 assert.deepEqual(r.rows.map(x=>x.status),['within','within','within','outside','unverified','unverified']);
 assert.ok(Math.abs(r.rows[2].value-2/3)<1e-12);assert.equal(r.rows[3].value,1);assert.equal(r.originalFeasibility,'not-assessed');
 d.tables.RCR[0].Area=.05;
 assert.deepEqual(reviewNativeLand(d).rows.slice(0,4).map(x=>x.status),['outside','outside','outside','outside']);
});
test('ambiguous names, invalid bounds, wrong case, and empty or zero denominator stay unverified',()=>{
 const d=sample();d.tables.ROT[1].Name='Farm';d.tables.CRP[1].Name='Trees.X';
 d.optimization.indicators[1].CasID=9002;
 assert.deepEqual(reviewNativeLand(d).rows.slice(0,3).map(x=>x.reason),['ambiguous-scope','different-case','ambiguous-scope']);
 d.tables.ROT[1].Name='Yard';d.tables.CRP[1].Name='Crop B';d.tables.RCR[2].Area=0;
 assert.equal(reviewNativeLand(d).rows[3].reason,'undefined-frequency');
 d.optimization.indicators[0].Minimum='0.7';
 assert.equal(reviewNativeLand(d).rows[0].reason,'invalid-limits');
});
test('both public author cases retain their unevaluated native conditions',()=>{
 const {cases}=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8'));
 for(const [id,kind,v] of [[79,'rotation',1.07],[80,'farm',.636]]){
  const r=reviewNativeLand(cases.find(x=>x.farmId===id));
  assert.deepEqual(r.counts,{constraints:11,objectives:3,evaluated:1,pending:10});
  const x=r.rows.find(q=>q.status==='within');assert.equal(x.scope.kind,kind);assert.ok(Math.abs(x.value-v)<1e-12);
 }
});
