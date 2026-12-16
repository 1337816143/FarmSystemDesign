import {SITE_SCHEMA,SITE_UNITS,evaluateAnnualManureSites} from '../src/farmdesign/annual-manure-sites.js';
import {digest} from '../src/farmdesign/document.js';

function exceptional(doc){
 const ids=doc.tables.ANM;
 return {zeroWeightIds:ids.filter(a=>a.Weight===0).map(a=>a.AnmID),
  blankSystemIds:ids.filter(a=>a.FeedEvaluationSystem==='').map(a=>a.AnmID)};
}
export function siteConfirmationKeys(doc){
 const {zeroWeightIds,blankSystemIds}=exceptional(doc);
 return ['site-annual','site-pools',...zeroWeightIds.map(id=>'site-zero-'+id),...blankSystemIds.map(id=>'site-system-'+id)];
}
export function siteReady(doc,checked){
 if(!doc||!doc.tables.MAN.length||!doc.tables.ANM.length)return false;
 const keys=siteConfirmationKeys(doc);
 return keys.length<=252&&keys.every(k=>checked.has(k));
}
export function reviewedSites(doc,checked){
 if(!siteReady(doc,checked))throw Object.assign(new Error('Site review incomplete'),{code:'manure-site-review'});
 return {schema:SITE_SCHEMA,farmId:doc.farmId,units:SITE_UNITS,
  annualHoursReviewed:true,poolSharesReviewed:true,...exceptional(doc)};
}
export async function calculateSites(doc,intake,checked){
 const sites=reviewedSites(doc,checked);
 const result=evaluateAnnualManureSites(doc,intake,sites);
 const inputDigest=await digest({document:doc,intake,sites});
 return {...result,inputDigest};
}
const errors={
 'manure-site-route':['本项仅核对了粪肥全部分给还田用途的项目。','Only all-to-soil allocations are covered.'],
 'manure-site-crop-link':['本项尚未核对指定作物用量的粪肥方案。','Crop-specific manure amounts are outside this scope.'],
 'manure-site-no-weight':['畜群总权重为零，无法计算分配比例。','The total herd weight is zero. Shares are undefined.'],
 'manure-site-fraction':['请核对各场所的粪肥类型分配比例。','Check the manure type fractions at each location.'],
 'manure-site-pool-total':['同一场所各粪肥类型的分配比例之和须为 100%。','Manure fractions must add to 100% at each location.'],
 'manure-site-pool-count':['放牧地和场院各限一种粪肥，圈舍限一至两种。','Use one manure type per pasture or yard and up to two for the stable.'],
 'manure-site-missing-pool':['有畜群分配权重的场所缺少对应的粪肥类型。','A location with a positive share has no manure type.'],
 'manure-site-zero-product':['零活重畜群存在畜产品产出或分配，请核对输入。','Check production or allocations for a zero-weight herd.'],
 'manure-site-factor':['请核对各畜群的活重与采食系数。','Check live weight and intake factors.'],
 'manure-site-pasture':['放牧地时数超出放牧期的总时数。','Pasture hours exceed the grazing period.']
};
const keys=['P','Y','S'];
function siteName(k,t){
 return k==='P'?t('放牧地','Pasture'):k==='Y'?t('场院','Yard'):k==='S'?t('圈舍','Stable'):'—';
}
function table(title,headers,rows){
 return '<div class="feed-scroll" tabindex="0" role="region" aria-label="'+title+'"><table><thead><tr>'+
  headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(([attr,label,...cells])=>'<tr'+attr+'><th scope="row">'+label+'</th>'+
   cells.map((cell,i)=>'<td data-site-label="'+headers[i+1]+'">'+cell+'</td>').join('')+'</tr>').join('')+
  '</tbody></table></div>';
}
function siteResults(result,doc,{t,n,esc}){
 const pct=f=>f>0&&f<.0001?'&lt;0.01%':f<1&&f>.9999?'&gt;99.99%':n(Math.round(f*10000)/100)+'%';
 const format=x=>x>0&&x<.000001?esc(x.toExponential(3)):n(x);
 const sourceName=(kind,id,byId)=>{
  const raw=byId.get(id);
  return (typeof raw==='string'&&raw.length?esc(raw.slice(0,120))+' · ':'')+kind+' '+esc(id);
 };
 const poolNames=new Map(doc.tables.MAN.map(m=>[m.ManID,m.Name]));
 const names=new Map(doc.tables.ANM.map(a=>[a.AnmID,a.Name]));
 const meters=keys.map(k=>'<div><label for="fd-share-'+k+'">'+siteName(k,t)+'</label>'+
  '<meter id="fd-share-'+k+'" min="0" max="1" value="'+result.shares[k]+'"></meter>'+
  '<strong data-site-share="'+k+'">'+pct(result.shares[k])+'</strong></div>').join('');
 const poolLabel=t('各类粪肥的分配比例','Allocation by manure type');
 const poolTable=table(poolLabel,[t('粪肥类型','Manure type'),t('场所','Location'),t('占本场所','Within location'),t('占全场','Farm share')],
  result.pools.map(r=>[' data-site-pool="'+r.manureId+'"',sourceName('MAN',r.manureId,poolNames),
   siteName(r.site,t),pct(r.fraction),pct(r.share)]));
 const herdLabel=t('畜群时数与分配权重','Herd hours and allocation weights');
 const herdTable=table(herdLabel,[t('畜群','Herd'),t('核算头数','Modelled headcount'),
  ...keys.map(k=>siteName(k,t)+' (h)'),t('年权重','Annual weight')],
  result.herds.map(h=>[' data-site-herd="'+h.animalId+'"',sourceName('ANM',h.animalId,names),
   n(h.count),...keys.map(k=>n(h.hours[k])),format(h.weight)]));
 return '<div data-site-results><h3 id="fd-site-results" tabindex="-1">'+t('各场所的粪肥分配比例','Manure share by location')+
  '</h3><div class="fd-site-meters">'+meters+'</div><h4>'+poolLabel+'</h4>'+poolTable+
  '<details><summary>'+herdLabel+'</summary>'+herdTable+
  '<p>'+t('全场年权重','Annual allocation weight')+': <strong data-site-weight>'+format(result.annualWeight)+
  '</strong></p><p class="feed-note">'+t('各畜群按头数、每头活重和采食系数加权，再按全年在各场所的时数分配。权重不代表饲养天数或粪肥重量。',
  'Each herd is weighted by headcount, live weight per head and intake factor, then distributed by annual hours at each location. Weights are neither elapsed days nor manure mass.')+
  '</p></details><p class="feed-digest">'+t('输入内容及饲料、场所确认的 SHA‑256','SHA‑256 of input, intake and location declarations')+
  ': <code>'+esc(result.inputDigest)+'</code></p></div>';
}
export function renderSitesPanel(state,doc,enabled,ui){
 if(!doc||!doc.tables.ANM.length||!doc.tables.MAN.length)return '';
 const {t,n,esc}=ui;
 const intro='<section aria-labelledby="fd-site-heading"><h2 id="fd-site-heading" tabindex="-1">'+t('畜群活动与粪肥分配','Herd locations and manure allocation')+
  '</h2><p>'+t('按畜群在放牧地、场院和圈舍的活动时数计算分配比例。仅限无场外活动、粪肥全部分配给还田用途的项目。',
  'Calculate shares for pasture, yard and stable. This covers on-farm herds and manure allocated entirely to soil.')+
  ' <a href="../docs/FARMDESIGN_ANNUAL_MANURE_SITES.md">'+t('方法与范围','Method and scope')+'</a></p>';
 if(!enabled)return intro+'<p>'+t('请先核对上方的输入单位、资料和放牧期。','First confirm input coverage, units and grazing periods above.')+'</p></section>';
 const {zeroWeightIds,blankSystemIds}=exceptional(doc);
 if(zeroWeightIds.length+blankSystemIds.length>250)return intro+'<p role="alert">'+
  t('需单独确认的条目超过 250 项。','More than 250 individual confirmations would be required.')+'</p></section>';
 const name=r=>typeof r.Name==='string'?esc(r.Name.slice(0,120)):'';
 const source='<details data-site-input><summary>'+t('核对场所时数与分配设置','Review hours and allocations')+'</summary>'+
  table(t('畜群年度输入','Annual herd data'),
   [t('畜群','Herd'),t('每头活重 (kg)','Live kg/head'),t('采食系数 (%)','Intake factor (%)'),t('圈舍 | 放牧地 | 场院 | 场外 (h)','Stable | pasture | yard | off-farm (h)')],
   doc.tables.ANM.map(a=>['','ANM '+n(a.AnmID)+' '+name(a),n(a.Weight),n(a.EDMFactor),esc(String(a.Whereabouts??'').slice(0,60))]))+
  table(t('粪肥类型设置','Manure type inputs'),
   [t('粪肥类型','Manure type'),t('场所','Location'),t('场所内比例 (0–1)','Local fraction (0–1)')],
   doc.tables.MAN.map(r=>['','MAN '+n(r.ManID)+' '+name(r),siteName(r.ProducedAtSite,t),n(r.ProportionAtSite)]))+'</details>';
 const cb=(k,label)=>'<label><input type="checkbox" name="'+esc(k)+'"'+(state.checked.has(k)?' checked':'')+'> '+label+'</label>';
 const lines=[
  cb('site-annual',t('已核对年度场所时数（圈舍、放牧地、场院、场外），每头活重按千克，采食系数按活重百分比。以年度时数为准。',
   'I checked annual hours (stable, pasture, yard, off-farm), kg live weight per head and intake as a percentage of live weight. Annual hours govern.')),
  cb('site-pools',t('已核对各场所的粪肥类型和分配比例（0–1）。','I checked the manure types and their fractions (0–1) at each location.')),
  ...zeroWeightIds.map(id=>cb('site-zero-'+id,'ANM '+n(id)+': '+t('活重为零，本项分配权重为零。','Zero live weight; no share is assigned to this herd.'))),
  ...blankSystemIds.map(id=>cb('site-system-'+id,'ANM '+n(id)+': '+t('饲料体系栏为空，已核对采食系数与农场设置一致。','Feed system is blank. I checked the intake factor against the farm profile.')))
 ];
 const err=state.error?t(...(Object.hasOwn(errors,state.error)?errors[state.error]:
  ['场所时数或粪肥配置超出本项范围，未计算比例。','No shares calculated. Check location hours and manure settings.'])):'';
 return intro+source+'<form id="fd-site-confirm" method="dialog">'+lines.join('')+
  '<button type="submit" id="fd-site-calculate"'+(state.busy||!siteReady(doc,state.checked)?' disabled':'')+'>'+
  t('计算分配比例','Calculate allocation shares')+'</button></form><div id="fd-site-output" aria-live="polite">'+
  (err?'<p role="alert" data-site-error>'+err+'</p>':'')+(state.report?siteResults(state.report,doc,ui):'')+'</div></section>';
}
