import {digest} from '../src/farmdesign/document.js';
import {dryMatterDeclaration} from './manure-dry-matter-panel.js';
import {storageReady} from './manure-storage-panel.js';
import {MANURE_STORAGE_SCHEMA} from '../farmdesign-nutrients/engines/manure-storage.js';
import {DIGESTATE_SCHEMA,describeCropDigestate,evaluateCropDigestate} from '../farmdesign-nutrients/engines/crop-digestate.js';

export function digestateReady(state){
 return ['digestate-products','digestate-soil'].every(k=>state.checked.has(k));
}

export async function calculateDigestate(doc,intake,siteChecked,dm,storage,state){
 if(!storage.report||!storageReady(storage)||!digestateReady(state))
  throw Object.assign(new Error('Digestate review incomplete'),{code:'digestate-review'});
 const before=dryMatterDeclaration(doc,intake,siteChecked,dm);
 const review={schema:MANURE_STORAGE_SCHEMA,farmId:doc.farmId,storageReviewed:true,
  fieldReviewed:storage.checked.has('storage-field'),rateBasis:'fraction-for-whole-storage-period'};
 const {activeProducts,fixedWithoutArea,dormantWeights,noDegradation}=describeCropDigestate(doc);
 const c={schema:DIGESTATE_SCHEMA,farmId:doc.farmId,productsReviewed:true,
  assignment:'all-crop-digestate-to-soil',household:'no-household-return',
  activeProducts,fixedWithoutArea,dormantWeights,noDegradation};
 const result=evaluateCropDigestate(doc,before,review,c);
 const expected=storage.report.inputDigest;
 const [inputDigest,upstream]=await Promise.all([digest({document:doc,before,review,digestate:c}),digest({document:doc,before,review})]);
 if(upstream!==expected)throw Object.assign(new Error('Storage check out of date'),{code:'digestate-upstream'});
 return {...result,inputDigest};
}

function table(head,rows,title){
 return '<div class="feed-scroll" tabindex="0" role="region" aria-label="'+title+'"><table><thead><tr>'+
  head.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(([name,label,...cells])=>'<tr data-digestate-row="'+name+'"><th scope="row">'+label+'</th>'+
   cells.map((v,i)=>'<td data-site-label="'+head[i+1]+'">'+v+'</td>').join('')+'</tr>').join('')+
  '</tbody></table></div>';
}

function results(r,{t,n,esc}){
 const fmt=x=>x>0&&x<.000001?esc(x.toExponential(3)):n(x);
 const head=[t('来源与单位','Source and units'),t('干物质','Dry matter'),t('有机质','Organic matter'),t('碳','Carbon')];
 const title=t('全场自产粪肥流量','Whole-farm manure flow')+' · OwnManure';
 const row=(k,label)=>[k,label,...['DM','OM','C'].map(v=>fmt(r[k][v]))];
 return '<div data-digestate-results><h3 id="fd-digestate-results" tabindex="-1">'+title+'</h3>'+
  table(head,[row('storedPools',t('储后粪肥（千克/年）','Stored manure (kg/year)')),
   row('digestate',t('作物发酵残余（千克/年）','Crop digestate (kg/year)')),
   row('ownManure',t('全场（千克/年）','Whole farm (kg/year)')),
   row('perHa',t('按面积（千克/公顷/年）','Per ha (kg/ha/year)'))],title)+
  '<div class="digestate-net"><p>'+t('全场碳量：储后粪肥碳 + 发酵残余碳 − 发酵残余的田间碳损失',
   'Farm C: stored manure C + digestate C − field C loss from digestate')+'</p>'+
  '<p>'+fmt(r.storedPools.C)+' + '+fmt(r.digestate.C)+' − <span data-digestate-field>'+fmt(r.digestate.CarbonLossField)+
  '</span> ≈ <strong>'+fmt(r.ownManure.C)+' '+t('千克碳/年','kg C/year')+'</strong></p></div><p class="feed-note">'+
  t('按面积折算采用的轮作面积','Rotation area')+': '+fmt(r.areaHa)+' '+t('公顷。','ha. ')+
  t('这是模型年度流量，不代表某一地块实际施用了多少粪肥。','These annual model flows do not measure the amount applied to any one field.')+
  '</p><p class="feed-digest">'+t('输入内容与核算确认的 SHA‑256','SHA‑256 of input and declarations')+
  ': <code>'+esc(r.inputDigest)+'</code></p></div>';
}

