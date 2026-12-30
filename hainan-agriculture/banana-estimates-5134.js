import {months,years} from './banana-monitor-facts-5134.js?v=5.134';
const AUTH=['农业农村部农垦局香蕉市场月报','Banana market bulletins, MARA State Farms Bureau'];
const area=['海南香蕉主产区（监测范围）','Main Hainan banana-producing areas (monitor)'],crop=['香蕉','Banana'],money=['亿元','CNY 100m'];
const cat='banana-monitor-value-estimates',partial='banana-monitor-value-part-year';
const amt=['监测量价估值','Estimated value at monitored origin prices'], tail=['监测量价估值（年内累计）','Estimated value at monitored prices (year to date)'];
const canonical='https://1337816143.github.io/FarmSystemDesign/hainan-agriculture/banana-estimate-sources-5134.html';
export const banana5134Coverage=[{file:'hainan-agriculture/banana-estimate-sources-5134.html',family:['海南香蕉主产区量价估值','Estimated value in main Hainan banana areas'],state:['逐月来源、完整年度和年内累计','Monthly source evidence, full years and year-to-date estimates']}];
export function banana5134Facts(){
 const basis=['同月产量×产地均价','Quantity × origin price, same month'];
 const common={crop,region:area,level:'主产区监测 · Monitored areas',source:AUTH,unit:money[0],unitLabel:money,release:'banana-monitor-calculations',evidence:'按月报监测值估算',basis};
 return [...years.map(r=>{const part=r.status==='jan-nov';return [part?partial:cat,{...common,id:'banana-mon-val-'+r.year,start:part?r.year+'-01':String(r.year),end:part?r.year+'-11':'',frequency:part?'年内累计':'年',metric:part?'banana-estimate-ytd':'banana-estimate-annual',labelOverride:part?tail:amt,raw:r.v,state:r.v===null?'blank':undefined,url:canonical+'#y'+r.year}];}),...months.map(r=>[cat,{...common,id:'banana-mon-val-'+r.month,start:r.month,frequency:'月',metric:'banana-estimate-month',labelOverride:['月度量价估值','Monthly value at monitored prices'],raw:r.amount,state:r.amount===null?'blank':undefined,url:r.source}])];
}
const svg=(tag,attrs,t)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(t!==undefined)e.textContent=t;return e;};
export function mountBanana5134({E,lang,agTab,hosts,valLink,sourceTable}){
 const pair=(z,e)=>E('span',{},lang(z,e)),one=t=>E('span',{class:'hn-sole-value'},String(t));
 const link=y=>'./banana-estimate-sources-5134.html#y'+y;
 const card=agTab('香蕉：按监测产量与产地价估值','Bananas: value at monitored origin prices','banana-monitor-estimates','全年点按十二个月量价加总；年内累计单列。','Full-year points sum the monthly quantity–price products; year-to-date totals are shown separately.');
 const style=E('style',{},'.banana5134-btns{display:flex;gap:.4em;flex-wrap:wrap;margin:.45em 0}.banana5134-btns button{background:none;border:1px solid #bdc9c3;border-radius:.3em;padding:.3em .6em;color:inherit}.banana5134-btns button[aria-pressed=true]{border-color:#206556;box-shadow:inset 0 -2px #206556}.banana5134-hold svg{width:100%;height:auto;display:block}.banana5134-hold svg text{font:12px system-ui;fill:#42544c}.banana5134-hold [tabindex]:focus{outline:none;stroke:#112922;stroke-width:3}.banana5134-tip{padding:.45em .65em;background:#edf3ee;min-height:2em}.banana5134-tab .h57-scroll{max-height:24rem;overflow:auto}.banana5134-tab a{white-space:nowrap}');
 const controls=E('div',{class:'banana5134-btns'}),holder=E('div',{class:'banana5134-hold'}),tip=E('div',{class:'banana5134-tip','aria-live':'polite'}),table=E('div',{class:'banana5134-tab'});
 const grains=[['全年','Full years'],['年内累计','Year to date']];let grain=0,buttons;
 const sync=el=>{const m=document.querySelector('.profile-bar')?.dataset.mode||'zh';el.querySelectorAll('[data-profile-copy]').forEach(a=>{a.hidden=m!=='both'&&a.dataset.profileCopy!==m;});};
 const present=r=>{tip.replaceChildren(one(r.year),' · ',pair(...(r.status==='jan-nov'?grains[1]:grains[0])),' · ',valLink(link(r.year),r.v),' ',pair(...money),' · ',pair('逐月计算与原始月报','Monthly calculations and bulletins'));sync(tip);};
 function draw(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(grain===i)));const seq=years.filter(r=>grain===1?r.status==='jan-nov':r.status!=='jan-nov');
  const tiny=matchMedia('(max-width:600px)').matches,W=tiny?350:760,H=207,L=tiny?36:49,R=tiny?27:38,B=37,T=14, x=i=>seq.length===1?(L+W-R)/2:L+(W-L-R)*i/(seq.length-1),y=v=>H-B-(H-B-T)*v/60;
  const G=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':'监测量价估值（亿元） / Estimated value, CNY 100 million'});holder.replaceChildren(G);
  for(let k=0;k<=60;k+=15){G.append(svg('line',{x1:L,x2:W-R,y1:y(k),y2:y(k),stroke:'#d8e2dc'}),svg('text',{x:L-6,y:y(k)+4,'text-anchor':'end'},k));}
  let path='',broken=true;seq.forEach((r,i)=>{if(r.v===null){broken=true;return;}path+=(broken?'M':'L')+x(i)+' '+y(+r.v)+' ';broken=false;});G.append(svg('path',{d:path,fill:'none',stroke:'#22675b','stroke-width':2.3}));
  seq.forEach((r,i)=>{if(!tiny||seq.length<4||i%3===0||i===seq.length-1)G.append(svg('text',{x:x(i),y:H-12,'text-anchor':'middle'},r.year)); if(r.v===null){G.append(svg('text',{x:x(i),y:H-B-5,'text-anchor':'middle','data-banana-missing':r.year},'—'));return;}
   const pt=svg('circle',{cx:x(i),cy:y(+r.v),r:4.8,fill:'#22675b',tabindex:0,role:'button','data-banana-value':r.year,'aria-label':r.year+' '+r.v+' CNY 100m'});pt.onpointerenter=pt.onfocus=pt.onclick=()=>present(r);pt.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){present(r);tip.querySelector('a')?.click();e.preventDefault();}};G.append(pt);});
  tip.replaceChildren(pair('点选年份，核对构成该估值的各期月报。','Select a year to inspect the monthly bulletins underlying its estimate.'));
  table.replaceChildren(sourceTable([['时期','Period'],['月报产量之和（万吨）','Monitored production (10,000 t)'],['量价估值（亿元）','Estimated value (CNY 100m)'],['覆盖情况','Coverage']],seq.map(r=>E('tr',{'data-banana-yearrow':r.year},[E('th',{scope:'row'},one(r.year)),E('td',{},valLink(link(r.year),r.q)),E('td',{},r.v===null?one('—'):valLink(link(r.year),r.v)),E('td',{},r.status==='jan-nov'?pair('1月至11月','January to November'):r.status==='not-estimable'?pair('部分月份价格缺失或单位未明','Some monthly prices missing or units unclear'):pair('全年','Full year'))]))));sync(card);
 }
 buttons=grains.map((l,i)=>{const b=E('button',{type:'button','data-banana-period':i},pair(...l));b.onclick=()=>{grain=i;draw();};controls.append(b);return b;});
 card.append(style,controls,pair('估值（亿元）','Estimated value (CNY 100 million)'),holder,tip,table,E('p',{},pair('产地均价对应月报监测区。该估值与统计部门核算的全省产值分开列示。','Origin prices cover the monitored growing areas. These estimates are separate from provincial statistical output values.')));
 hosts.get('economy').append(card);draw();
 // Source pages receive the current display language even when it was selected by a URL, not stored.
 document.addEventListener('click',ev=>{const a=ev.target?.closest?.('a[href]');if(!a)return;const u=new URL(a.href,document.baseURI);
  if(!((u.pathname.endsWith('/banana-estimate-sources-5134.html')&&/^#y20[0-9]{2}$/.test(u.hash))||(u.pathname.endsWith('/rubber-estimate-sources-5134.html')&&/^#(?:annual|q[1-4])$/.test(u.hash))))return;
  const mode=document.querySelector('.profile-bar')?.dataset.mode;if(['zh','en','both'].includes(mode)){u.searchParams.set('lang',mode);a.href=u.href;}
 },true);
 matchMedia('(max-width:600px)').addEventListener('change',draw);
}
