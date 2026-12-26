// Identifiable primary-source observations only. Quarters and months are separate, as are firms and actual sites.
const hk1='https://www1.hkexnews.hk/listedco/listconews/sehk/2021/0204/2021020400333.pdf#page=108';
const hk2='https://www1.hkexnews.hk/listedco/listconews/sehk/2024/0130/2024013000151.pdf#page=127';
const island='https://www.chinamoney.org.cn/dqs/cm-s-notice-query/fileDownLoad.do?contentId=3224042&mode=save&priority=0#page=11';
const pan='https://www.mdpi.com/2075-4450/17/2/195#:~:text=Descriptive%20characteristics%20of%20the%20experimental%20plots';
const panPDF='https://pmc.ncbi.nlm.nih.gov/articles/PMC12942340/pdf/#page=5';
const rules='https://dbba.sacinfo.org.cn/portal/download/4d7498806292ea60b57f4106cb76fc9882755886edf9fe0f616120d9f5671484';
const q3='https://www.agri.cn/sj/jcyj/202510/P020251024329471516815.pdf#page=36';
const nov='https://www.agri.cn/sj/jcyj/202512/P020251225341395981160.pdf#page=33';
const reclamation='https://nkj.moa.gov.cn/rzny/202512/t20251216_6479747.htm#:~:text=14279';
export default {
 urls:{hk1,hk2,island,pan,panPDF,rules,q3,nov,reclamation,std:'https://std.samr.gov.cn/db/search/stdDBDetailed?id=3E105B351375D83BE06397BE0A0A6C88'},
 corporate:[
 ['2017-12-31','3530.0','2130.5','60.4',hk1,'2021-02-04'],
 ['2018-12-31','3530.0','2088.0','59.2',hk1,'2021-02-04'],
 ['2019-12-31','3410.0','2050.0','60.1',hk1,'2021-02-04'],
 ['2020-06-30','3410.0','2620.0','76.8',hk1,'2021-02-04'],
 ['2020-12-31','3410.0','2069.2','60.6',hk2,'2024-01-30'],
 ['2021-12-31','3410.0','2040.5','60.0',hk2,'2024-01-30'],
 ['2022-12-31','3410.0','2029.6','59.5',hk2,'2024-01-30']],
 island:[['2021','341','10.20',null,"https://www.chinamoney.org.cn/dqs/cm-s-notice-query/fileDownLoad.do?contentId=3160957&mode=save&priority=0#page=11"],['2022','341','11.62'],['2023','333','11.71'],['2024','327','9.74'],['2024H1','333','1.95',null,"https://www.chinamoney.org.cn/dqs/cm-s-notice-query/fileDownLoad.do?contentId=3160957&mode=save&priority=0#page=11"],['2025-01–03','327','0.14']],
 plots:[
 ['I','RB','橡胶＋香蕉','Rubber + banana','2','(20 + 4) × 2','0–5','>55',null,null],
 ['II','RC','橡胶＋椰子','Rubber + coconut','8','(20 + 4) × 2','30–40','>50','1','3'],
 ['III','RCF','橡胶＋椰子＋五指毛桃','Rubber + coconut + Ficus hirta','7','(20 + 4) × 2','30–40','>65',null,null],
 ['IV','RF','橡胶＋五指毛桃','Rubber + Ficus hirta','9','(20 + 4) × 2','35–40','>50','2','3'],
 ['V','RG','橡胶＋牧草＋黑山羊','Rubber + grass + black goats','6','7 × 3','50–65','>55',null,null],
 ['VI','RK','橡胶＋魔芋','Rubber + konjac','10','7 × 3','65–75','>45','3','3'],
 ['VII','RA','橡胶＋益智','Rubber + Alpinia oxyphylla','10','7 × 3','78–85','>65','3','3'],
 ['VIII','RM','橡胶单作','Rubber monoculture','8','7 × 3','78–85','>55','1','3']],
 priceQuarter:['2025-07–09','16.02','+5.5%','2025-10-20',q3],
 priceMonth:['2025-11','15.9','+2.7%','2025-12-20',nov],
 oldPrice:['2025-11','14279','2025-12-16',reclamation],
 standard:[['胡椒','Pepper','2.0','2.0–2.8','1786–2500'],['槟榔','Arecanut','4.0','2.5–3.0','833–1000']]
};
