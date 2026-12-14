import test from 'node:test';
import assert from 'node:assert/strict';
import {sha256JSON} from '../src/frozen-run.js';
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

test('v0.1.0 replay remains readable with its original ID and feedback; altered metadata or results stay invalid', async () => {
  const workspace=demoWorkspace();
  const run=await freeze(workspace,'2028-03-21');
  // Source manifest and full snapshot hash from the v0.4.0 deployment.
  run.result.engine={
  "format": "FarmSystemDesign.FarmSTEPS.Source.v1",
  "engine": "farmsteps-compatible-0.1.0",
  "algorithm": "SHA-256",
  "modules": [
    {
      "path": "src/farmsteps/model.js",
      "bytes": 18323,
      "sha256": "b1a31078ccbdb47ba0b83a903ed24b2c1264e340c1e2f73d79c6b75da5a2c9a4"
    },
    {
      "path": "src/farmsteps/fixtures.js",
      "bytes": 4726,
      "sha256": "600bf00c444f0b7eb782497116fe5d7a0b8ebee5774e69883eb4137cddb3ea08"
    },
    {
      "path": "src/farmsteps/worker.js",
      "bytes": 418,
      "sha256": "5185389b2ed6d6a57a0178cd505e8689fda147c8a7a29be7953f3ab29c5a51c8"
    }
  ],
  "digest": "786781b8e44b8e87f0f5f3343063e917be4dec97e0a0405024a789fc2960a124",
  "notice": "Declared source identity, not runtime attestation or scientific validation."
};
  run.id='f1e076b5ef01122d75d0f118b6a4073f3e0789735d5c94bf82ce13013dad9df1';
  assert.equal(await sha256JSON('FarmSystem.VillageReplay.Snapshot.v1',run),
    'fdb4e317b3e8dd3e2ecc06169e844b38410183524c89d879b24e0a4d93eee370');
  const state=addActual({...workspace,runs:[run]},{id:'meter',runId:run.id,period:'2028-07',metric:'water',value:450,
    measuredOn:'2028-08-11',source:'Example meter',option:'adjusted',kind:'example'});
  const restored=await readWorkspace(structuredClone(state));
  assert.deepEqual(restored,state);
  assert.notEqual((await freeze(workspace,'2028-03-21')).id,run.id);
  const wrong=structuredClone(state);
  wrong.runs[0].result.feasible++;
  await assert.rejects(readWorkspace(wrong),/snapshot/);
  const forged=structuredClone(state);
  forged.runs[0].result.engine.modules[0].bytes++;
  forged.runs[0].id=await sha256JSON('FarmSystem.VillageReplay.Input.v1',
    {input:run.input,engine:forged.runs[0].result.engine});
  await assert.rejects(readWorkspace(forged),/snapshot/);
});
