import {digest} from '../src/farmdesign/document.js';
import {reviewedSites} from './manure-sites-panel.js';
import {ANIMAL_FLOW_SCHEMA,ANIMAL_FLOW_UNITS,digestionProfile} from '../farmdesign-nutrients/engines/animal-product-flows.js';
import {evaluateManureDryMatter,MANURE_DM_SCHEMA,MANURE_DM_UNIT} from '../farmdesign-nutrients/engines/manure-dry-matter.js';

const uses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const areaValue=x=>typeof x==='string'&&/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(x)&&x.length<=20?Number(x):0;
const messages={
 'manure-dm-bedding-share':['垫料必须全部指定给一种粪肥。','Assign the full bedding stream to one manure type.'],
 'manure-dm-bedding-site':['仅支持指定给圈舍或场院的垫料。','Only stable or yard bedding destinations are covered.'],
 'manure-dm-recipient':['该场所的垫料与排泄物组合尚未核对。','This combination of bedding and excreta at the selected location is not covered.'],
 'manure-dm-direct-only':['仅有直接垫料而无饲喂前损耗的情形尚未核对。','Direct bedding without any pre-intake losses has not been checked.'],
 'manure-dm-mixed-mode':['同一农场的粪肥类型须采用同一自给设置。','All manure types must use the same self-supply setting.'],
 'manure-dm-excretion':['无法核实排泄物干物质。请检查消化率、作物饲料及返饲奶量。','Check digestibility, crop feed and milk fed back to the herd.'],
 'transfer-area':['核对的面积与轮作台账不一致。','The confirmed area does not match the rotation ledger.'],
 profile:['请检查畜产品、饲料能量单位和自动消化率设置。','Check animal products, feed energy units and automatic digestibility settings.'],
 limit:['需逐项确认的记录超过 250 条。','More than 250 records need individual confirmation.'],
 invalid:['当前资料未通过核对，未计算干物质量。','The input checks failed. No dry matter result was calculated.']
};
function review(doc){
 const {MAN,PRD,APR}=doc.tables;
 const chosen=MAN.filter(r=>r.FractionBeddingMaterial===1);
 if(chosen.length!==1||!MAN.every(r=>[0,1].includes(r.FractionBeddingMaterial)))return {error:'manure-dm-bedding-share'};
 if(!['Y','S'].includes(chosen[0].ProducedAtSite))return {error:'manure-dm-bedding-site'};
 if(!MAN.every(r=>r.FullSelfSupply===MAN[0].FullSelfSupply))return {error:'manure-dm-mixed-mode'};
 const profile=digestionProfile(doc.tables);
 if(!APR.length||!profile)return {error:'profile'};
 const unused=PRD.filter(r=>r.FullSelfSupply===true&&uses.every(k=>r[k]===0)).map(r=>r.PrdID);
 if(unused.length+profile.blanks.length+profile.zeros.length>250)return {error:'limit'};
 const target=chosen[0];
 const keys=['dm-units','dm-composition','dm-soil','dm-digest','dm-to-'+target.ManID,...unused.map(id=>'dm-unused-'+id),
  ...profile.blanks.map(id=>'dm-blank-'+id),...profile.zeros.map(id=>'dm-zero-'+id)];
 return {profile,target,unused,keys};
}
export function dryMatterReady(doc,state){
 const {keys}=review(doc);
 return !!keys&&areaValue(state.area)>0&&keys.every(k=>state.checked.has(k));
}
export function dryMatterDeclaration(doc,intake,siteChecked,state){
 if(!dryMatterReady(doc,state))throw Object.assign(new Error('Dry matter review incomplete'),{code:'manure-dm-review'});
 const {profile,target,unused}=review(doc);
 const site=reviewedSites(doc,siteChecked);
 const animal={schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',units:ANIMAL_FLOW_UNITS,
  areaHa:areaValue(state.area),tableCounts:intake.tableCounts,nonProductActivityIds:intake.certifiedNoProductCropIds,
  unallocatedFullSelfSupplyProductIds:unused,digestion:{confirmed:true,basis:profile.basis,blankIds:profile.blanks,zeroIds:profile.zeros}};
 const approval={schema:MANURE_DM_SCHEMA,units:MANURE_DM_UNIT,farmId:doc.farmId,
  allToSoilReviewed:true,beddingAndFeedLossReviewed:true,beddingManureId:target.ManID,intake,site,animal};
 return approval;
}
export async function calculateDryMatter(doc,intake,siteChecked,state){
 const approval=dryMatterDeclaration(doc,intake,siteChecked,state);
 const result=evaluateManureDryMatter(doc,approval);
 const inputDigest=await digest({document:doc,approval});
 return {...result,inputDigest};
}
export function typeLabel(row,{esc,t}){
 const name=typeof row.Name==='string'?row.Name.slice(0,100):'';
 const site=row.ProducedAtSite==='P'?t('放牧地','Pasture'):row.ProducedAtSite==='Y'?t('场院','Yard'):t('圈舍','Stable');
 return site+' · MAN '+esc(row.ManID)+(name?' · '+esc(name):'');
}
function dryMatterResults(r,doc,ui){
 const {esc,n,t}=ui;
 const formatted=x=>x>0&&x<.000001?esc(x.toExponential(3)):n(x);
 const head=[t('粪肥类型','Manure type'),t('排泄物','Excreta'),t('垫料及损耗','Bedding and losses'),t('还田分配量','Allocated to soil')];
 function line(id,label,row){
  const cells=['AmountProduced','AmountBedding','ToSoil'].map((k,i)=>'<td data-site-label="'+head[i+1]+
   '" data-dm-value="'+id+'-'+k+'">'+formatted(row[k])+'</td>');
  return '<tr data-dm-row="'+id+'"><th scope="row">'+label+'</th>'+cells.join('')+'</tr>';
 }
 const rows=r.pools.map(p=>line(p.manureId,typeLabel(doc.tables.MAN.find(r=>r.ManID===p.manureId),ui),p));
 return '<div data-dm-results><h3 id="fd-dm-results" tabindex="-1">'+t('年度干物质量（千克/年）','Annual dry matter (kg DM/year)')+
  '</h3><div class="feed-scroll" tabindex="0" role="region" aria-label="'+t('按粪肥类型汇总','By manure type')+
  '"><table><thead><tr>'+head.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+
  line('farm',t('全场','Whole farm'),r.total)+rows.join('')+'</tbody></table></div>'+
  '<p>'+t('直接垫料','Direct bedding')+': <strong data-dm-direct>'+formatted(r.trace.cropBeddingDM)+
  '</strong> kg DM/'+t('年','year')+' · '+t('饲喂前损耗','Pre-intake feed loss')+': <strong data-dm-loss>'+formatted(r.trace.cropFeedLossDM)+
  '</strong> kg DM/'+t('年','year')+'</p><p class="feed-note">'+
  t('还田分配量包括排泄物、直接垫料和饲喂前损耗，尚未扣除储存和处理损失。','The soil allocation combines excreta and bedding before storage and treatment losses.')+
  '</p><p class="feed-digest">'+t('输入内容与核算确认的 SHA‑256','SHA‑256 of input and declarations')+': <code>'+esc(r.inputDigest)+'</code></p></div>';
}
export function renderDryMatterPanel(state,doc,ui){
 const {esc,t}=ui;
 const {profile,target,unused,error}=review(doc);
 const intro='<section aria-labelledby="fd-dm-heading"><h2 id="fd-dm-heading" tabindex="-1">'+
  t('粪肥还田：处理前的干物质量','Manure dry matter allocated to soil before treatment')+
  '</h2><p>'+t('排泄物按上方各类粪肥占比分配。直接垫料和饲喂前损耗按单独指定的粪肥类型归集。',
   'Excreta follow the shares above. Direct bedding and feed lost before intake go to a separately designated manure type.')+
  ' <a href="../docs/FARMDESIGN_MANURE_DRY_MATTER.md">'+t('方法与范围','Method and scope')+'</a></p>';
 if(error)return intro+'<p class="feed-note" data-dm-unavailable>'+t(...messages[error])+'</p></section>';
 const box=(key,text)=>'<label><input type="checkbox" name="'+esc(key)+'"'+(state.checked.has(key)?' checked':'')+'> '+text+'</label>';
 const fields=[
  box('dm-units',t('已核对畜产品日量（千克鲜重/头/天，全年 365 天）和用途（千克鲜重/年）。可用及非放牧期比例用 0–1，屠宰率用百分数。',
   'I checked animal output (kg fresh/head/day, 365 days) and uses (kg fresh/year). Marketable and non-grazing shares use 0–1, carcass yield uses percent.')),
  box('dm-composition',t('已核对干物率按鲜重百分数，灰分和氮磷钾按干重百分数，碳按有机质的一半折算。',
   'Dry matter uses percent fresh mass; ash and N, P and K use percent dry mass. Carbon is half of organic matter.')),
  box('dm-soil',t('粪肥全部用于还田，未指定各作物用量，未分配作燃料或生产沼气。','All manure goes to soil, with no crop-specific allocation, fuel use or biogas.')),
  box('dm-digest',t('已核对饲料能量和自动消化率设置；返饲自产奶按原模型计入全部奶干物质。','I checked feed energy and automatic digestibility. The calculation includes the full dry matter of milk fed back to the herd.')+' '+esc(profile.basis)),
  box('dm-to-'+target.ManID,t('作物垫料和饲喂前损耗全部归入','Direct crop bedding and pre-intake feed losses all go to')+': '+typeLabel(target,ui)),
  ...unused.map(id=>box('dm-unused-'+id,'PRD '+esc(id)+': '+t('完全自给，未指定用途。','Full self-supply, no assigned uses.'))),
  ...profile.blanks.map(id=>box('dm-blank-'+id,'PRD '+esc(id)+': '+t('饲料标识为空，已核对能量单位与农场一致。','Blank feed label; energy units match the farm profile.'))),
  ...profile.zeros.map(id=>box('dm-zero-'+id,'PRD '+esc(id)+': '+t('已核对能量输入确为零。','The energy entry is confirmed as zero.')))
 ];
 const alert=state.error?'<p data-dm-error role="alert">'+t(...(Object.hasOwn(messages,state.error)?messages[state.error]:messages.invalid))+'</p>':'';
 return intro+'<form id="fd-dm-confirm" method="dialog"><fieldset><legend>'+t('核对干物质分配','Check dry matter allocations')+
  '</legend>'+fields.join('')+'<label>'+t('独立核对的全场面积（公顷）','Independently confirmed farm area (ha)')+
  ' <input id="fd-dm-area" type="text" inputmode="decimal" maxlength="20" autocomplete="off" value="'+esc(state.area)+'"></label></fieldset>'+
  '<button id="fd-dm-calculate" type="submit"'+(state.busy||!dryMatterReady(doc,state)?' disabled':'')+'>'+
  t('计算粪肥干物质量','Calculate manure dry matter')+'</button></form><div id="fd-dm-output" aria-live="polite">'+
  alert+(state.report?dryMatterResults(state.report,doc,ui):'')+'</div></section>';
}
