import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DISPLAY_LANGUAGE_KEY,displayText,preferredLanguage,selectLanguage} from '../src/display-language.js';
import {atlasMarkup,HainanAtlas} from '../src/hainan-atlas.js';
import {coverageMarkup,CoveragePanel} from '../src/coverage-panel.js';
import {readable,searchIssue,issueMarkup,progressMessage} from '../src/farmdesign/browser-panels.js';
import {pair,unitLabel} from '../src/farmdesign/i18n.js';
import {publishedCases} from '../src/farmdesign/case-catalog.js';
import {recalculate} from '../src/farmdesign/browser-state.js';

const t=(zh,en)=>pair(zh,en,'both');
test('language choice: explicit link wins; fallback is shared; updates retain other query parameters and hash',()=>{
 const keys=['localStorage','location','history'];
 const old=Object.fromEntries(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 let href='https://example.test/FarmSystemDesign/?fd=browser&lang=zh#farmdesign';
 const data=new Map([[DISPLAY_LANGUAGE_KEY,'en']]);
 const fake={localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},
  location:{get href(){return href},get search(){return new URL(href).search}},
  history:{state:{route:1},replaceState(state,_,url){assert.equal(state.route,1);href=url.href;}}};
 for(const k of keys)Object.defineProperty(globalThis,k,{configurable:true,value:fake[k]});
 try{
  assert.equal(preferredLanguage(),'zh');
  assert.equal(preferredLanguage('?lang=unknown'),'en');
  assert.equal(selectLanguage('invalid'),false);
  assert.equal(selectLanguage('both'),true);
  assert.equal(href,'https://example.test/FarmSystemDesign/?fd=browser&lang=both#farmdesign');
  assert.equal(preferredLanguage(),'both');
  assert.equal(preferredLanguage(''),'both');
  href='https://example.test/FarmSystemDesign/farmdesign-feed/?source=local#study';
  selectLanguage('en',{link:true});
  assert.equal(href,'https://example.test/FarmSystemDesign/farmdesign-feed/?source=local&lang=en#study');
  assert.equal(displayText('both','ha','ha'),'ha');
  assert.equal(displayText('both','粒度','Resolution'),'粒度 / Resolution');
  assert.equal(displayText('zh','粒度','Resolution'),'粒度');
  assert.equal(displayText('en','粒度','Resolution'),'Resolution');
 }finally{
  for(const k of keys)if(old[k])Object.defineProperty(globalThis,k,old[k]);else delete globalThis[k];
 }
});
test('four dashboard numbers, precision and source units do not change',()=>{
 const c=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8'));
 const out=recalculate(publishedCases(c).find(x=>x.farmId===79));
 const fields=[
  ['Areas.FarmSize.Area','1.165','ha'],
  ['EconResults.CropProductionValue','52,582,855.99','VND/year'],
  ['Labour.TotalRequired','5,377.18','h/year'],
  ['Labour.HouseholdLeisureTime','76.41691','h/year']
 ];
 for(const [key,shown,unit] of fields){
  const m=out.metrics.find(x=>x.key===key);
  assert.equal(readable(m.value),shown);
  assert.equal(m.unit,unit);
  assert.equal(unitLabel(unit,'en'),unit);
 }
 for(const [val,out] of [[-5377.18,'-5,377.18'],[0,'0'],[null,'—']])assert.equal(readable(val),out);
 const css=readFileSync(new URL('../farmdesign.css',import.meta.url),'utf8');
 const rule=css.match(/\.bd-workbench \.bd-metrics>div strong \{([^}]+)\}/)?.[1];
 assert.match(rule,/system-ui/);
 assert.match(rule,/lining-nums tabular-nums/);
 assert.doesNotMatch(rule,/Georgia|(?:^|,)\s*serif\s*;/i);
});
test('deterministic messages reevaluate in the active language without translating original error details',()=>{
 const invalid=Error('INVALID_JSON');
 const en=(zh,en)=>en;
 assert.equal(searchIssue(invalid,en).text,'This file is not valid JSON.');
 assert.equal(searchIssue(invalid,t).text,'文件不是有效的 JSON。 / This file is not valid JSON.');
 assert.match(issueMarkup(searchIssue(Error('AREA_BOUNDS: 田块原名 α'),t),t),
  /原始错误详情 \/ Original error details.*田块原名 α/);
 const other=searchIssue(Error('导入记录 204: 名称原文'),t);
 assert.equal(other.detail,'导入记录 204: 名称原文');
 assert.equal(other.text,'未能完成操作。 / Could not complete the operation.');
 assert.equal(progressMessage({generation:2,generations:5,evaluations:24},t),'2 / 5 · 24 次评估 / evaluations');
 assert.equal(progressMessage({starting:true},en),'Starting…');
});
test('atlas and coverage show one control with both labels and preserve untranslated original names',()=>{
 const both=atlasMarkup('both');
 assert.match(both,/>2025 卫星影像 \/ 2025 Satellite RGB</);
 assert.match(both,/>逐月气温 \/ Monthly temperature</);
 assert.match(both,/aria-label="图层库 \/ Layer library"/);
 assert.match(both,/查看覆盖清单 · 已核样窗与源图幅 \/ View coverage register/);
 assert.equal((both.match(/data-atlas="imagery"/g)||[]).length,1);
 assert.doesNotMatch(atlasMarkup('en'),/2025 卫星影像/);
 assert.doesNotMatch(atlasMarkup('zh'),/2025 Satellite RGB/);
 assert.match(coverageMarkup(true),/View coverage register/);
 const p=Object.create(CoveragePanel.prototype);
 p.language='both';
 assert.equal(p.recordName({name_zh:'试验原名 α'},'one'),'试验原名 α');
 assert.equal(p.recordName({name_zh:'海南岛',name_en:'Hainan Island'},'one'),'海南岛 / Hainan Island');
 p.language='en';
 assert.equal(p.recordName({name_zh:'试验原名 α'},'one'),'one');
});

