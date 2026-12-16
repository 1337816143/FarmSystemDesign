/** A display-only annual limit and the terms that make up operating profit. */
import {esc} from '../utils.js';
import {attachProductLedgers} from './annual-product-ledgers-panel.js';

const labels={
  below:['低于下限','Below the lower bound'],
  within:['在区间内','Within bounds'],
  above:['高于上限','Above the upper bound']
};
const farm=[
  ['GrossMarginCrops','作物毛利','Crop gross margin'],
  ['GrossMarginAnimals','畜牧毛利','Animal gross margin'],
  ['GeneralCosts','一般费用','General costs'],
  ['LandCosts','土地成本','Land costs'],
  ['EquipmentCosts','机械成本','Equipment costs'],
  ['BuildingCosts','建筑成本','Building costs'],
  ['PesticideCosts','农药费用','Pesticide costs'],
  ['ManureCosts','购入肥料费用','Purchased fertilizer costs'],
  ['GreenManureCosts','绿肥成本','Green manure costs'],
  ['RegularLabourCosts','常规雇工成本','Regular hired labour'],
  ['CasualLabourCosts','临时雇工成本','Casual hired labour'],
  ['OperatingProfit','经营利润','Operating profit']
];
const animal=[
  ['Returns','畜产品产值','Animal product returns'],
  ['FeedCosts','饲料成本','Feed costs'],
  ['BeddingCosts','垫料成本','Bedding costs'],
  ['AnimalCosts','畜群直接成本','Direct animal costs'],
  ['InterestCosts','畜群利息','Animal interest costs'],
  ['OtherCosts','其他畜牧成本','Other livestock costs'],
  ['Margin','畜牧毛利','Animal gross margin']
];
const enabled=d=>Array.isArray(d?.optimization?.indicators)&&d.optimization.indicators.some(row=>
  row?.Constrain===true&&row.EntityType==='EconomicResults'&&row.ObjName==='EconomicResults'&&row.Variable==='OperatingProfit');

function breakdown(r,t){
  function table(rows,prefix,nAdd,caption){
    return '<div class="fd-table-scroll bd-annual-result-table bd-profit-ledger"><table><caption>'+caption+
      '</caption><colgroup><col><col><col></colgroup><thead><tr><th scope="col">'+t('项目','Item')+
      '</th><th scope="col" aria-label="'+t('运算','Sign')+'">±</th><th scope="col"><bdi>'+esc(r.unit)+
      '</bdi></th></tr></thead><tbody>'+rows.map(([k,zh,en],i)=>{
        const key=prefix+k,sign=i===rows.length-1?'=':i<nAdd?'+':'−';
        return '<tr data-profit-term="'+key+'"><th scope="row">'+t(zh,en)+'</th><td>'+sign+'</td><td>'+
          '<data value="'+esc(r.ledger[key])+'" title="'+esc(r.ledger[key])+'">'+
          esc(r.ledger[key].toLocaleString('en-US',{maximumSignificantDigits:12}))+'</data></td></tr>';
      }).join('')+'</tbody></table></div>';
  }
  return '<details class="bd-study-details"><summary>'+t('查看毛利与费用','Review margins and costs')+'</summary>'+
    table(farm,'',2,t('全场经营利润（含家庭劳动回报）','Whole-farm operating profit including return to family labour'))+
    table(animal,'AnimalMargins.',1,t('畜牧毛利明细','Animal gross margin breakdown'))+'</details>';
}

export async function showOperatingProfitLimit(root,doc,run,t){
  const host=root.querySelector('[data-profit-constraint-slot]');
  if(!host||!run)return;
  attachProductLedgers(host,doc,run,t);
  if(!enabled(doc))return;
  const attached=()=>host.isConnected&&root.contains(host);
  host.textContent=t('正在核对经营利润…','Checking the operating profit limit…');
  try{
    const {reviewAnnualOperatingProfit}=await import('./annual-profit-constraint.js');
    if(!attached())return;
    const r=await reviewAnnualOperatingProfit(doc,run);
    if(!attached())return;
    const {minimum,maximum}=r.outputIndicator,unit='<bdi>'+esc(r.unit)+'</bdi>';
    host.innerHTML='<div class="fd-alert'+(r.status==='within'?'':' warning')+
      '" data-operating-profit-status="'+r.status+'"><strong>'+t('全场经营利润','Whole-farm operating profit')+
      ': <span data-profit-value>'+esc(r.value)+'</span> '+unit+' · '+t(...labels[r.status])+'</strong>'+
      '<p>'+t('原设区间','Declared range')+': <span data-profit-lower>'+esc(minimum)+'</span> – '+
      '<span data-profit-upper>'+esc(maximum)+'</span> '+unit+'</p><p>'+
      t('只核对年度经营利润，不判断全场可行性。','Only the annual profit limit is checked here, not whole-farm feasibility.')+
      '</p>'+breakdown(r,t)+'<a href="./docs/FARMDESIGN_OPERATING_PROFIT_LIMIT.md" target="_blank" rel="noopener noreferrer">'+
      t('核算口径','Calculation details')+'</a></div>';
  }catch(error){
    const message=error.code==='different-price-basis'?
      t('本次收支采用了单位换算，未核对原设经营利润区间。','This budget uses a price conversion. The original profit limit was not checked.'):
      t('未核对经营利润区间。请检查原设上下限、计价单位与畜产品、粪肥和自给产品记录。',
        'Profit limit not checked. Review bounds, price units and records for animal products, manure and self-supply.');
    if(attached())host.innerHTML='<p role="alert" class="fd-alert warning" data-operating-profit-error>'+message+'</p>';
  }
}
