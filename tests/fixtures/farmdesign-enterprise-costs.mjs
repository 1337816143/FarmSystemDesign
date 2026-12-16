/** Fabricated inputs to exercise sign, capital, and hourly-return rules. */
import {productLedgerFixture,productLedgerDraft} from './farmdesign-product-ledgers.mjs';
export {productLedgerDraft as costDraft};

export function costFixture(){
  const d=productLedgerFixture(),t=d.tables;
  Object.assign(t.ECN[0],{InterestRate:10,OtherAnimalCosts:60,HiredCasualLabor:30});
  Object.assign(t.HMR[0],{RegularLaborInput:60,CasualLaborInput:0});
  t.MCH=[{FrmID:d.farmId,MchID:1,MchNumber:2,Price:1000,Depreciation:10,OperationalCosts:5}];
  t.BLD=[{FrmID:d.farmId,BldID:1,BldNumber:1,Price:3000,Depreciation:2,OperationalCosts:7}];
  return d;
}