test('selecting a bilingual coverage row preserves a supplied name and translates the resulting status',()=>{
 const p=Object.create(CoveragePanel.prototype),detail={textContent:''};
 p.language='both';
 p.root={querySelector:()=>detail}; p.host={querySelector:()=>({options:[]})};
 p.getMap=()=>({getContainer:()=>({scrollIntoView(){}})});
 p.data={grids:[],objects:[],previews:[{id:'sample',name_zh:'样窗 α',name_en:'Window α',dates:['2025-08-10']}]};
 p.click({target:{id:'',closest:q=>q==='[data-coverage-locate]'?{dataset:{coverageLocate:'sample'}}:null}});
 assert.match(detail.textContent,/样窗 α \/ Window α/);
 assert.match(detail.textContent,/已定位来源\/样窗.*Located the source\/window/);
});


test('legacy map zoom, coordinates, pH and historical tooltip remain bilingual after runtime updates',async()=>{
 const atlas=Object.create(HainanAtlas.prototype),screens=new Map();
 const get=key=>{if(!screens.has(key))screens.set(key,{textContent:'',checked:false,dataset:{}});return screens.get(key);};
 atlas.host={querySelector:get,classList:{contains:()=>false}};atlas.language='both';atlas.layer='landcover';
 atlas.map={getCenter:()=>({lng:110,lat:19}),getZoom:()=>9};
 atlas.valueCanvases={};
 atlas.updateScaleStatus();
 assert.equal(get('#atlas-native-view').textContent,'放大2021预览（约300m） / Enlarge2021 preview (~300m)');
 await atlas.inspect({lng:110,lat:19});
 assert.match(get('#atlas-inspect').textContent,/^坐标 \/ Coordinates 19.000°N, 110.000°E/);
 atlas.layer='soil';
 await atlas.inspect({lng:110,lat:19});
 assert.match(get('#atlas-inspect').textContent,/该位置没有土壤预测值.*No soil prediction here/);
 atlas.valueCanvases.soil={width:2,height:2,getContext:()=>({getImageData:()=>({data:[56,0,0,255]})})};
 await atlas.inspect({lng:110,lat:19});
 assert.match(get('#atlas-inspect').textContent,/预测 pH \/ Predicted pH: 5.6/);

 const globals=['fetch','document','L'];
 const old=Object.fromEntries(globals.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const popups=[],feature={properties:{shapeName:'原地名 α'}};
 const fake={fetch:async()=>({ok:true,json:async()=>({features:[feature]})}),
  document:{createElement:()=>({textContent:''})},
  L:{geoJSON:(_data,opts)=>{opts.onEachFeature(feature,{bindTooltip:(node,flags)=>popups.push([node.textContent,flags.sticky])});return {};}}};
 for(const k of globals)Object.defineProperty(globalThis,k,{configurable:true,value:fake[k]});
 try{
  await atlas.loadBorders();
  assert.deepEqual(popups,[['历史县级参考单元 / Historical county reference unit: 原地名 α',true]]);
  assert.match(get('#atlas-border-note').textContent,/geoBoundaries 来源标称 2017 年.*geoBoundaries is labeled 2017/);
 }finally{
  for(const k of globals)if(old[k])Object.defineProperty(globalThis,k,old[k]);else delete globalThis[k];
 }
});


test('loading an older map preview keeps the click-help caption in the active language',()=>{
 const zh='点击地图查看坐标；土壤图层可查询预测像元。';
 const en='Click for coordinates; soil layers also report a predicted pixel.';
 for(const [lang,expected] of [['zh',zh],['en',en],['both',zh+' / '+en]]){
  const atlas=Object.create(HainanAtlas.prototype),views=new Map(),classes=new Set(),effects=[];
  const get=k=>{if(!views.has(k))views.set(k,{textContent:'',hidden:false,value:'95'});return views.get(k);};
  const button={dataset:{atlas:'landcover'},setAttribute(k,v){effects.push([k,v]);}};
  atlas.host={classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},
    querySelector:get,querySelectorAll:()=>[button],contains:()=>true};
  atlas.language=lang;atlas.layer='imagery';atlas.map={};atlas.switchToken=0;
  atlas.updateScaleStatus=()=>{};atlas.updateDataLinks=()=>{};atlas.updateCoverage=()=>{};
  let onload;
  atlas.overlay={once:(event,fn)=>{if(event==='load')onload=fn;},setOpacity:v=>effects.push(['opacity',v]),setUrl:url=>effects.push(['url',url])};
  atlas.handleClick({target:{closest:selector=>selector==='[data-atlas]'?button:null}});
  assert.equal(atlas.layer,'landcover'); assert.equal(classes.has('atlas-loading'),true);
  assert.equal(typeof onload,'function'); onload();
  assert.equal(get('#atlas-inspect').textContent,expected);
  assert.equal(classes.has('atlas-loading'),false);
  assert.equal(get('#atlas-load-label').hidden,true);
  assert.deepEqual(effects,[['opacity',0],['url','./data/hainan/landcover-preview.png'],['aria-pressed','true'],['opacity',.95]]);
 }
});
