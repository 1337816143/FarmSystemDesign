const anchored=(url,text)=>url+'#:~:text='+encodeURIComponent(text);
const earlier='https://www.hainanfp.com/xinwen/2025/show-11587.html';
const hnd='https://news.hndaily.cn/html/2025-09/24/content_58467_18915562.htm';
const reprint='https://nyncw.sh.gov.cn/xyyw/20250925/404fe17fae544d039639af13efb8ccf5.html';
const sanya='https://www.sanya.gov.cn/sanyasite/syyw/202612/0a6330d16e044b70b0e62db588ea4a44.shtml';
const yad='https://www.sanyarb.com.cn/sanyazonghe/2026/09/12/detail_20260912516850.html';
const yadGov='https://agri.hainan.gov.cn/hnsnyt/gzny/mtjj/202609/t20260914_4146372.html';
export default Object.freeze({
  townYearMetricFactors:[
    [10000,10000,100000000], [10000,10000,100000000], [10000,null,null],
    [1,1,100000000], [1,1,10000], [1,null,null], [1,null,null], [1,null,null]
  ],
  thirdPartyDate:'2025-09-24', interviewDate:'2025-09-23',
  townDifferentReport:[
    [['菠萝','Pineapple'],'3.6','约2.5',anchored(reprint,'3.6万亩'),anchored(reprint,'约2.5亿元')],
    [['香蕉','Banana'],'3.4','约2',anchored(reprint,'3.4万亩'),anchored(reprint,'约2亿元')]
  ],
  singleGrower:[
    ['30','亩（经营者所种）','mu planted by the grower',anchored(reprint,'30亩凤梨')],
    ['约7000','斤/亩（受访者所报产量）','jin per mu (grower-reported yield)',anchored(reprint,'亩产约7000斤')],
    ['2.8','元/斤（受访者所报均价）','CNY per jin (grower-reported average price)',anchored(reprint,'均价2.8元/斤')],
    ['近60','万元（受访者所报销售额）','ten thousand CNY (grower-reported sales)',anchored(reprint,'销售额近60万元')]
  ],
  a:{
    earlier:anchored(earlier,'十月田镇全年累计菠萝种植3.5万亩'),
    originalPaper:anchored(hnd,'年产值约2.5亿元'),
    verifiedReport:anchored(reprint,'年产值约2.5亿元'),
    grower:anchored(reprint,'30亩凤梨'),
    gingerPlant:anchored(sanya,'当月底移栽进橡胶林'),
    gingerArea:anchored(sanya,'林下30亩示范地'),
    gingerObservation:anchored(sanya,'一垄垄姜苗在树荫下绿得整齐'),
    gingerGovAdditional:'https://ny.sanya.gov.cn/nyjsite/gzdt/202611/21b9d73ebedb41a4bd2e0510ea1c8406.shtml',
    yam:anchored(yad,'茁壮生长的紫山药'),
    yamGov:anchored(yadGov,'槟榔林下紫山药套作技术')
  }
});
