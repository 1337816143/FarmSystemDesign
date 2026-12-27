export function mount563(D,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
  const P=(z,e)=>z===e?[String(z)]:lang(z,e);
  const prefix=(z,e)=>{
    if(z===e)return [z];
    const a=z.match(/^(TJ\d+)\s*/);const b=e.match(/^(TJ\d+)\s*/);
    if(a&&b&&a[1]===b[1])return [E('span',{class:'hn-shared-value'},a[1]),' ',...P(z.slice(a[0].length),e.slice(b[0].length))];
    return P(z,e);
  };
  const units={'块':['块','plots'],'个':['个','units'],'份':['份','samples'],'个月':['个月','months'],'无量纲':['无量纲','dimensionless'],'cm':['cm','cm'],'m²':['m²','m²'],'ha':['ha','ha'],'万亩':['万亩','10,000 mu'],'km²':['km²','km²'],'万吨':['万吨','10,000 t'],'元/斤':['元/斤','CNY/500 g'],'亿元':['亿元','100 million CNY'],'年月':['年月','year-month'],'株':['株','trees'],'亩':['亩','mu'],'年':['年','years'],'日期':['日期','date'],'龄':['龄','years old'],'d':['天','days'],'m':['m','m'],'株/ha':['株/ha','trees/ha'],'个':['个','count'],'kg/株':['kg/株','kg/tree'],'':['','']};
  const unit=u=>P(...(units[u]||[u,u]));
  const qualify=r=>[valLink(r.u,r.v.replace(/^约/,'≈').replace(/余$/,'+')),' ',...unit(r.unit)];
  const root=[];
  const sync=(el,l)=>{for(const n of el.querySelectorAll('[data-profile-copy]'))n.hidden=l!=='both'&&n.dataset.profileCopy!==l;};
  const cols=[['原记录','Original record'],['原值及单位','Reported value and unit'],['应用边界','Scope']];
  const cap=c=>E('span',{class:'h563-mobile-label'},P(...c));
  const td=(c,a)=>E('td',{},[cap(c),...(Array.isArray(a)?a:[a])]);
  document.head.append(E('style',{},`
    .h563-section,#h563-public-sources{scroll-margin-top:5.5rem}.h563-table{min-width:0}.h563-table table{min-width:0!important;table-layout:fixed;width:100%}
    .h563-table td,.h563-table th{vertical-align:top;overflow-wrap:anywhere}.h563-mobile-label{display:none;color:#49695e;font-size:.76rem}
    .h563-chart{list-style:none;padding:0;display:grid;gap:.5rem;margin:.5rem 0 1rem}.h563-chart li{display:grid;grid-template-columns:minmax(3.2rem,.6fr) minmax(2.5rem,1.6fr) minmax(6rem,.8fr);gap:.45rem;align-items:center}
    .h563-track{height:.85rem;border-radius:4px;background:#e6efea;overflow:hidden}.h563-track i{display:block;height:100%;background:#287969;border-radius:4px}.h563-section .hn-sole-value{font-variant-numeric:tabular-nums}
    @media(max-width:650px){.h563-table table,.h563-table tbody{display:block}.h563-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.h563-table tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.4rem .5rem;padding:.6rem .3rem;border-bottom:1px solid #bccfc4}.h563-table td,.h563-table th{display:block;width:auto!important;min-width:0;padding:0;border:0}.h563-table th{grid-column:1/-1}.h563-mobile-label{display:block}.h563-chart li{grid-template-columns:minmax(2.8rem,.65fr) minmax(1.5rem,1fr) minmax(5.3rem,.8fr)}}
  `));
  const launch={target:'_blank',rel:'noopener noreferrer'};
  for(const g of D.groups){
    const s=agTab(g.z,g.e,'h563-'+g.id,g.cz,g.ce);s.classList.add('h563-section');root.push(s);
    const rows=D.records.filter(r=>r.g===g.id);
    if(g.chart){
      const m=Math.max(...rows.map(r=>Number(r.v)));
      s.append(E('ul',{class:'h563-chart','aria-label':g.e},rows.map(r=>E('li',{'data-h563-id':r.id},[
        E('span',{},prefix(r.z,r.e)),E('span',{class:'h563-track','aria-hidden':'true'},E('i',{style:'width:'+100*Number(r.v)/m+'%'})),E('span',{},qualify(r))
      ]))));
    }else{
      const n=sourceTable(cols,rows.map(r=>E('tr',{'data-h563-id':r.id},[
        E('th',{scope:'row'},prefix(r.z,r.e)),td(cols[1],qualify(r)),td(cols[2],r.notice||r.noticeE?P(r.notice,r.noticeE):['—'])
      ])));n.classList.add('h563-table');s.append(n);
    }
    s.append(links([['#h563-public-sources','出处与应用边界','Original sources and scope']]));
    if(g.id==='rubber-remote-history')s.append(links([['#h563-public-sources','同研究已有末年原值及来源','Already recorded final-year value and source']]));
    hosts.get(g.host).append(s);
  }
  const src=agTab('本期新增现场与历史研究原始出处','New local observations, historical research and source boundaries','h563-public-sources','数据页每个原值直接连原刊、正式规划或原报道。以下说明来源家系、统计口径与已有记录，避免重计和跨分母。','Each value links directly to the original article, plan or report. Source families, measurement definitions and existing observations are identified separately to avoid duplication.');root.push(src);
  for(const g of D.groups){const rows=D.records.filter(r=>r.g===g.id),urls=[...new Set(rows.map(r=>r.u))];src.append(heading('h4',g.z,g.e),label(g.cz,g.ce,'hn-subnotes'),links([['#h563-'+g.id,'返回原数表／图','Return to data'],...urls.map((u,i)=>[u,'来源 '+(i+1),'Source '+(i+1),launch])]));}
  for(const x of D.enrich){src.append(heading('h4',x.z,x.e),label(x.cz,x.ce,'hn-subnotes'));for(const c of x.conflicts||[])src.append(E('p',{class:'hn-subnotes'},[...P(c.z,c.e),'：',valLink(c.link,c.v),' ',...P(c.u,'year / mu')]));src.append(links(x.links.map(a=>a[0].startsWith('#')?a:[...a,launch])));}
  methods.append(src);
  const apply=(l=preferredLanguage())=>root.forEach(x=>sync(x,l));watchLanguage(apply);apply();
}
