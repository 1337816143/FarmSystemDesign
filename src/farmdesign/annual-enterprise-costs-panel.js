/** Optional cost memo, nested below the explicitly confirmed product ledger. */
import {esc} from '../utils.js';

const labels={
  'AnimalMargins.MarginPerHa':['每公顷畜牧毛利','Livestock margin per ha'],
  perHaProfit:['每公顷经营利润','Operating profit per ha'],
  ReturnToLabour:['家庭劳动回报','Return to family labour'],
  Depreciation:['机械与建筑折旧','Machinery and building depreciation'],
  Interest:['资本利息（单列）','Capital interest, separate indicator'],
  TotalVariableCosts:['变动成本','Variable costs'],
  TotalVariableCostsWithLabor:['含用工的变动成本','Variable costs with labour'],
  TotalFarmCosts:['全场总成本','Total farm costs'],
  OwnLabourCosts:['家庭劳动折价','Value of family labour'],
  homeUseValue:['家庭自用产品价值','Value of products consumed at home']
};
const view=n=>esc(n.toLocaleString('en-US',{maximumSignificantDigits:11}));
// Preserve the full value in the machine-readable data and its title.
const money=n=>esc(n.toLocaleString('en-US',Math.abs(n)<0.01?
  {maximumSignificantDigits:4}:{maximumFractionDigits:2}));
function restriction(key,t){
  switch(key){
    case 'regular-allocation':return t('常规用工扣除雇工后须为正，且在家庭可用工时以内。','Net regular hours must be positive and within the household’s available time.');
    case 'casual-availability':return t('仅核对过家庭可提供临时工时为零的情况。','Only zero available household casual hours have been checked.');
    case 'labour-basis':return t('需要临时用工和雇工记录，两类工价均须为正。','Casual labour and hiring records and both positive hourly rates are required.');
    case 'household-denominator':return t('家庭净工时不足，不能据此计算劳动回报。','Insufficient net household hours to calculate an hourly return.');
    case 'negative-household-charge':return t('家庭劳动折价为负的情形尚无原版对照。','Negative imputed household costs lack reference cases.');
    case 'negative-profit':return t('经营亏损时的每小时回报尚无原版对照。','Hourly returns for loss-making farms lack reference cases.');
    default:return '';
  }
}

