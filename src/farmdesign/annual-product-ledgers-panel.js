/** Optional detail under one confirmed annual run. No background calculation,
 * saved answers, exports, or persistent unit confirmations. */
import {esc} from '../utils.js';
import {attachEnterpriseCosts} from './annual-enterprise-costs-panel.js';

const sections=['cropMargins','cropProducts','animalProducts'];
const text={
  cropMargins:['作物毛利','Crop margins'],cropProducts:['作物产品','Crop products'],
  animalProducts:['畜产品','Animal products'],area:['作物面积','Crop area'],
  Margin:['毛利','Gross margin'],MarginPerHa:['每公顷毛利','Margin per ha'],
  CultivationCosts:['种植成本','Cultivation'],ContractWorkCosts:['外包费用','Contract work'],
  Subsidies:['补贴','Subsidies'],Returns:['产值','Production value'],
  ReturnsPerHa:['每公顷产值','Value per ha'],AmountProduced:['产量','Production'],
  AmountUsed:['场内用量','Farm use'],energy:['发酵投料','Digester input'],
  PurchaseSaleBalance:['用量减产量','Use less production'],SelfSupply:['自给比','Self-supply ratio'],
  FreshPrice:['鲜品单价','Price per fresh kg'],headCount:['畜群头数','Head count']
};
function formatCell(value,t){
  if(value===null)return '<span class="bd-ledger-empty">'+t('不适用','N/A')+'</span>';
  return '<data value="'+esc(value)+'" title="'+esc(value)+'">'+
    esc(value.toLocaleString('en-US',{maximumSignificantDigits:10}))+'</data>';
}
function renderBook(r,key,t){
  const cash=t(r.currency+'/年',r.currency+'/yr'),land=t(r.currency+'/公顷/年',r.currency+'/ha/yr');
  const crop=t('千克干物质/年','kg DM/yr'),animal=t('千克鲜重/年','kg fresh/yr');
  const first=key==='cropMargins',last=key==='animalProducts';
  const cols=first?
    [['area',t('公顷','ha')],['Returns',cash],['Subsidies',cash],['CultivationCosts',cash],
     ['ContractWorkCosts',cash],['Margin',cash],['MarginPerHa',land]]:
    last?[['headCount',t('头','head')],['AmountProduced',animal],['AmountUsed',animal],
      ['PurchaseSaleBalance',animal],['FreshPrice',t(r.currency+'/千克',r.currency+'/kg')],['Returns',cash]]:
    [['AmountProduced',crop],['AmountUsed',crop],['energy',crop],['PurchaseSaleBalance',crop],
     ['SelfSupply',t('比值','ratio')],['Returns',cash],['ReturnsPerHa',land]];
  const note=first?
    t('毛利＝产值＋补贴－种植成本－外包费用。每公顷按该作物面积折算。',
      'Gross margin = value + subsidies − cultivation − contract costs. Per ha uses that crop’s area.'):
    last?t('产量按可利用鲜重计，场内用量为返饲和家庭自用之和。同一畜群的头数不累加。',
      'Output is marketable fresh mass. Farm use = feed + home use. Do not add head counts across products.'):
    t('发酵投料单列。自给比＝产量÷（场内用量＋发酵投料）。',
      'Digester input is separate. Self-supply ratio = production ÷ (farm use + digester input).');
  const balance=first?'':t('差额为正表示场内用量超过产量，负值未必售出。',
    'A positive balance means farm use exceeds output. A surplus need not be sold.');
  const missing=[];
  if(!last&&r[key].some(a=>a.area===0))missing.push(t('未种植的作物不计算每公顷金额。','No per-hectare amount for an unplanted crop.'));
  if(!first&&!last&&r[key].some(a=>a.demand===0))missing.push(t('总用量为零时不计算自给比。','No self-supply ratio when both uses are zero.'));
  const title=t(...text[key]);
  return '<p class="bd-ledger-note">'+[note,balance,...missing].filter(Boolean).join(' ')+'</p>'+
    '<div class="bd-ledger-scroll" tabindex="0" role="region" aria-label="'+title+'">'+
    '<table data-ledger-table="'+key+'"><caption>'+title+'</caption><thead><tr><th scope="col">'+
    (first?t('作物','Crop'):last?t('畜群与产品','Herd and product'):t('作物与产品','Crop and product'))+
    '</th>'+cols.map(([code,unit])=>'<th scope="col">'+t(...text[code])+'<small><bdi>'+esc(unit)+
      '</bdi></small></th>').join('')+'</tr></thead><tbody>'+
    r[key].map(a=>'<tr data-ledger-id="'+a.id+'"><th scope="row"><bdi>'+esc(first?a.CropName:a.Name)+
      '</bdi><small>'+(first?'CRP':last?'APR':'PRD')+' '+a.id+'</small></th>'+
      cols.map(([code,unit])=>'<td data-ledger-field="'+code+'"><span aria-hidden="true">'+t(...text[code])+
        '<small><bdi>'+esc(unit)+'</bdi></small></span>'+formatCell(a[code],t)+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div>';
}
function renderAccounts(parent,report,t){
  const keys=sections.filter(k=>report[k].length>0);
  const title=t('选择明细表','Choose a ledger');
  parent.innerHTML='<p>'+t('产值按鲜品单价计算，含自用部分。销售收入以实际成交为准。',
    'Value includes farm use at the fresh price. Sales revenue requires transaction records.')+
    '</p><div role="group" class="bd-ledger-buttons" aria-label="'+title+'">'+
    keys.map(k=>'<button type="button" data-ledger-book="'+k+'" aria-pressed="false">'+t(...text[k])+
      ' <span>'+report[k].length+'</span></button>').join('')+'</div><div data-ledger-table-slot></div>';
  const slot=parent.querySelector('[data-ledger-table-slot]');
  const buttons=[...parent.querySelectorAll('[data-ledger-book]')];
  function select(key){
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.ledgerBook===key));
    slot.innerHTML=renderBook(report,key,t);
  }
  for(const btn of buttons)btn.addEventListener('click',()=>select(btn.dataset.ledgerBook));
  select(keys[0]);
}
function message(code,t){
  switch(code){
    case 'different-price-basis':return t('购入量与单价需要换算单位，无法核对明细。','The purchase and price units differ; no breakdown is available.');
    case 'ledger-name':return t('请检查作物、畜群和产品的名称。','Check crop, herd and product names.');
    case 'ledger-row-count':return t('作物、作物产品和畜产品合计超过 250 行。','Crop, crop-product and animal-product records exceed 250 rows.');
    case 'ledger-animal':return t('畜产品的类型、可利用比例或用途超出核算范围。','The animal product, marketable share or use is outside the supported scope.');
    default:return t('未能核对产品明细。请核实本次年度收支、分配用途及计量单位。',
      'Product records could not be reconciled. Check this year’s accounts, product uses and units.');
  }
}
export function attachProductLedgers(host,doc,run,t){
  if(!host?.parentNode||run?.result?.supported!=='annual-labour-and-budget'||
     !Array.isArray(doc?.optimization?.indicators)||!doc.optimization.indicators.some(x=>x?.EntityType==='EconomicResults'&&
       x.ObjName==='EconomicResults'&&x.Variable==='OperatingProfit'&&(x.Constrain===true||x.Objective===true)))return;
  const panel=host.ownerDocument.createElement('details');
  panel.className='bd-study-details bd-ledger';panel.setAttribute('data-product-ledgers','');
  panel.innerHTML='<summary>'+t('作物毛利、作物产品与畜产品产值','Crop margins and product values')+'</summary>'+
    '<label class="bd-annual-check"><input type="checkbox" data-ledger-confirm> <span>'+
    t('我已核实：作物成本和补贴按公顷计，单价按千克鲜重计；作物用途按千克干重或分配权重、畜产品按千克鲜重填报。',
      'I confirm costs and subsidies per crop hectare, prices per fresh kg, crop uses in dry kg or weights, and animal products in fresh kg.')+
    '</span></label><div role="status" data-ledger-status></div><div data-ledger-details></div>'+
    '<a href="./docs/FARMDESIGN_PRODUCT_LEDGERS.md" target="_blank" rel="noopener noreferrer">'+
    t('产值、用量和自给比的计算方法','Production value, use and self-supply formulas')+'</a>';
  host.after(panel);
  const accept=panel.querySelector('[data-ledger-confirm]'),status=panel.querySelector('[data-ledger-status]');
  const content=panel.querySelector('[data-ledger-details]');
  let generation=0;
  accept.addEventListener('change',async()=>{
    const version=++generation;
    const current=()=>version===generation&&accept.checked&&panel.isConnected&&host.parentNode===panel.parentNode;
    status.textContent='';content.replaceChildren();
    if(!accept.checked)return;
    status.textContent=t('正在核对分项…','Reconciling records…');
    try{
      const engine=await import('./annual-product-ledgers.js');
      if(!current())return;
      const claim=await engine.declareAnnualProductUnits(run,true);
      if(!current())return;
      const r=await engine.reviewAnnualProductLedgers(doc,run,claim);
      if(!current())return;
      renderAccounts(content,r,t);
      attachEnterpriseCosts(content,doc,run,claim,t);
      status.textContent='';
    }catch(error){
      if(current()){content.replaceChildren();status.textContent=message(error?.code,t);}
    }
  });
}
