import {digest} from '../src/farmdesign/document.js';
import {dryMatterDeclaration,typeLabel} from './manure-dry-matter-panel.js';
import {evaluateManureStorage,MANURE_STORAGE_SCHEMA} from '../farmdesign-nutrients/engines/manure-storage.js';

export function storageReady(state){
 return state.checked.has('storage-rates')&&state.checked.has('storage-coverage');
}

export async function calculateStorage(doc,intake,siteChecked,dm,state){
 if(!storageReady(state))throw Object.assign(new Error('Storage review incomplete'),{code:'storage-review'});
 const before=dryMatterDeclaration(doc,intake,siteChecked,dm);
 const review={schema:MANURE_STORAGE_SCHEMA,farmId:doc.farmId,
  storageReviewed:true,fieldReviewed:state.checked.has('storage-field'),rateBasis:'fraction-for-whole-storage-period'};
 const result=evaluateManureStorage(doc,before,review);
 const inputDigest=await digest({document:doc,before,review});
 return {...result,inputDigest};
}

function table(head,rows,title){
 return '<div class="feed-scroll" tabindex="0" role="region" aria-label="'+title+
  '"><table><thead><tr>'+head.map(v=>'<th scope="col">'+v+'</th>').join('')+
  '</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
}
function line(id,label,values,head,attr){
 return '<tr '+attr+'="'+id+'"><th scope="row">'+label+'</th>'+
  values.map((v,i)=>'<td data-site-label="'+head[i+1]+'">'+v+'</td>').join('')+'</tr>';
}

function reviewTable(doc,ui){
 const {t,esc}=ui;
 const raw=x=>Number.isFinite(x)?esc(x):'—';
 const env=doc.tables.ENV?.length===1?doc.tables.ENV[0]:null;
 const heading=t('储存与田间参数','Storage and field parameters');
 const header=[t('粪肥类型','Manure type'),t('有氧占比','Oxic fraction'),t('有氧降解率','Oxic loss fraction'),
  t('厌氧降解率','Anoxic loss fraction'),t('腐殖化系数','Humification coefficient')];
 const rows=doc.tables.MAN.map(row=>line(row.ManID,typeLabel(row,ui),
  [row.FractionOxic,row.DegradationRateOxic,row.DegradationRateAnoxic,row.HumificationCoeff].map(raw),
  header,'data-storage-input'));
 return '<details data-storage-settings><summary>'+heading+'</summary>'+
  table(header,rows,heading)+'<p>'+t('土壤质地因子','Soil texture factor')+': '+raw(env?.TextureFactor)+
  ' · '+t('湿润期（天/年）','Moist period (days/year)')+': '+raw(env?.MoistPeriodPf35)+
  ' · '+t('年均温（°C）','Mean annual temperature (°C)')+': '+raw(env?.MeanTemperature)+'</p></details>';
}

function resultTable(report,doc,ui){
 const {t,esc,n}=ui;
 const fmt=x=>x>0&&x<.000001?esc(x.toExponential(3)):n(x);
 const heading=t('储后物质与碳损失（千克/年）','Mass after storage and carbon losses (kg/year)');
 const head=[t('粪肥类型','Manure type'),t('储后干物质','Dry matter'),t('储后有机质','Organic matter'),
  t('储后碳','Carbon after storage'),t('储存碳损失','C lost in storage'),t('田间碳损失','C lost in the field')];
 const source=new Map(doc.tables.MAN.map(p=>[p.ManID,p]));
 const rows=report.pools.map(p=>line(p.manureId,typeLabel(source.get(p.manureId),ui),
  [p.DM,p.OM,p.C,p.CLossStorage,p.CLossField].map(fmt),head,'data-storage-row'));
 const notes=[];
 for(const reason of new Set(report.pools.map(row=>row.fieldReason))){
  if(reason==='storage-field-unconfirmed')notes.push(t('未确认田间参数，未计算田间碳损失。','Field parameters were not confirmed. Field C loss was not calculated.'));
  if(reason==='storage-environment')notes.push(t('请检查质地因子、湿润期和年均温。','Check the soil texture factor, moist period and annual temperature.'));
  if(reason==='storage-humification')notes.push(t('田间栏的空项：腐殖化系数或校正后的比例超出核算范围。','A blank field-loss value indicates an unsupported humification coefficient or corrected fraction.'));
 }
 return '<div data-storage-results><h3 id="fd-storage-results" tabindex="-1">'+heading+'</h3>'+
  table(head,rows,heading)+'<p class="feed-note">'+
  t('储后干物质是可还田量，不是地块实际施用量。各类合计不能代替全场自产粪肥流量（OwnManure）。碳损失按元素碳计，不是二氧化碳排放量。','Dry matter is available for return to soil, not a field dose. The rows do not give a whole-farm OwnManure total. Losses are expressed as elemental carbon, not carbon dioxide emissions.')+
  '</p>'+notes.map(s=>'<p data-storage-note>'+s+'</p>').join('')+
  '<p class="feed-digest">'+t('输入内容与核算确认的 SHA‑256','SHA‑256 of input and declarations')+
  ': <code>'+esc(report.inputDigest)+'</code></p></div>';
}

export function renderStoragePanel(state,doc,ui){
 const {t}=ui;
 const box=(name,label)=>'<label><input type="checkbox" name="'+name+'"'+(state.checked.has(name)?' checked':'')+'> '+label+'</label>';
 const title=t('粪肥储存与还田（可选）','Manure storage and return to soil (optional)');
 let out='';
 if(state.report)out=resultTable(state.report,doc,ui);
 else if(state.error){
  const rate=['storage-rates','storage-active-rate'].includes(state.error);
  out='<p data-storage-error role="alert">'+(rate?
   t('请核对各类粪肥的有氧占比和降解率。参与计算的降解率须大于 0、小于 1。','Check every oxic fraction and loss rate. Active rates must be greater than 0 and less than 1.'):
   t('请核对各类粪肥的干物质与有机质。只核算各类均有干物质，且有机质大于零、少于干物质的情形。','Check the dry and organic matter in each type. Each must have positive dry matter and a smaller, positive amount of organic matter.'))+'</p>';
 }
 return '<section aria-labelledby="fd-storage-heading"><h2 id="fd-storage-heading" tabindex="-1">'+title+
  '</h2><a href="../docs/FARMDESIGN_MANURE_STORAGE.md">'+t('方法与原版对照','Method and version check')+'</a>'+
  reviewTable(doc,ui)+'<form id="fd-storage-confirm"><fieldset><legend>'+t('核对储存条件','Review storage conditions')+'</legend>'+
  box('storage-coverage',t('以上类型涵盖同年全部待还田粪肥。','These types cover all manure assigned to soil for the same year.'))+
  box('storage-rates',t('已核对有氧占比及覆盖整个储存期的降解率，按 0 至 1 的比例填写。','I checked the oxic fraction and loss rates for the full storage period, expressed as fractions from 0 to 1.'))+
  box('storage-field',t('另算田间碳损失：已核对腐殖化系数、质地因子、湿润期和年均温。','Also calculate field carbon loss: I checked the humification coefficient, texture factor, moist period and temperature.'))+
  '</fieldset><button id="fd-storage-calculate" type="submit"'+(state.busy||!storageReady(state)?' disabled':'')+'>'+
  t('计算储后各项','Calculate amounts after storage')+'</button></form><div id="fd-storage-output" aria-live="polite">'+out+'</div></section>';
}
