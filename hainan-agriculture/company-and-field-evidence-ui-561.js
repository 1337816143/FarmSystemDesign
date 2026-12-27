export function mount561(D,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
  const P=(z,e)=>z===e?[String(z)]:lang(z,e);
  const sharedPrefix=(z,e)=>{
    if(z===e)return [z];
    const a=z.match(/^(\d{4})\s*/);const b=e.match(/^(\d{4})\s*/);
    if(a&&b&&a[1]===b[1])return [E('span',{class:'hn-shared-value'},a[1]),' ',...P(z.slice(a[0].length),e.slice(b[0].length))];
    return P(z,e);
  };
  const U={'万亩':['万亩','10,000 mu'],'亩':['亩','mu'],'万株':['万株','10,000 trees'],'t':['吨','t'],'ha':['公顷','ha'],'万元':['万元','10,000 CNY'],'亿元':['亿元','100 million CNY'],'年龄':['年龄','years old'],'年':['年','year'],'头':['头','head'],'只':['只','birds'],'株/ha':['株/ha','trees/ha'],'kg/株':['kg/株','kg/plant'],'kg/亩':['kg/亩','kg/mu'],'%':['%','%']};
  const unit=u=>P(...(U[u]||[u,u]));
  const qValue=v=>v.replace(/^约/,'≈').replace(/余$/,'+');
  const sync=(el,l)=>{for(const n of el.querySelectorAll('[data-profile-copy]'))n.hidden=l!=='both'&&n.dataset.profileCopy!==l;};
  const rootNodes=[];
  const qualify=(r)=>[valLink(r.u,qValue(r.v)),' ',...unit(r.unit)];
  const cap=(c)=>E('span',{class:'h561-mobile-label'},P(...c));
  const td=(c,a)=>E('td',{},[cap(c),...(Array.isArray(a)?a:[a])]);
  const table=(cols,rows)=>{const n=sourceTable(cols,rows);n.classList.add('h561-table');return n};
  const cols=[['原记录','Original record'],['原值及单位','Reported value and unit'],['应用边界','Scope']];
  const grCols=[['原亩产组（kg/亩）','Original yield class (kg/mu)'],['基地分公司数','Base branches'],['占企业总产量（%）','Share of output (%)'],['占企业总开割面积（%）','Share of tapped area (%)'],['占企业总未开割面积（%）','Share of untapped area (%)']];
  document.head.append(E('style',{},`
    .h561-section,#h561-company-source{scroll-margin-top:5.5rem}.h561-table{min-width:0}.h561-table table{min-width:0!important;table-layout:fixed;width:100%}
    .h561-table td,.h561-table th{vertical-align:top;overflow-wrap:anywhere}
    .h561-mobile-label{display:none;color:#49695e;font-size:.76rem}
    .h561-chart{list-style:none;padding:0;display:grid;gap:.5rem;margin:.5rem 0 1rem}
    .h561-chart li{display:grid;grid-template-columns:minmax(4rem,.6fr) minmax(3rem,1.6fr) minmax(5rem,.8fr);gap:.45rem;align-items:center}
    .h561-track{height:.85rem;border-radius:4px;background:#e6efea;overflow:hidden}
    .h561-track i{display:block;height:100%;background:#287969;border-radius:4px}
    .h561-section .hn-sole-value{font-variant-numeric:tabular-nums}
    @media(max-width:650px){
      .h561-table table,.h561-table tbody{display:block}
      .h561-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      .h561-table tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.4rem .5rem;padding:.6rem .3rem;border-bottom:1px solid #bccfc4}
      .h561-table td,.h561-table th{display:block;width:auto!important;min-width:0;padding:0;border:0}
      .h561-table th{grid-column:1/-1}
      .h561-mobile-label{display:block}
      .h561-chart li{grid-template-columns:minmax(3rem,.65fr) minmax(2rem,1fr) minmax(4rem,.8fr)}
    }
  `));
  const gById=new Map(D.groups.map(g=>[g.id,g]));
  for(const g of D.groups){
    const id='h561-'+g.id;
    const s=agTab(g.z,g.e,id,g.cz,g.ce);s.classList.add('h561-section');rootNodes.push(s);
    const rows=D.records.filter(r=>r.g===g.id);
    if(g.id==='historic-grade'){
      const className=r=>{
        if(r.z===r.e)return r.z;
        const n=r.z.match(/\d+/)?.[0];
        if(n&&r.e.includes(n)){if(r.z.includes('以下'))return [E('span',{class:'hn-shared-value'},n),' ',...P('以下','and below')];return [...P('超过','Above'),' ',E('span',{class:'hn-shared-value'},n)];}
        return P(r.z,r.e);
      };
      s.append(table(grCols,D.grades.map(r=>E('tr',{'data-h561-id':r.id},[
        E('th',{scope:'row'},className(r)),...['n','prod','a','b'].map((field,i)=>td(grCols[i+1],valLink(r.u,r[field])))
      ]))));
    }else if(g.chart){
      const max=Math.max(...rows.map(r=>Number(r.v)));
      s.append(E('ul',{class:'h561-chart','aria-label':g.e},rows.map(r=>E('li',{'data-h561-id':r.id},[
        E('span',{},P(r.z,r.e)),E('span',{class:'h561-track','aria-hidden':'true'},E('i',{style:'width:'+100*Number(r.v)/max+'%'})),E('span',{},qualify(r))
      ]))));
    }else{
      s.append(table(cols,rows.map(r=>E('tr',{'data-h561-id':r.id},[
        E('th',{scope:'row'},sharedPrefix(r.z,r.e)),td(cols[1],qualify(r)),td(cols[2],r.notice||r.noticeE?P(r.notice,r.noticeE):['—'])
      ]))));
    }
    s.append(links([['#h561-company-source','出处与适用范围','Original sources and scope']]));
    hosts.get(g.host).append(s);
  }
  const src=agTab('本期新增企业与现场原始出处、冲突记录','New company and field sources with conflict audit','h561-company-source',
    '原值逐项在数据页面，仅使用原始公开报告、正式论文及现场报道；本页独立说明口径。企业范围重叠不相加，样地阶段不作省域占比。',
    'Data pages hold each reported value. Only public original reports, formal articles and on-site reporting are used. Overlapping company holdings are not additive; stages from local study sites do not represent the province.');
  for(const g of D.groups){
    const rows=g.id==='historic-grade'?D.grades:D.records.filter(r=>r.g===g.id);
    const urls=[...new Set(rows.map(r=>r.u))];
    src.append(heading('h4',g.z,g.e),label(g.cz,g.ce,'hn-subnotes'),links([['#h561-'+g.id,'返回原数表／图','Return to original data'],...urls.map((u,i)=>[u,'来源 '+(i+1),'Source '+(i+1),{target:'_blank',rel:'noopener noreferrer'}])]));
    if(g.id==='historic-grade')src.append(E('p',{class:'hn-subnotes'},[...P('原开割面积份额合计（原四项相加）','Sum of the four original tapped-area shares'),' ',valLink(D.grades[0].u,'99.4%'),' ',...P('，仅审计，不作归一化。','; audit only, not normalized.')]));
    if(g.id==='fsc-dry-2018-22')src.append(links([['#h534-real-production-sites','原已收年度数据','Previously recorded annual observation']]));
  }
  const x=D.sourceEnhancement; src.append(heading('h4',x.z,x.e),label(x.cz,x.ce,'hn-subnotes'),links([['#h553-actual-operation','查看原已收经营库存','See previously recorded stocks'],...x.urls.map((u,i)=>[u,'较早原方案 '+(i+1),'Earlier formal plan '+(i+1),{target:'_blank',rel:'noopener noreferrer'}])]));
  src.append(heading('h4','原文冲突，不转成统计数列','Source inconsistencies, not data-series values'));
  for(const a of D.audits){
    let z=a.cz,e=a.ce;
    for(const v of a.vals){z=z.replaceAll(v,'该值').replaceAll('该值；','该值；');e=e.replaceAll(v,'the reported value');}
    if(a.vals.length===2){z='报告同一观察年两处分别给出不同原值：§（一）2及六（一）2为第一数，§（一）5为第二数。第二数的范围未明，并与既有2022数相同；不定唯一量或同比。';e='Two passages for the same observation year give different values: sections (I)2 and VI(I)2 give the first, (I)5 gives the second. The scope of the latter is unclear, and it equals the earlier 2022 figure; no unique amount or year-over-year change is inferred.';}
    src.append(heading('h5',a.z,a.e),E('p',{},[...a.vals.flatMap((v,i)=>[i?' / ':'',valLink(a.u,v)]),' ',...unit(a.unit)]),label(z,e,'hn-subnotes'));
  }
  methods.append(src);rootNodes.push(src);
  function apply(l=preferredLanguage()){for(const x of rootNodes)sync(x,l);}
  watchLanguage(apply);apply();
}
