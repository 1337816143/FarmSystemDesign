export function mount564(D,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
  const P=(z,e)=>z===e?[String(z)]:lang(z,e);
  const shared=(s)=>s?[E('span',{class:'hn-shared-value'},s),' ']:[];
  const name=r=>{
    let words=P(r.z,r.e);
    if(r.z.startsWith('热试11-107')&&r.e.startsWith('Reshi 11-107')){
      words=[...P('热试','Reshi'),' ',E('span',{class:'hn-shared-value'},'11-107'),...P(r.z.slice('热试11-107'.length),r.e.slice('Reshi 11-107'.length))];
    }else if(r.z.startsWith('RRIM600')&&r.e.startsWith('RRIM600')){
      words=[E('span',{class:'hn-shared-value'},'RRIM600'),...P(r.z.slice('RRIM600'.length),r.e.slice('RRIM600'.length))];
    }
    return [...words,...(r.shared?[' · ',E('span',{class:'hn-shared-value'},r.shared)]:[])];
  };
  const units={'亩':['亩','mu'],'万株':['万株','10,000 trees'],'第…年':['年（原表阶段）','year (reported stage)'],'kg':['kg','kg'],'CNY':['元','CNY'],'年':['年','year'],'次':['次','repetitions'],'株':['株','trees'],'m':['m','m'],'g/刀次':['g/刀次','g/cut'],'%':['%','%']};
  const qualify=r=>[valLink(r.u,r.v),' ',...P(...(units[r.unit]||[r.unit,r.unit]))];
  const roots=[];
  const sync=(el,l)=>{for(const n of el.querySelectorAll('[data-profile-copy]'))n.hidden=l!=='both'&&n.dataset.profileCopy!==l;};
  const cols=[['原记录','Original record'],['原值及单位','Reported value and unit']];
  const launch={target:'_blank',rel:'noopener noreferrer'};
  document.head.append(E('style',{},`
    .h564-section,#h564-public-sources{scroll-margin-top:5.5rem}
    .h564-grid{display:grid;gap:.75rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,27rem),1fr));align-items:start;min-width:0;margin:.5rem 0}
    .h564-panel{border:1px solid #cdded5;border-radius:12px;min-width:0;padding:.75rem;max-width:100%;background:#fff}
    #h564-zhang-reshi11-tapping [data-h564-panel=site]{grid-column:1/-1}
    .h564-panel h3{font-size:1.04rem;margin:0 0 .75rem;overflow-wrap:anywhere}
    .h564-table{min-width:0;overflow:visible}.h564-table table{min-width:0!important;table-layout:fixed;width:100%}
    .h564-table td,.h564-table th{vertical-align:top;overflow-wrap:anywhere}.h564-table .hn-sole-value{font-variant-numeric:tabular-nums}
    .h564-chart{list-style:none;padding:0;display:grid;gap:.54rem;margin:0}.h564-chart li{display:grid;grid-template-columns:minmax(5rem,1.2fr) minmax(2.5rem,1fr) minmax(5.2rem,.85fr);gap:.38rem;align-items:center}
    .h564-track{height:.82rem;border-radius:4px;background:#e6efea;overflow:hidden}.h564-track i{display:block;height:100%;background:#287969;border-radius:4px}.h564-section .hn-sole-value{font-variant-numeric:tabular-nums;white-space:nowrap}
    .h564-chart .h564-summary{border-top:1px solid #a9c5b6;padding-top:.5rem;font-weight:600;grid-template-columns:minmax(0,1.8fr) minmax(0,.95fr)}
    .h564-chart .h564-summary .h564-track{display:none}.h564-label{overflow-wrap:anywhere;font-size:.88rem;line-height:1.28}
    .h564-number{overflow-wrap:anywhere;font-size:.88rem;line-height:1.28}.h564-number .hn-sole-value{white-space:normal;overflow-wrap:anywhere}
    @media(max-width:650px){.h564-grid{grid-template-columns:minmax(0,1fr)}.h564-panel{padding:.5rem}.h564-chart li{grid-template-columns:minmax(4.3rem,1fr) minmax(1.75rem,.6fr) minmax(5.0rem,.95fr)}.h564-table td,.h564-table th{padding:.4rem .25rem}.h564-chart .h564-summary{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
  `));
  for(const g of D.groups){
    const s=agTab(g.z,g.e,'h564-'+g.id,g.cz,g.ce);s.classList.add('h564-section');roots.push(s);
    const cards=E('div',{class:'h564-grid'});
    for(const p of g.panels){
      const rows=D.records.filter(r=>r.g===g.id&&r.p===p.id);
      const panel=E('div',{class:'h564-panel','data-h564-panel':p.id},E('h3',{},[...shared(p.shared),...P(p.z,p.e)]));
      if(p.chart){
        const values=(g.id==='hongyuan-areca-harvest'?D.records.filter(r=>r.g===g.id):rows).filter(r=>!r.summary).map(r=>Number(r.v));const m=Math.max(1,...values);
        const chart=E('ul',{class:'h564-chart','aria-label':p.e},rows.map(r=>E('li',{'data-h564-id':r.id,class:r.summary?'h564-summary':''},[
          E('span',{class:'h564-label'},name(r)),
          E('span',{class:'h564-track','aria-hidden':'true'},E('i',{style:'width:'+100*Math.min(1,Number(r.v)/m)+'%'})),
          E('span',{class:'h564-number'},qualify(r))
        ])));
        panel.append(chart);
      }else{
        const n=sourceTable(cols,rows.map(r=>E('tr',{'data-h564-id':r.id},[
          E('th',{scope:'row'},name(r)),E('td',{},qualify(r))
        ])));n.classList.add('h564-table');panel.append(n);
      }
      cards.append(panel);
    }
    s.append(cards,links([['#h564-public-sources','出处与应用边界','Original sources and scope']]));
    hosts.get(g.host).append(s);
  }
  const src=agTab('历史企业与现场研究原始来源','Original corporate history and field-research sources','h564-public-sources','每项数值本身可直接打开对应原页。各企业、资产、园区及实验场地分别列示；原表小计或平均没有再作独立样本。','Each value links directly to its exact original page. Companies, assets, gardens and experimental sites remain separately scoped. Reported subtotals and means are not extra samples.');roots.push(src);
  for(const g of D.groups){
    const rows=D.records.filter(r=>r.g===g.id),urls=[...new Set(rows.map(r=>r.u))];
    src.append(heading('h4',g.z,g.e),label(g.cz,g.ce,'hn-subnotes'),links([['#h564-'+g.id,'返回原数图表','Return to data'],...urls.map((u,i)=>[u,'原来源 '+(i+1),'Original source '+(i+1),launch])]));
    if(g.id==='ipo2007-ten-base')src.append(links([['https://static.cninfo.com.cn/finalpage/2011-01-06/58869484.PDF#page=49','原资产评估基准说明','Original asset-valuation date',launch]]));
    if(g.id==='hongyuan-areca-stage')src.append(label('企业正式披露文件原版式公开镜像；非公司官网。合同日期只区别两个同名园，不用于反推种植年龄。','Public mirror of the original company disclosure document, not the company’s official website. Contract dates only distinguish two identically named gardens; they do not establish planting age.','hn-subnotes'),links([['https://qccdata.qichacha.com/ReportData/PDF/2b2f45d70687b1170656a383c5d7ceca.pdf#page=97','相邻资产注释原页','Adjacent original asset note',launch]]));
    if(g.id==='zhang-reshi11-tapping')src.append(links([['https://castjournals.cast.org.cn/joweb/rdzwxb/CN/PDF/1277293275996361412#page=1','中文摘要、英文摘要原位','Original Chinese and English abstracts',launch],['https://castjournals.cast.org.cn/joweb/rdzwxb/CN/PDF/1277293275996361412#page=5','原文试验地定位','Original research site identification',launch]]));
  }
  methods.append(src);
  const apply=(l=preferredLanguage())=>roots.forEach(x=>sync(x,l));watchLanguage(apply);apply();
}
