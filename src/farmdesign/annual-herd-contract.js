export const HERD_REFERENCE='4.21.7.0';
export const HERD_ENGINE_VERSION='0.1.0';
export const HERD_PROFILE='FarmSystemDesign/FarmDESIGN/4.21.7.0/annual-herd-labour-v1';
export const HERD_DECLARATION='FarmSystemDesign.AnnualHerdLabourDeclaration.v1';
export const HERD_SCOPE='one-farm-one-household-one-member-one-model-year';
export const HERD_UNITS=Object.freeze({
  area:'ha',cropLabour:'h/ha/year',herdLabour:'h/head/year',farmLabour:'h/year',
  liveWeight:'kg/head',livestockUnits:'LU/head',replacementRate:'ratio-0-to-1'
});

const labour=[['FarmLabour','农场固定用工','Fixed farm labour'],['CropLabour','种植用工','Crop labour'],
  ['HerdLabour','畜群用工（含固定工时）','Herd labour (including fixed hours)'],
  ['HiredLabor','雇工','Hired labour'],['OwnLabour','家庭可用工时','Family hours available'],
  ['Balance','家庭工时余缺','Family labour balance']];
export const HERD_INDICATORS=Object.freeze([
  ['Herd.LiveWeight','畜群总活重','Total livestock live weight','kg'],
  ['Herd.LivestockUnits','牲畜单位总数','Total livestock units','LU'],
  ...labour.flatMap(([key,zh,en])=>['Regular','Casual'].map((type,i)=>[
    'Labour.'+key+'.'+type,(i?'临时 · ':'常规 · ')+zh,(i?'Casual · ':'Regular · ')+en,'h/year'
  ])),
  ['Labour.HouseholdAvailableWorkTime','家庭全年可用工时','Total family work time available','h/year'],
  ['Labour.HouseholdFarmLabor','家庭农场用工（核算差额）','Family farm work (accounting residual)','h/year'],
  ['Labour.HouseholdOffFarmLabor','家庭农外用工','Family off-farm work','h/year'],
  ['Labour.HouseholdLeisureTime','家庭剩余工时（核算差额）','Remaining family time (accounting residual)','h/year']
].map(Object.freeze));
