import {SCHEMA} from './model.js';
export const PAPER='https://doi.org/10.1007/s13593-026-01097-8';
export const REPOSITORY='https://git.wur.nl/jeroen.groot/farmsteps.package';
export const METRICS=[
 {id:'grossMargin',name:{zh:'毛利',en:'Gross margin'},unit:'USD',timing:'harvest',direction:'max'},
 {id:'water',name:{zh:'灌溉用水',en:'Irrigation water'},unit:'m³',timing:'duration',direction:'min'},
 {id:'labour',name:{zh:'劳动',en:'Labour'},unit:'h',timing:'duration',direction:null},
 {id:'pesticide',name:{zh:'农药有效成分',en:'Pesticide active ingredient'},unit:'kg AI',timing:'duration',direction:'min'}
];
const names=[['wheat','冬小麦','Winter wheat','10-15','06-01',7.5,296,160,1229,3.41],['maize','夏玉米','Summer maize','06-10','10-01',8.3,166,87,1370,3.24],['springMaize','春玉米','Spring maize','05-20','10-01',9,210,131,1259,3.94],['peanut','花生','Peanut','04-15','08-25',3.8,174,1004,2077,2.47],['sunflower','向日葵','Sunflower','02-25','07-01',4.2,86,60,1813,.65],['potato','马铃薯','Potato','03-05','06-20',32.9,345,280,3448,3.68],['sweetPotato','甘薯','Sweet potato','04-12','09-30',29.8,138,165,4160,1.64],['garlic','大蒜','Garlic','10-05','06-03',20.6,312,1185,5535,2.43]];
export const publishedActivities=()=>names.map(([id,zh,en,start,end,yieldT,mm,labour,grossMargin,pesticide],i)=>({id,name:{zh,en},kind:'crop',resource:'cropland',unit:'ha',pattern:'seasonal',calendar:{start,end},yield:yieldT,minRepeatYears:i>2?1.5:0,maxPerYear:i>2?.5:1,forbiddenAfter:[],metrics:{grossMargin,water:mm*10,labour,pesticide},source:'Liang et al. 2026, Table 1 and Supplementary Table S1; disallowed-successor matrix not transcribed'}));
export function literatureExample(){return {schema:SCHEMA,name:{zh:'文献系数示例 · 2 地块 × 2 年',en:'Published coefficients · 2 plots × 2 years'},provenance:{type:'illustrative',source:PAPER,notes:'Eight activity coefficients from Table 1 / S1; plot quantities, restrictions and dates below are an illustrative configuration, not the 23 ha paper case or its 213679 plans.'},planning:{start:'2027-10-01',years:2,candidateLimit:10000,sequenceLimit:1000,maxFallowDays:366},referenceAreaHa:2,metrics:structuredClone(METRICS),activities:publishedActivities(),plots:[{id:'P1',name:{zh:'示范地块 1',en:'Illustrative plot 1'},resource:'cropland',unit:'ha',quantity:1,activityIds:['wheat','maize','sunflower','sweetPotato'],baseline:['wheat','maize'],fixed:false,history:[]},{id:'P2',name:{zh:'固定麦玉地块',en:'Fixed wheat–maize plot'},resource:'cropland',unit:'ha',quantity:1,activityIds:['wheat','maize'],baseline:['wheat','maize'],fixed:true,history:[]}],capacities:{water:Array(12).fill(null),labour:Array(12).fill(null)},constraints:[]};}
export const EXTENSIONS={
 orchard:{zh:'果园',en:'Orchard',resource:'orchard',unit:'ha',quantity:.6,metrics:{grossMargin:3200,water:3000,labour:220,pesticide:2}},
 livestock:{zh:'家禽',en:'Poultry',resource:'housing',unit:'head',quantity:100,metrics:{grossMargin:6,water:1.5,labour:2,pesticide:0}},
 aquaculture:{zh:'鱼塘',en:'Fish pond',resource:'pond',unit:'ha',quantity:.4,metrics:{grossMargin:4000,water:7000,labour:350,pesticide:0}}
};
export function addActivity(project,kind){const p=structuredClone(project),e=EXTENSIONS[kind];if(!e)throw Error('activities');if(p.metrics.some(m=>e.metrics[m.id]===undefined)){const error=new Error('coefficient');error.code='coefficient';throw error;}let n=1;while(p.activities.some(a=>a.id===kind+n))n++;const id=kind+n;
 p.activities.push({id,name:{zh:e.zh+' '+n,en:e.en+' '+n},kind,resource:e.resource,unit:e.unit,pattern:'continuous',minRepeatYears:0,maxPerYear:1,forbiddenAfter:[],metrics:Object.fromEntries(p.metrics.map(m=>[m.id,e.metrics[m.id]??0])),source:'Synthetic annual coefficients: constant stock / mature production, not observed or calibrated. Gross margin already includes declared external input costs; no additional internal-transfer credit.'});
 p.plots.push({id:'unit_'+id,name:{zh:e.zh+'单元 '+n,en:e.en+' unit '+n},resource:e.resource,unit:e.unit,quantity:e.quantity,activityIds:[id],baseline:[id],fixed:true,history:[]});if(e.unit==='ha')p.referenceAreaHa+=e.quantity;
 return p;
}
export function mixedExample(){let p=literatureExample();for(const kind of Object.keys(EXTENSIONS))p=addActivity(p,kind);p.name={zh:'种植—果园—家禽—鱼塘 · 扩展示范',en:'Crops, orchard, poultry and fish · extension demo'};p.provenance={type:'mixed-demonstration',source:PAPER,notes:'Published crop coefficients plus explicitly synthetic constant-stock activity coefficients. Not a calibrated Hainan mixed farm.'};p.capacities.water=Array(12).fill(1600);p.capacities.labour=Array(12).fill(250);return p;}
