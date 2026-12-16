import {manureSitesDemo} from './demo.mjs';

/** Synthetic, not a course farm. Two herds, a pasture and two stable types. */
export function manureDryMatterDemo(){
 const d=manureSitesDemo(),t=d.tables;
 t.FRM[0].Name='Fabricated manure dry matter example';
 t.ANM[0].Whereabouts='7300|1460|0|0';
 t.MAN=t.MAN.filter(r=>r.ProducedAtSite!=='Y');
 for(const row of t.MAN)row.FractionBeddingMaterial=row.ManID===1?1:0;
 Object.assign(t.PRD[0],{AshContent:8,NContent:2,PContent:.3,KContent:.5,ToBedding:.5});
 Object.assign(t.APR[0],{ToAnimals:0,Production:.1,AshContent:10,NContent:2,PContent:.5,KContent:1});
 // Whole-storage fractions. Only the active oxygen streams contribute.
 Object.assign(t.ENV[0],{TextureFactor:1,MoistPeriodPf35:292,MeanTemperature:9.5});
 const settings=[[.75,.2,.04,.4],[1,.3,.19,.36],[0,0,.06,.28]];
 t.MAN.forEach((row,i)=>{
  const [FractionOxic,DegradationRateOxic,DegradationRateAnoxic,HumificationCoeff]=settings[i];
  Object.assign(row,{FractionOxic,DegradationRateOxic,DegradationRateAnoxic,HumificationCoeff});
 });
 return d;
}
