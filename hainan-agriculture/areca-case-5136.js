// Values personally checked against the signed, publicly posted implementation draft, PDF p. 1.
const src='https://img6.nongjiao.com/root-project/file/20261116/aa675fb6-b7e3-4480-bc27-6e5a6e927a58.pdf#page=1',listing='https://www.nongjiao.com/auction/detail-17405#:~:text=4302',id='donglu-areca-lychee-edges';
export const datasets5136={[id]:['文昌东路 · 荔枝基地边缘槟榔投产情况','Donglu, Wenchang · productive areca along lychee orchards']};
export const coverage5136=[{file:'hainan-agriculture/areca-case-5136.js',family:['文昌东路经营点的槟榔树','Areca in the Donglu farm enterprise'],state:['初盘株数与种植年；不推算海南面积','Preliminary palm counts and planting years; no provincial area inferred']}];
const source=['海南农垦东路农场公司，公开承包实施方案第一页','Donglu Farm, public management-contract plan, page one'],geo=['文昌东路农场','Donglu Farm, Wenchang'];
const rows=[
 ['total',['初盘总株数','All palms in the inventory'],'stocks',['株','palms'],4302,src],
 ['producing',['已投产','Producing'],'stocks',['株','palms'],1360,src],
 ['nonproducing',['未投产','Not in production'],'stocks',['株','palms'],2942,src],
 ['producing-share',['已投产占比','Producing share'],'share',['%','%'],31.61,src],
 ['nonproducing-share',['未投产占比','Non-producing share'],'share',['%','%'],68.39,src],
 ['area',['该标的所列面积（约）','Listing area (approx.)'],'area',['亩','mu'],39,listing]];
const yr=[2014,2016,2020];
export const facts5136=()=>rows.map(([k,metric,t,unit,raw])=>[id,{id:'donglu-case-'+k,crop:['槟榔','Areca palm'],region:geo,level:'单一经营项目',start:'2026',frequency:'一次项目盘点',metric:'donglu-'+k,labelOverride:metric,basis:metric,raw,unit:unit[0],unitLabel:unit,url:k==='area'?listing:src,source:k==='area'?['农村产权挂牌公告：标的概况','Rural property listing: lot details']:source,grade:'荔枝基地边缘树株',release:'Donglu 17405',evidence:'经营项目公开初盘',note:'按株计；各批种植年份未与投产状态逐株交叉。'}]);
export function mount5136({E,lang,agTab,hosts,methods,valLink,sourceTable,watchLanguage,preferredLanguage}){
 const tr=(z,e)=>E('span',{},lang(z,e)),T=(a)=>E('td',{},a),R=(...x)=>E('tr',{},x),title=['省内经营点：文昌东路槟榔投产结构','A local holding: production stage of Donglu areca'];
 const box=agTab(...title,'donglu-areca-stage','调查对象为四个荔枝基地边缘的槟榔。','The inventory covers areca palms along four lychee sites.');
 const bar=E('div',{class:'h136-donglu-share',style:'display:flex;height:.8rem;overflow:hidden;border-radius:.45rem;margin:.7rem 0;max-width:48rem'},[E('span',{style:'width:31.61%;background:#226555','aria-hidden':true}),E('span',{style:'width:68.39%;background:#d6b678','aria-hidden':true})]);
 const stock=sourceTable([['投产状态','Status'],['初盘株数','Palms counted'],['占本标的株数','Share of this holding']],[[1,3],[2,4],[0,-1]].map(([a,b])=>R(T(tr(...rows[a][1])),T(valLink(src,rows[a][4].toLocaleString('en-US'))),T(b<0?E('span',{},'—'):valLink(src,rows[b][4]+'%')))));
 box.append(bar,stock,E('p',{},[tr('定植年份','Planting years'),': ',...yr.flatMap((y,i)=>[i?' · ':'',valLink(src,String(y))]),' · ',tr('标的面积约','Approximate listing area'),' ',valLink(listing,'39'),' ',tr('亩','mu')]),E('p',{class:'hn-subnotes'},lang('同一公司的一个承包项目，按株计。没有逐株年份和投产状态的对照；未投产不等于幼树。签约双方最终复点的名册未公开。','One management contract and a preliminary count of palms. Planting year is not cross-tabulated with production status. A non-producing palm need not be young. The final jointly signed stocktake is not public.')));
 const ref=E('section',{id:'donglu-areca-source',class:'hn-plate'},[E('h3',{},lang('东路项目的原始盘点','Original Donglu inventory')),E('p',{},[E('a',{href:src,target:'_blank',rel:'noopener noreferrer'},lang('公司盖章草稿：第1页','Stamped company draft: page one')),' · ',E('a',{href:listing,target:'_blank',rel:'noopener noreferrer'},lang('产权交易公告及标的概况','Public listing and property description'))]),E('p',{},lang('基地为东路二队回收、二队桂花香、四队、二十队。桂花香为荔枝基地名称。公告未列槟榔品种，不代表全村或全省的树龄结构。','Sites are the reclaimed orchard and Guihuaxiang orchard of Team 2, plus the orchards of Teams 4 and 20. Guihuaxiang refers to lychee, not an areca cultivar. The figures do not represent the village or province.'))]);box.append(E('a',{href:'#donglu-areca-source'},lang('盘点范围和原件','Inventory scope and original documents')));hosts.get('stage').prepend(box);methods.append(ref);function sync(m=preferredLanguage()){for(const d of [box,ref])for(const e of d.querySelectorAll('[data-profile-copy]'))e.hidden=m!=='both'&&e.dataset.profileCopy!==m;}sync();watchLanguage(sync);
}
