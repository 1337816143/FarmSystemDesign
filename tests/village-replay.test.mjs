import test from 'node:test';
import assert from 'node:assert/strict';
import {addActual, addRecord, demoWorkspace, freeze, readWorkspace, replay} from '../src/twin/model.js';

test('water revisions enter on their available date and preserve committed activities', () => {
  const workspace=demoWorkspace();
  const old=replay(workspace,'2027-09-20');
  const updated=replay(workspace,'2028-03-21');
  const july=run=>run.monthly.find(row=>row.label==='2028-07');
  assert.equal(july(old).caps.water,1100);
  assert.equal(july(updated).caps.water,650);
  assert.equal(old.baseline.result.feasible,true);
  assert.equal(updated.baseline.result.feasible,false);
  assert.ok(updated.adjusted.result.feasible);
  assert.ok(july(updated).adjusted.water<=650);
  const committed=list=>list.filter(event=>event.start<updated.asOf);
  for (const plot of workspace.project.plots) {
    assert.deepEqual(committed(updated.adjusted.schedules[plot.id]),committed(updated.baseline.schedules[plot.id]));
  }
});

test('later observations and feedback preserve the archived decision and reject tampered results', async () => {
  const workspace=demoWorkspace();
  const run=await freeze(workspace,'2028-03-21');
  let extended=addRecord({...workspace,runs:[run]},{
    id:'late',period:'2028-07',knownOn:'2028-04-01',metric:'water',kind:'allocation',source:'Later revision',value:700,owner:'holding',
  });
  extended=addActual(extended,{id:'gauge',runId:run.id,period:'2028-07',metric:'water',value:470,
    measuredOn:'2028-08-02',source:'Example meter',option:'adjusted',kind:'example'});
  const restored=await readWorkspace(JSON.parse(JSON.stringify(extended)));
  assert.equal(restored.runs[0].id,run.id);
  assert.deepEqual(restored.runs[0].result,run.result);
  assert.equal(restored.actuals[0].value,470);
  assert.equal(replay(restored,'2028-04-02').monthly.find(row=>row.label==='2028-07').caps.water,700);
  const tampered=structuredClone(restored);
  tampered.runs[0].result.monthly.find(row=>row.label==='2028-07').caps.water=1000;
  await assert.rejects(readWorkspace(tampered),/snapshot/);
});
