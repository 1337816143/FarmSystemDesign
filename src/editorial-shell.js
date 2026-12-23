import {NAV_SECTIONS,bilingual,projectAction} from './workbench-shell.js';

const PATHS=[
 {id:'atlas',page:'atlas',labels:['海南图谱','Hainan atlas'],pages:['atlas','evidence','data']},
 {id:'case',page:'overview',labels:['案例农场','Case farm'],pages:['overview','resources','analysis','twin']},
 {id:'plan',page:'planner',labels:['方案实验','Scenario lab'],pages:['planner','experiments','feedback']},
 {id:'models',page:'farmsteps',labels:['模型工具','Models'],pages:['farmsteps','farmdesign']},
 {id:'research',page:'research',labels:['研究路线','Research'],pages:['research','guide']}
];
const leftArrow='<span aria-hidden="true">↗</span>';
const profileLabel = ['海南农业结构','Hainan agricultural profile'];
const profileHref = language => './hainan-agriculture/?lang=' + language;

export function editorialHeader({page,pages,language,open,version,icon}){
 const t=pair=>bilingual(pair,language), activeGroup=PATHS.find(path=>path.pages.includes(page));
 const activeProject=projectAction(page), label=t(activeProject.label);
 const catalog=NAV_SECTIONS.map(({id,labels,pages:routes},i)=>`<section class="fdx-nav-group" data-nav-group="${id}">
   <h2 class="fdx-nav-label"><span aria-hidden="true">0${i+1}</span> ${t(labels)}</h2>
   <div class="fdx-nav-panel">${routes.map(route=>{const [glyph,zh,en]=pages[route];return `<button type="button" data-nav="${route}" ${page===route?'aria-current="page"':''}>${icon(glyph)} <span>${t([zh,en])}</span></button>`;}).join('')}
   ${id==='atlas'?`<a class="fdx-directory-link" href="${profileHref(language)}">${t(profileLabel)} ${leftArrow}</a>`:''}
   ${id==='reference'?`<a class="fdx-directory-link" href="./route-b/index.html?lang=${language}" target="_blank" rel="noopener">${t(['海南菜单实验室 B','Hainan menu laboratory B'])} ${leftArrow}</a><a class="fdx-directory-link" href="./offline.html" target="_blank" rel="noopener">${t(['完整离线包','Complete offline bundle'])} ${leftArrow}</a>`:''}</div></section>`).join('');
 return `<header class="fdx-header" data-i18n-skip>
  <div class="fdx-masthead">
   <a class="fdx-brand" href="#atlas" data-workspace="atlas"><img src="./icon.svg" alt=""><div><strong>FarmSystem</strong><span>${t(['农业系统设计','Farm system design'])}</span></div></a>
   <div class="fdx-tools">
    <button type="button" class="top-version" data-action="version" aria-label="${t(['查看版本','View version'])}">v${version}</button>
    <div class="language-switch" role="group" aria-label="${t(['显示语言','Display language'])}">
     <button type="button" data-language="zh" aria-label="中文" aria-pressed="${language==='zh'}">中</button><button type="button" data-language="en" aria-label="English" aria-pressed="${language==='en'}">EN</button><button type="button" data-language="both" aria-label="Bilingual / 中英双语" aria-pressed="${language==='both'}">中/EN</button>
    </div>
    <button type="button" class="top-export" data-action="export-bundle" data-project-export="${activeProject.handler}" aria-label="${label}" title="${label}">${icon('download')}<span>${t(['导出','Export'])}</span></button>
   </div>
  </div>
  <div class="fdx-pathbar">
   <div class="fdx-pathways" role="group" aria-label="${t(['工作区快捷入口','Workspace shortcuts'])}">${PATHS.map(path=>`<button type="button" data-workspace="${path.page}" ${path===activeGroup?'aria-current="location"':''}>${t(path.labels)}</button>`).join('')}</div>
   <button type="button" class="fdx-catalog-toggle mobile-toggle" data-action="menu" aria-controls="fdx-directory" aria-expanded="${open}" aria-label="${t(['全部工具','All tools'])}">${icon('menu')}<span>${t(['全部工具','All tools'])}</span></button>
  </div>
  <div class="fdx-nav-drawer" id="fdx-directory" ${open?'':'hidden'}><nav class="fdx-nav" aria-label="${t(['全部工作区','All workspaces'])}">${catalog}</nav></div>
  </header>`;
}

export function editorialHome({language,icon}){
 const t=pair=>bilingual(pair,language);
 return `<section class="fdx-hero" data-i18n-skip>
  <div class="fdx-hero-copy">
   <span class="fdx-eyebrow"><span class="fdx-eyebrow-dot"></span>${t(['海南 · 农业系统','HAINAN / FARM SYSTEMS'])}</span>
   <h1>${t(['海南农业图谱','Hainan Agricultural Atlas'])}</h1>
   <p class="fdx-hero-summary">${language!=='en'?'<span lang="zh-CN">看海南的影像、土地覆盖、土壤和气候，再到农场比较方案。</span>':''}${language!=='zh'?'<span lang="en">Explore Hainan’s imagery, land cover, soils and climate, then compare plans at farm scale.</span>':''}</p>
   <div class="fdx-hero-actions"><button type="button" class="primary" data-nav="planner">${t(['设计与优化方案','Design and optimize'])} ${icon('arrow')}</button><button type="button" data-nav="resources">${t(['查看案例农场','Explore a case farm'])}</button><a class="fdx-profile-link" href="${profileHref(language)}">${t(profileLabel)} ${leftArrow}</a></div>
  </div>
  <aside class="fdx-hero-meta" aria-label="${t(['区域与案例边界','Scope of map and cases'])}">
   <p class="fdx-meta-index">01 / HAINAN</p><strong>${t(['区域资料 / 农场情景','Regional data / Farm scenarios'])}</strong><p>${t(['公开图层用于了解区域。农场案例为演示，不从地图推断地块权属或实测条件。','Public layers describe the region. Farm cases are illustrative; the map does not establish land rights or field observations.'])}</p>
  </aside>
 </section>`;
}