function report(r,t){
  const {entries:e,basis:b}=r,units={
    ha:t(r.currency+'/公顷/年',r.currency+'/ha/year'),hour:t(r.currency+'/小时',r.currency+'/hour'),
    yr:t(r.currency+'/年',r.currency+'/year')};
  const line=(key,unit='yr')=>{
    const value=Object.hasOwn(e,key)?e[key]:b[key];
    const display=value===null?'<span data-cost-held>'+t('暂不计','Withheld')+'</span>':
      '<data value="'+esc(value)+'" title="'+esc(value)+'">'+money(value)+'</data>';
    return '<div data-cost-line="'+key+'"><dt>'+t(...labels[key])+'</dt><dd>'+display+
      '<small><bdi>'+esc(units[unit])+'</bdi></small></dd></div>';
  };
  const timing=b.hours;
  const area='<bdi>'+view(b.area)+'</bdi>',time='<bdi>'+view(timing.Regular.residual)+
    (timing.Casual.residual<0?' − ':' + ')+view(Math.abs(timing.Casual.residual))+' = '+view(b.householdHours)+'</bdi>';
  const sumMessage=t('全场种植面积 '+area+' 公顷。常规和临时用工分别扣除雇工后，家庭净工时合计 '+time+' 小时/年。',
    'Farm crop area: '+area+' ha. After subtracting hired hours, net regular and casual hours total '+time+' h/year.');
  let charge='';
  if(b.casualShortfallCost!==null){
    if(timing.Casual.residual>0){
      const amount='<bdi>'+money(b.casualShortfallCost)+' '+esc(r.currency)+'</bdi>';
      charge=t('临时用工缺口折合每年 '+amount+'，计入含用工的变动成本和全场总成本。',
        'The casual shortfall adds '+amount+' per year to both variable costs with labour and total farm costs.');
    }
    if(timing.Casual.residual<0)charge=t('临时雇工超过需求，超出部分冲减家庭净工时和劳动折价。',
      'Excess casual hiring reduces both net household hours and the value of family labour.');
  }
  const profit='<bdi>'+money(b.operatingProfit)+' '+esc(r.currency)+'</bdi>';
  const hourly=e.ReturnToLabour===null?'':t('每小时回报按全年经营利润 '+profit+' 除以家庭净工时计算。',
    'The hourly return is annual operating profit ('+profit+') divided by net household hours.');
  const message=restriction(r.labourRestriction,t);
  return '<dl class="bd-annual-cost-rates">'+line('ReturnToLabour','hour')+
    line('perHaProfit','ha')+line('AnimalMargins.MarginPerHa','ha')+'</dl>'+
    '<p>'+sumMessage+'</p>'+(hourly?'<p>'+hourly+'</p>':'')+
    '<dl class="bd-annual-cost-lines">'+line('TotalVariableCosts')+line('TotalVariableCostsWithLabor')+
    line('TotalFarmCosts')+line('OwnLabourCosts')+line('homeUseValue')+line('Depreciation')+line('Interest')+'</dl>'+
    (message?'<p data-cost-withheld>'+message+'</p>':'')+(charge?'<p>'+charge+'</p>':'')+
    '<p>'+t('折旧和利息已计入成本，不能再加。单列利息按机械和建筑原值的 50% 计息，另加畜群利息；机械成本内按 60% 计息。',
      'Depreciation and interest are already included in costs. Separate interest uses 50% of machinery and building value plus herd interest. Machinery costs use 60%.')+'</p>';
}
export function attachEnterpriseCosts(parent,doc,run,productClaim,t){
  const panel=parent.ownerDocument.createElement('details');
  panel.dataset.enterpriseCosts='';
  panel.className='bd-study-details bd-cost-memo';
  panel.innerHTML='<summary>'+t('全场成本与家庭劳动回报','Farm costs and return to family labour')+'</summary>'+
    '<label class="bd-annual-check"><input type="checkbox" data-cost-confirm> <span>'+
    t('我已核对：资产按件计价，折旧率、运行费率和利率均为年百分率；工时按小时/年，工价按小时计。',
      'I confirmed unit asset prices, annual depreciation, operating and interest percentages, hours per year and hourly labour rates.')+
    '</span></label><div role="status" data-cost-status></div><div data-cost-view></div>'+
    '<a href="./docs/FARMDESIGN_ENTERPRISE_COSTS.md" target="_blank" rel="noopener noreferrer">'+
    t('成本和家庭净工时的计算方法','Cost and net household hour formulas')+'</a>';
  parent.append(panel);
  const tick=panel.querySelector('[data-cost-confirm]'),status=panel.querySelector('[data-cost-status]'),
    content=panel.querySelector('[data-cost-view]');
  let seq=0;
  tick.addEventListener('change',async()=>{
    const ticket=++seq;
    const current=()=>ticket===seq&&tick.checked&&panel.isConnected&&panel.parentNode===parent;
    content.replaceChildren();status.textContent='';
    if(!tick.checked)return;
    status.textContent=t('正在计算…','Calculating…');
    try{
      const engine=await import('./annual-enterprise-costs.js');
      if(!current())return;
      const claim=await engine.declareEnterpriseCostUnits(run,true);
      if(!current())return;
      const r=await engine.reviewEnterpriseCosts(doc,run,productClaim,claim);
      if(!current())return;
      content.innerHTML=report(r,t);status.textContent='';
    }catch(err){
      if(current())status.textContent=err?.code==='cost-mixed-profile'?
        t('需要实有畜群以及非零的机械、建筑资产。','Requires an active herd and nonzero machinery and building values.'):
        t('未能核对费用，请检查计价单位和本年记录。','Check price units and this year’s records before calculating costs.');
    }
  });
}
