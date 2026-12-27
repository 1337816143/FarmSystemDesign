/* Source-only readback and price navigation. Main plot uses the native price chart and same-day canonical rows. */
export function mountPriceAudit557({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
  const M=JSON.parse(document.getElementById('hnprice-data').textContent);
  const D=M.sanya_audit_557;
  const L=(z,e)=>E('span',{},lang(z,e));
  const N=v=>E('span',{class:'hn-sole-value'},String(v));
  const source=(url,z,e)=>E('a',{href:url,target:'_blank',rel:'noopener noreferrer'},lang(z,e));
  const grade={'台农':'Tainong','象牙':'Ivory','贵妃':'Guifei','金煌':'Jinhuang'};
  const style=E('style',{},`
    #h557-price-entry,#h557-price-audit{scroll-margin-top:4.5rem}
    .h557-bilingual-pair>span:not([hidden])+span:not([hidden])::before{content:" / "}
    .h557-quick-price{display:flex;flex-wrap:wrap;gap:.5rem;margin:.5rem 0}
    .h557-quick-price button{font:inherit;font-weight:600;padding:.45rem .65rem;border:1px solid #72968a;border-radius:8px;color:#214f42;background:#f6fbf7;cursor:pointer}
    #pr-legend .hn-mango-series-choice{display:inline-flex;gap:.25rem;align-items:center;flex-wrap:nowrap;max-width:100%;margin:.15rem .4rem}
    #pr-legend .hn-mango-series-choice input{accent-color:#25664e;flex:none;width:1rem;height:1rem}
    #h557-price-audit .h57-scroll{max-height:27rem;overflow:auto}
    #h557-price-audit details{margin:.75rem 0}
    @media(max-width:650px){#pr-legend .hn-mango-series-choice{font-size:.79rem;align-items:flex-start}#h557-price-audit .h57-scroll{max-height:21rem}}
  `);
  document.head.append(style);
  const jump=agTab('官方收购报价｜快速切换','Official procurement prices: quick selection','h557-price-entry',
    '原始报价在下面同一个可缩放图和表内，保持来源、品种和频率独立。',
    'Use the existing zoomable chart and table below. Source, variety and frequency remain separate.');
  const select=(id)=>{const el=document.getElementById('pr-src');if(el&&[...el.options].some(o=>o.value===id)){el.value=id;el.dispatchEvent(new Event('change',{bubbles:true})); location.hash='hnprice';document.getElementById('hnprice')?.scrollIntoView({block:'start'});}};
  const button=(id,z,e)=>{const b=E('button',{type:'button','data-v557-price-source':id},lang(z,e));b.addEventListener('click',()=>select(id));return b;};
  jump.append(E('div',{class:'h557-quick-price'},[button('sm','三亚鲜一级芒果 · 四品种','Sanya fresh grade-I mango · four varieties'),button('xhbd','海南产区香蕉统货 · 逐日报道','Hainan ordinary banana · daily source quotes')]),links([['#h557-price-audit','原表、缺日与对照差异','Original tables, gap days and comparison discrepancies']]));
  hosts.get('market').prepend(jump);
  const migration=agTab('三亚芒果与海南香蕉日报：原表和审计','Sanya mango and Hainan banana daily records: original source audit','h557-price-audit',
   '价格图的芒果只采用当日本价。这一来源审计独立保留历史摘录、当日与次日对照异值，以及档案目录缺日。不同报价来源不合为一条价格。',
   'The mango chart uses only the same-day price. This separate audit preserves prior extracts, differences with next-day comparison columns and unlisted archive dates. Price series from different sources remain separate.');
  const counts=E('p',{},[L('当日原表日数','Dates with same-day tables'),' ',N(new Set(M.sanya_mango_today_557.map(r=>r.date)).size),' · ',L('四品种真实报价','Verified cultivar prices'),' ',N(M.sanya_mango_today_557.length),' · ',L('已核春季原表','Verified spring tables'),' ',N(D.coverage.verified_original_today_column)]);
  const gap=E('p',{},[L('春季公开目录未见精确日题（不推未采价）：','No matching individual date title in the checked public spring archive (not evidence of no procurement):'),' ',N(D.spring_unlisted.join(' · '))]);
  const difRows=D.differences.map(x=>E('tr',{},[E('td',{},N(x.scope[0])),E('td',{},L(x.scope[1],grade[x.scope[1]]||x.scope[1])),E('td',{},x.same_date_direct_values.map(v=>valLink(v.source,v.raw))),E('td',{},x.following_day_explicit_comparison_values.map(v=>valLink(v.source,v.raw))),E('td',{},x.audit_interpretation_only==='consistent_with_display_precision'?L('可为显示精度差','Consistent with display precision'):L('异值未解释','Other discrepancy; unresolved'))]));
  const differences=E('details',{id:'h557-mango-comparison-audit'},[E('summary',{},[L('当日报价与次日明确昨日栏异值','Differences between same-day and next-day comparison columns'),' · ',N(difRows.length)]),sourceTable([T('观察日','Observation date'),T('品种','Cultivar'),T('当日原值','Same-day quote'),T('次日的昨日原值','Next-day comparison'),T('审计说明','Audit note')],difRows)]);
  function T(z,e){return [z,e]}
  const legacy=M.rows.filter(x=>x.id==='sm');
  const archived=E('details',{id:'h557-mango-legacy-prices'},[E('summary',{},[L('此前原表摘录保留，不再作为独立主图记录','Preserved former extracts, not extra chart records'),' · ',N(legacy.length)]),sourceTable([T('观察日','Observation date'),T('品种','Cultivar'),T('原报价','Former quote'),T('原栏','Original column')],legacy.map(x=>E('tr',{},[E('td',{},N(x.date)),E('td',{},L(x.grade.split(' · ')[0],grade[x.grade.split(' · ')[0]]||x.grade)),E('td',{},valLink(x.url,String(x.value))),E('td',{},x.note==='当日栏'?L('当日','Same-day'):L('另一日报的昨日栏','Previous-day column in another bulletin'))])))]);
  const banana=M.price_append_557; const gaps=banana.filter(x=>x.value===null);
  const bananaDetails=E('details',{id:'h557-banana2024-gaps'},[E('summary',{},[L('新增2024海南统货香蕉原表缺值','New 2024 Hainan ordinary banana source gaps'),' · ',N(gaps.length)]),E('p',{},[L('原始报价数','Reported numeric prices'),' ',N(banana.filter(x=>x.value!==null).length),' · ',L('全部原刊日槽','All source date slots'),' ',N(banana.length)]),sourceTable([T('原刊日','Reported date'),T('原缺口','Original gap'),T('具体原表','Original table')],gaps.map(r=>E('tr',{},[E('td',{},N(r.date)),E('td',{},L('原表无数值','No numerical quote in source')),E('td',{},source(r.url,'原刊页','Source page'))])))]);
  migration.append(counts,gap,E('p',{},source(D.archive,'三亚市发展和改革委员会官方价格档案','Sanya DRC official price archive')),differences,archived,bananaDetails,links([['#hnprice','返回价格图与逐值原链接','Back to price charts and value links']]));
  methods.append(migration);
  const apply=(l=preferredLanguage())=>{for(const p of [jump,migration])for(const x of p.querySelectorAll('[data-profile-copy]'))x.hidden=l!=='both'&&x.dataset.profileCopy!==l;};
  watchLanguage(apply);apply();
}
