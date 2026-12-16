import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cropDiversity} from '../src/farmdesign/crop-diversity.js';
const fixture=()=>({schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,provenance:{version:'4.21.7.0'},farmId:1,tables:{
 FRM:[{FrmID:1}],ROT:[{RotID:2,FrmID:1},{RotID:3,FrmID:1}],CRP:[4,5,6].map(CrpID=>({CrpID,FrmID:1,SpeciesNumber:1,SpeciesProportions:'1'})),RCR:[
 {RcrID:7,CrpID:4,RotID:2,Area:1},{RcrID:8,CrpID:4,RotID:3,Area:2},{RcrID:9,CrpID:5,RotID:2,Area:1},{RcrID:10,CrpID:6,RotID:2,Area:0}] }});
test('weights activity areas, merging rows across rotations by crop ID',()=>{
 const d=fixture(),r=cropDiversity(d);
 assert.equal(r.status,'computed');assert.equal(r.activeCropActivities,2);assert.equal(r.areaHa,4);
 assert.equal(r.shannon,-.75*Math.log(.75)-.25*Math.log(.25));
 assert.equal(r.margalef,1/Math.log(40000));
 assert.deepEqual(d,fixture());
});
test('fail closed for undocumented version or inputs',()=>{
 for(const mutate of [d=>d.provenance.version='4.21.5.0',d=>d.tables.ROT[0].FrmID=2,
 d=>d.tables.RCR[1].RcrID=7,d=>d.tables.RCR[1].RotID=0,d=>d.tables.RCR[1].Area=-1,
 d=>d.tables.RCR[1].Area=null,d=>d.tables.CRP[0].SpeciesNumber=null,d=>d.tables.CRP[0].SpeciesNumber=0,
 d=>d.tables.CRP[0].SpeciesNumber=2,d=>d.tables.CRP[0].SpeciesProportions='',d=>d.tables.RCR[2].Area=0,
 d=>d.tables.RCR.forEach(r=>r.Area*=1e-5)]){
   const d=fixture();mutate(d);const r=cropDiversity(d);
   assert.equal(r.status,'unavailable');assert.ok(!Object.hasOwn(r,'margalef')&&!Object.hasOwn(r,'shannon'));
 }
});
test('inactive mixture does not affect a positive supported calculation',()=>{
 const d=fixture();d.tables.CRP[2].SpeciesNumber=3;assert.deepEqual(cropDiversity(d),cropDiversity(fixture()));
});
