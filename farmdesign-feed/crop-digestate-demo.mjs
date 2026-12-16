import {manureDryMatterDemo} from './manure-dry-matter-demo.mjs';

/** A made-up 2.25 ha example. No author input, native output or animal-to-digester stream. */
export function cropDigestateDemo(){
 const d=manureDryMatterDemo(),t=d.tables,FrmID=d.farmId;
 Object.assign(t.FRM[0],{Name:'Fabricated crop digester example',
  DigestateHumifCoeff:.3,ProportionCH4inBiogas:.55,LowerHeatingValueCH4:35.8});
 t.HHD=[{FrmID,HhdID:1,Name:'Fabricated household'}];
 t.HMR=[{FrmID,HmrID:1,HhdID:1,_Number:1}];
 t.PRD.push({...t.PRD[0],PrdID:2,Name:'Crop residues',FullSelfSupply:false,
  ToAnimals:0,ToSoil:0,ToBedding:0,ToEnergyProduction:100,FreshYield:100,
  DMContent:50,AshContent:10,DegradationRateEP:.5});
 return d;
}
