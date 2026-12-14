import test from 'node:test';
import assert from 'node:assert/strict';
import {NAV_SECTIONS,bilingual,needsCaseBootstrapRefresh,projectAction} from '../src/workbench-shell.js';

test('navigation lists all existing workbench routes once',()=>{
 const all=NAV_SECTIONS.flatMap(section=>section.pages);
 const expected=['atlas','research','overview','resources','analysis','planner','experiments','twin','farmsteps','farmdesign','feedback','data','evidence','guide'];
 assert.deepEqual([...all].sort(),[...expected].sort());
 assert.ok(all.indexOf('farmsteps')<all.indexOf('farmdesign'));
});

test('project actions get the correct project domain and accessible label',()=>{
 for(const [page,expected] of [['atlas','case'],['overview','case'],['twin','twin'],['farmdesign','farmdesign'],['farmsteps','farmsteps'],['toString','case']]){
   const action=projectAction(page);
   assert.equal(action.handler,expected);
   assert.equal(bilingual(action.label,'both'),bilingual(action.label,'zh')+' / '+bilingual(action.label,'en'));
 }
});

test('initial case fetch does not restart independently mounted workspaces',()=>{
 for(const key of ['atlas','farmsteps','farmdesign','twin','guide']) assert.equal(needsCaseBootstrapRefresh(key),false);
 for(const key of ['overview','analysis','planner','data','evidence']) assert.equal(needsCaseBootstrapRefresh(key),true);
});
