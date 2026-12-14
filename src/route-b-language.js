// Parent-site integration only. The independent B translator and model stay pure.
import {getLanguage,setLanguage,translateText} from '../route-b/src/i18n.js';
import {storedLanguage,saveLanguage,watchLanguage} from './display-language.js';
const pairs={
 '01 / QUESTION & EVIDENCE':['03 / 研究路线','03 / Research design'],
 '02 / COMPUTABLE VERTICAL SLICE':['01 / 组合实验','01 / Menu combinations'],
 '03 / CROSS-ACTIVITY INTERFACE TEST':['02 / 氮磷核算','02 / Nitrogen and phosphorus'],
 '04 / TRACEABLE METHODS':['04 / 可追溯方法','04 / Traceable methods'],
};
const storageNotice='数量是相同资源条件下的假设经营单元个数，不是海南抽样权重；改变数量会重算资源和产出。仅本页内存保存，不读写路线 A 的浏览器空间。';
const storagePair=['数量为同等资源条件下的假设经营单元个数，不是海南抽样权重。经营输入仅保留在本页内存；全局语言偏好在本地保存，不改写路线 A 的研究数据或方案。','Counts describe hypothetical operating units with identical resources, not Hainan sampling weights. Operating inputs stay in this page’s memory. The global language preference is saved locally without changing route A research data or plans.'];
for(const mode of ['zh','en','both'])pairs[translateText(storageNotice,mode)]=storagePair;
const originals=new WeakMap();let current=storedLanguage(getLanguage());
// A presentation layer for the integrated site. Leave the 17 identified B
// sources untouched; move live nodes rather than cloning controls or outputs.
const sheet=document.createElement('link');
sheet.rel='stylesheet';
sheet.href=new URL('../route-b-lab.css',import.meta.url).href;
document.head.append(sheet);

const labels=new Map();
function label(node,zh,en,both=zh+' / '+en){
 node.setAttribute('data-i18n-preserve','');
 labels.set(node,[zh,en,both]);
 return node;
}
function mountLaboratory(){
 const header=document.querySelector('header'),main=document.querySelector('#main');
 const title=header.querySelector('div'),nav=header.querySelector('nav');
 const intro=document.createElement('div'),brand=document.createElement('a');
 brand.className='lab-brand';brand.href='../index.html';
 const icon=document.createElement('img');
 icon.src='../icon.svg';icon.alt='';icon.width=37;icon.height=37;
 const name=document.createElement('strong');name.textContent='FarmSystem';
 brand.append(icon,name,label(document.createElement('span'),'农业系统设计','Farm system design'));
 header.prepend(brand);
 intro.className='lab-intro';
 intro.append(title,main.querySelector('.notice'));
 main.prepend(intro);
 label(title.querySelector('h1'),'海南经营菜单实验室','Hainan menu laboratory');
 label(title.querySelector('p'),'从经营菜单到区域可达性','From operating menus to regional attainability');
 label(document.querySelector('#language option[value="both"]'),'双语','Bilingual','中 / EN');
 const lab=document.querySelector('#lab'),np=document.querySelector('#np');
 const research=document.querySelector('#research');
 research.before(lab,np);
 const links=[
  [lab,'组合实验','Combinations'],[np,'氮磷核算','N/P balance'],
  [research,'研究路线','Research'],[document.querySelector('#sources'),'原文依据','Sources']
 ];
 for(const [section,zh,en] of links){
  const link=nav.querySelector('a[href="#'+section.id+'"]');
  nav.append(label(link,zh,en));
 }
 const anchors=Array.from(nav.querySelectorAll('a'));
 function markLocation(){
  const active=links.filter(([section])=>section.getBoundingClientRect().top<=innerHeight*.23).length-1;
  anchors.forEach((link,i)=>{
   if(i===Math.max(0,active))link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
  });
 }
 let pending=false;
 function track(){
  if(!pending)requestAnimationFrame(()=>{markLocation();pending=false;});
  pending=true;
 }
 addEventListener('scroll',track,{passive:true});
 addEventListener('resize',track);
 sheet.addEventListener('load',track);
 markLocation();
 // Preserve the original lab buttons, form controls, ARIA regions and handlers.
 const jump=label(document.createElement('a'),'查看结果 ↓','See results ↓');
 jump.href='#status';jump.className='lab-jump';
 lab.querySelector('.section-head').append(jump);
 const jumpBack=label(document.createElement('a'),'返回输入 ↑','Edit inputs ↑');
 jumpBack.href='#lab';jumpBack.className='lab-jump';
 lab.querySelector('.lab-layout').after(jumpBack);
}
mountLaboratory();
function displayHeadings(){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode;if(node.parentElement.closest('script,style,textarea,pre,code,[data-i18n-preserve]'))continue;
  const value=originals.get(node)||pairs[node.nodeValue.trim()];if(!value)continue;originals.set(node,value);
  const rendered=current==='en'?value[1]:current==='both'?value.join(' / '):value[0];if(node.nodeValue!==rendered)node.nodeValue=rendered;
 }
}
function apply(mode){
 current=mode;setLanguage(mode,document);document.body.dataset.language=mode;
 for(const [node,[zh,en,both]] of labels)node.textContent=mode==='en'?en:mode==='both'?both:zh;
 displayHeadings();
}
document.querySelector('#language')?.addEventListener('change',event=>{apply(event.target.value);saveLanguage(event.target.value);});
watchLanguage(apply);
apply(storedLanguage(getLanguage()));
new MutationObserver(displayHeadings).observe(document.body,{subtree:true,childList:true,characterData:true});
