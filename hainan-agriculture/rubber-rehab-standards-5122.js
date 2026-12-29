/* Selected technical rules, not observed data. No source tables are reproduced. */
export const rehabRulesLayer = {
  id:'h5122-rubber-rehab-rules',
  sources:'h5122-rubber-rehab-sources',
  classification:'method-reference-not-observed',
  permitsNumericWorkbenchSeries:false,
};
const pdf723='https://dbba.sacinfo.org.cn/portal/download/a4e63d31327afe604e29fef68e4e2eef30e68b5bf7ff06720ad9749b3755a211';
const pdf564='https://amr.hainan.gov.cn/zw/tztg/202112/P020211215423565543445.pdf';
const cat723='https://dbba.sacinfo.org.cn/stdDetail/a4e63d31327afe604e29fef68e4e2eef30e68b5bf7ff06720ad9749b3755a211';
const cat564='https://std.samr.gov.cn/db/search/stdDBDetailedCNF?id=D7B674CDFEBDA05AE05397BE0A0A8835';
const pdf716='https://dbba.sacinfo.org.cn/portal/download/4d7498806292ea60b57f4106cb76fc9882755886edf9fe0f616120d9f5671484';
export function mountRehabRules5122({E,lang,label,heading,links,agTab,valLink,hosts,methods}){
  const {id,sources,classification}=rehabRulesLayer;
  const bi=(z,e)=>E('span',{},lang(z,e));
  const standard=(value)=>E('span',{class:'hn-sole-value'},value);
  const linked=(p,value)=>valLink(p,value);
  const item=(key,z,e,parts,source)=>{
    const node=E('div',{class:'hn-subnotes','data-h5122-rule':key,'data-h5122-class':classification},[
      E('p',{},E('strong',{},bi(z,e))),E('p',{},parts),
      links([[source,'查看对应正式条款','Read the exact published clause',{target:'_blank',rel:'noopener noreferrer'}]])
    ]);
    return node;
  };
  const notice=[
    '这两份海南地方推荐性标准用于核对地块设计和改培条件。这里没有海南实测树龄、开割面积、开割率或验证的增产。规范中的条件、改培目标与生产观测分开，不进入统一工作台的观测图和统计。',
    'Use these recommended Hainan standards to check plot designs and rehabilitation criteria. This panel contains no observed ages, tapped area, actual tapping rates or verified yield gains. Criteria and design targets are excluded from the workbench’s observed charts and statistics.'
  ];
  const card=agTab('橡胶林怎么分类改培：标准参考','Rubber stand rehabilitation: standards reference',id,...notice);
  card.dataset.h5122Type=classification;
  const a=E('div',{'data-h5122-standard':'723'},[
    E('h3',{},[standard('DB46/T 723—2025'),' ',bi('以固碳为主的改培','Carbon-focused rehabilitation')]),
    E('p',{},bi('适用于以提高固碳能力为主的橡胶人工林。维持橡胶产量和质量是设计原则，需按现场情况核验。','For rubber plantations where enhancing carbon sequestration is the primary objective. Maintaining rubber yield and quality is a design principle that must be checked in the field.')),
    item('planting-design','两种橡胶株行配置','Two rubber planting geometries',
       [bi('常规株距 × 行距：','Conventional in-row × row spacing: '),linked(pdf723+'#page=6','3 m × 7 m'),E('br'),
        bi('宽窄行株距 × 窄行 × 宽行：','Alternating in-row × narrow × wide spacing: '),linked(pdf723+'#page=6','2 m × 4 m × 20 m')],
       pdf723+'#page=6'),
    item('canopy-threshold','常规行：先测郁闭度','Conventional rows: check canopy closure first',
       [bi('分界：','Cutoff: '),linked(pdf723+'#page=6','0.6'),
        bi('。低于分界，候选例有咖啡和香蕉，也含益智等；达到分界及以上，标准列出益智、斑兰叶和紫花苜蓿等草本。',' . Below it, examples include coffee, banana and Alpinia. At or above it, the examples include Alpinia, pandan and alfalfa.'),
        E('br'),bi('这里的郁闭度是林冠条件，不换算树龄或光照。宽窄行另看冠下与冠外，不搬用常规行这条界限。','This is a canopy criterion, not age or understorey light. For alternating rows, use the separate under-canopy and outside-canopy guidance.')],
       pdf723+'#page=6'),
    item('sector-width','混交带从行中心量','Measure the intercropping strip from the row centre',
       [bi('常规橡胶行中心向两侧各','Conventional rubber rows: either side of centre by '),linked(pdf723+'#page=7','2 m'),
        bi('；宽行中心向两侧各',' ; wide rows: either side of centre by '),linked(pdf723+'#page=8','8 m'),
        bi('。密度及乔木布置看各自原表与附图。',' . See the corresponding official tables and diagrams for planting density and tree positioning.')],
       pdf723+'#page=8')
  ]);
  const b=E('div',{'data-h5122-standard':'564'},[
    E('h3',{},[standard('DB46/T 564—2021'),' ',bi('橡胶林改培技术规程','Rubber stand rehabilitation guidance')]),
    item('untapped-replacement','低生长、未达开割标准的林分','Low-growth stands below the opening standard',
       [bi('更换树种或品种的一类对象，同时满足树龄','One replacement category combines a stand age of '),linked(pdf564+'#page=5','≥ 8'),' ',bi('年且仍未达开割标准、保存率',' years without reaching the opening standard and a survival rate of '),linked(pdf564+'#page=5','< 75%'),bi('。这是改培条件，不是通用开割年龄。',' . This is a rehabilitation criterion, not a general age to begin tapping.')],
       pdf564+'#page=5'),
    item('opened-replacement','已经开割的低效林','Low-performing stands already opened',
       [bi('更换对象：产胶潜力','Replacement criterion: rubber yield potential '),linked(pdf564+'#page=5','< 900 kg/ha'),' ',bi('，或可割株数',' or eligible trees '),linked(pdf564+'#page=5','< 240'),' ',bi('株/公顷。两个条件为“或”；潜力不可当已实现产量。',' trees/ha. Either condition can apply. Yield potential is not observed output.')],
       pdf564+'#page=5'),
    item('young-replacement','适地但部分受损的幼树补换植','Infill planting for suitably sited young stands with damage',
       [bi('原适用条件包含树龄','The original criteria include age '),linked(pdf564+'#page=5','≤ 3'),' ',bi('年且保存率',' years and survival of '),linked(pdf564+'#page=5','≥ 75%'),bi('，同时须核对适地和生长不良等原条件。',' . Also check original site suitability, damage and growth conditions.')],
       pdf564+'#page=5'),
    item('eligible-targets','改培目标不等于实割比例','Rehabilitation targets are not actual tapping rates',
       [bi('附录列的是开割胶园改培后的预期可割率。按两组市县，改造培育型／提质培优型分别为','The annex gives projected eligible-tree rates for already-opened stands after rehabilitation. Its two locality groups have targets, by rehabilitation type, of '),
        linked(pdf564+'#page=8','60% / 70%'),' ',bi('和','and '),linked(pdf564+'#page=8','65% / 70%'),
        bi('。这不是市县已达到的比例；现场档案另记实际开割率。',' . These are not achieved rates. The survey form separately tracks actual tapping.')],
       pdf564+'#page=8')
  ]);
  card.append(a,b,links([['#'+sources,'正式来源及使用边界','Sources and interpretation'],['#hn-data-workbench','返回图表工作台','Return to chart workbench']]));
  hosts.get('stage').append(card);
  const notes=E('section',{class:'hn-plate',id:sources,'data-h5122-type':classification},[
    heading('h3','橡胶林改培标准：来源和字段','Rubber stand rehabilitation: sources and fields'),
    label(...notice,'hn-subnotes'),
    E('p',{},[
      standard('DB46/T 723—2025'),' ',E('time',{datetime:'2026-01-31',class:'hn-sole-value'},'2026-01-31'),' ',bi('施行；','effective; '),
      standard('DB46/T 564—2021'),' ',E('time',{datetime:'2022-01-15',class:'hn-sole-value'},'2022-01-15'),' ',bi('施行。','effective.')
    ]),
    label('调查表列出小班面积、品种、树围、存树率、实际开割率和年产胶量等字段，原表没有填报值。用这些字段核实地块，不能用预期可割率替填实际开割率。','The blank survey form lists parcel area, variety, girth, survival, actual tapping rate and annual yield. It has no completed records; keep expected eligibility and actual tapping separate.','hn-subnotes'),
    label('槟榔与胡椒间作另有专用规程。既有站内株行距继续保留；这里仅提供正式规程入口。','Areca–pepper intercropping has separate guidance. Existing spacing records are unchanged; the link below is for reference.','hn-subnotes'),
    links([[cat723,'固碳改培正式目录','Official carbon-focused standard record',{target:'_blank',rel:'noopener noreferrer'}],
           [pdf723+'#page=6','固碳改培标准印2','Carbon-focused standard, printed p. 2',{target:'_blank',rel:'noopener noreferrer'}],
           [cat564,'改培规程正式目录','Official rubber rehabilitation record',{target:'_blank',rel:'noopener noreferrer'}],
           [pdf564+'#page=9','胶园调查空表原页','Original blank rubber survey form',{target:'_blank',rel:'noopener noreferrer'}],
           [pdf716+'#page=7','槟榔与胡椒正式规程','Official areca–pepper guidance',{target:'_blank',rel:'noopener noreferrer'}],
           ['#'+id,'返回标准参考卡','Return to standards guide']])
  ]);
  methods.append(notes);
}
