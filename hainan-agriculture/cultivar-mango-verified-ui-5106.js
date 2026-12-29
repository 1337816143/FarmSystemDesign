/* Three source classes travel independently even when displayed on one source-backed page. */
export function mountStage5106(D,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods}){
 const L=x=>E('span',{},lang(x[0],x[1]));
 const S=x=>E('span',{class:'hn-sole-value'},String(x));
 const n=(z,en)=>label(z,en,'hn-subnotes');
 const rows=k=>D.filter(x=>x.kind===k).map(x=>E('tr',{'data-h5106-original':x.id},[
   E('th',{scope:'row'},L(x.region)),E('td',{},L(x.crop)),E('td',{},L(x.labelOverride)),
   E('td',{},E('span',{title:x.sourceLocator,'data-h5106-raw':x.raw},valLink(x.url,x.rawDisplay??x.raw))),
   E('td',{},L(x.unitLabel)),E('td',{},S(x.published)),E('td',{},L(x.basis))
 ]));
 const heads=[['品种或地点','Cultivar or location'],['作物','Crop'],['原指标','Original measure'],['原值','Source value'],['原单位','Original unit'],['证书或公开日期','Certificate or publication date'],['适用范围','Scope']];
 const c=agTab('椰子和槟榔：品种原证与生产阶段','Coconut and areca: cultivar evidence and production stages','h5106-named-cultivar-stages',
  '品种证书和机构公开资料。记录定植后的开花结果、达到盛产的界限及原报产果，不是某年海南树龄、初采日期或阶段比例。',
  'Cultivar certificates and institute publications. These report flowering/fruiting, full-bearing thresholds and stated fruit counts. They are not current stand ages, first harvest dates or provincial stage shares.');
 c.append(sourceTable(heads,rows('cultivar')),links([['#h5106-stage-and-cultivar-sources','原证和统计口径','Original evidence and definitions']]));
 hosts.get('stage').append(c);
 const m=agTab('两个芒果园的台农一号树龄','Tainong mango ages in two local orchards','h5106-two-mango-case-ages',
  '国家知识产权局公开专利的两个地方实施例，只用试验园原报树龄。公开日期不等于试验开展日期。未据此推算全县或全省分期。',
  'Two place-specific cases in a published CNIPA application. Only the stated orchard ages are recorded. Publication is not the date of the trial, and the cases do not establish local or provincial stage shares.');
 m.append(E('p',{class:'hn-subnotes'},[...lang('两果园均以年度为生产周期；原株行距','Both orchards report one production cycle annually. Original spacing'),' ',S('4 × 5 m')]),
  sourceTable(heads,rows('local')),links([['#h5106-stage-and-cultivar-sources','原实施例位置和口径','Original case locations and scope']]));
 hosts.get('stage').append(m);
 const urls=new Map();
 for(const x of D){
  const name=x.kind==='local'?['专利实施例原印','Original patent case page']:x.crop[0]==='椰子'?[x.region[0]+'品种证书',x.region[1]+' cultivar certificate']:x.release==='2012-08-24'?['槟榔初审原网页','Original areca preliminary review']:['槟榔品种官方说明','Official areca cultivar description'];
  if(!urls.has(x.url))urls.set(x.url,name);
 }
 methods.append(E('section',{id:'h5106-stage-and-cultivar-sources',class:'hn-plate'},[
  heading('h3','品种阶段与地方果园：原始证据','Original sources: cultivar stages and local orchards'),
  n('证书与机构说明的年限、试验折亩与平均每株不同口径；下限和阈值保原值，不当测量年。槟榔相关资料的鲜果与未说明鲜干分开。','Certificates and cultivar notices distinguish time thresholds, reported conversions per mu and means per tree. Bounds are not measured dates. Fresh fruit and unspecified product form are separate for areca.'),
  n('专利原标两个地点和树龄，不给调查日或组样本数；申请文本的作业效果、价格和产量不进入数据库。新丹村两处“市／县”表述保留在原例，展示按实际同村。','The application identifies two orchards and their ages, not observation dates or group sample sizes. Its effects, prices and yields are not imported. The application alternates its administrative wording for Ledong, so the display uses the documented village.'),
  links([...urls].map(([u,x])=>[u,...x]).concat([['#h5106-named-cultivar-stages','回品种阶段','Return to cultivar stages'],['#h5106-two-mango-case-ages','回地方果园','Return to local orchards']]))
 ]));
}