function guidance(code,t){
 if(code==='digestate-household')return t('仅支持单户、单行且人数系数为 1 的家庭输入。','One household with one member row and multiplier 1 is required.');
 if(code==='digestate-humification')return t('仅支持发酵残余腐殖化系数 0.30。','Only a crop digestate humification coefficient of 0.30 is supported.');
 if(code==='digestate-upstream')return t('储存核算后输入有变，请先重新核算储后各项。','The inputs changed. Recalculate the stored amounts first.');
 if(code==='digestate-route'||code==='digestate-boundary')return t('仅支持作物发酵、粪肥全部还田且不另列地块施用量。','Only crop feedstocks, all manure assigned to soil and no field-specific applications are supported.');
 return t('请核对作物用途、面积、灰分和发酵降解率。分配未确定的产品不能纳入计算。','Check product allocations, areas, ash and degradation fractions. Unresolved allocations cannot enter the calculation.');
}

export function renderDigestatePanel(state,doc,ui){
 const {t,esc}=ui;
 if(doc.tables.HHD?.length===0&&doc.tables.HMR?.length===0)return '';
 const title=t('作物发酵残余与自产粪肥（可选）','Crop digestate and farm manure (optional)');
 const start='<section id="fd-digestate-section" aria-labelledby="fd-digestate-heading"><h2 id="fd-digestate-heading" tabindex="-1">'+title+
  '</h2><a href="../docs/FARMDESIGN_CROP_DIGESTATE.md">'+t('公式与案例对照','Equations and case checks')+'</a>';
 let cover;
 try{cover=describeCropDigestate(doc);}
 catch(e){return start+'<p>'+guidance(e.code,t)+'</p></section>';}
 if(doc.tables.FRM[0].DigestateHumifCoeff!==.3)return start+'<p>'+guidance('digestate-humification',t)+'</p></section>';
 const keys=cover.activeProducts.concat(cover.dormantWeights);
 const rows=doc.tables.PRD.filter(p=>keys.includes(p.PrdID)).map(p=>{
  const external=cover.fixedWithoutArea.includes(p.PrdID),inactive=cover.dormantWeights.includes(p.PrdID);
  const amount=p.FullSelfSupply?t('用途权重','Destination weight'):t('千克干物质/年','kg DM/year');
  return [esc(p.PrdID),'#'+esc(p.PrdID)+' '+esc(p.Name),esc(p.ToEnergyProduction)+' '+amount+
   (external?t('（无种植面积）',' (no crop area)'):inactive?t('（面积为零，分配量为零）',' (zero area, zero allocation)'):''),
   esc(p.AshContent)+'%',esc(p.DegradationRateEP)];
 });
 const tableTitle=t('进入发酵的作物产品','Crop products assigned to digestion');
 const box=(name,label)=>'<label><input type="checkbox" name="'+name+'"'+(state.checked.has(name)?' checked':'')+'> '+label+'</label>';
 const info=rows.length?table([t('产品','Product'),t('发酵用途','Digester allocation'),t('灰分','Ash'),t('降解率（比例）','Degraded fraction')],rows,tableTitle):
  '<p>'+t('所有作物产品的发酵分配量为零。','All crop products have an explicit zero allocation to digestion.')+'</p>';
 const out=state.report?results(state.report,ui):state.error?'<p data-digestate-error role="alert">'+guidance(state.error,t)+'</p>':'';
 return start+info+'<form id="fd-digestate-confirm"><fieldset><legend>'+tableTitle+'</legend>'+
  box('digestate-products',t('已核对发酵用途、灰分、降解率及发酵残余腐殖化系数 0.30。','I checked the allocations, ash, degradation and digestate humification coefficient (0.30).'))+
  box('digestate-soil',t('仅作物产品进入发酵，残余全部还田，无家庭排泄物回收。','Only crops enter the digester. All digestate returns to soil, with no household excreta recovered.'))+
  '</fieldset><button type="submit" id="fd-digestate-calculate"'+(state.busy||!digestateReady(state)?' disabled':'')+'>'+
  t('计算全场流量','Calculate farm flows')+'</button></form><div id="fd-digestate-output" aria-live="polite">'+out+'</div></section>';
}
