/** Mount a single read-only regular labour check inside confirmed annual results. */
import {esc} from '../utils.js';

const labels={
  below:['低于下限','Below the lower bound'],
  within:['在区间内','Within bounds'],
  above:['高于上限','Above the upper bound']
};
const enabled=d=>Array.isArray(d?.optimization?.indicators)&&d.optimization.indicators.some(row=>
  row?.Constrain===true&&row.EntityType==='sLabour'&&row.ObjName==='LabourBalance.Balance'&&row.Variable==='Regular');

export async function showRegularLabourLimit(root,doc,run,t){
  const host=root.querySelector('[data-regular-constraint-slot]');
  if(!host||!run||!enabled(doc))return;
  const attached=()=>host.isConnected&&root.contains(host);
  host.textContent=t('正在核对常规工时约束…','Checking the regular labour limit…');
  try{
    const {reviewAnnualRegularLabour}=await import('./annual-regular-constraint.js');
    if(!attached())return;
    const r=await reviewAnnualRegularLabour(doc,run);
    if(!attached())return;
    const {minimum,maximum}=r.outputIndicator;
    const title=t('常规工时余缺','Regular labour balance');
    const status=t(...labels[r.status]);
    const pending=t('本项只核对常规工时，未判断全农场可行性。未在此核对的其他约束：'+r.otherLimitsNotChecked+' 项。',
      'This checks regular hours only, not whole-farm feasibility. Other constraints not checked here: '+r.otherLimitsNotChecked+'.');
    host.innerHTML='<div class="fd-alert'+(r.status==='within'?'':' warning')+'" data-regular-labour-status="'+esc(r.status)+'">'+
      '<strong>'+title+': <span data-regular-hours>'+esc(r.value)+'</span> h/year · '+status+'</strong>'+
      '<p>'+t('原设区间','Declared range')+': <span data-regular-lower>'+esc(minimum)+'</span> – '+
      '<span data-regular-upper>'+esc(maximum)+'</span> h/year</p><p>'+pending+'</p>'+
      '<a href="./docs/FARMDESIGN_REGULAR_LABOUR_LIMIT.md" target="_blank" rel="noopener noreferrer">'+
      t('核算口径','Calculation details')+'</a></div>';
  }catch{
    if(attached())host.innerHTML='<p role="alert" class="fd-alert warning" data-regular-labour-error>'+
      t('未核对常规工时约束。请核对年度声明、项目标识和原设区间。','Regular labour limit not checked. Review the annual declaration, case identity and bounds.')+'</p>';
  }
}
