// Navigation and project ownership are explicit; a geographic view does not
// choose a simulation engine or change its decision boundary.
export const NAV_SECTIONS = [
  { id:'atlas', labels:['地图与证据','Maps & evidence'], pages:['atlas','evidence','data','research'] },
  { id:'farm', labels:['农场与案例村','Farms & villages'], pages:['overview','resources','analysis','planner','experiments','twin','feedback'] },
  { id:'models', labels:['专用模型','Model labs'], pages:['farmsteps','farmdesign'] },
  { id:'reference', labels:['研究与工具','Reference & tools'], pages:['guide'] },
];

const PROJECTS = {
  farmsteps: { label:['导出 FarmSTEPS 项目','Export FarmSTEPS project'], handler:'farmsteps' },
  farmdesign: { label:['导出 FarmDESIGN 项目','Export FarmDESIGN project'], handler:'farmdesign' },
  twin: { label:['导出案例村项目','Export village project'], handler:'twin' },
};
const CASE_PROJECT = { label:['导出案例区项目','Export case workbench project'], handler:'case' };
export function projectAction(page) {
  return Object.hasOwn(PROJECTS,page) ? PROJECTS[page] : CASE_PROJECT;
}

// These mounted modules own their own inputs and workers. Resolving the
// legacy case-data bootstrap must not remount any of them.
const INDEPENDENT_PAGES = new Set(['atlas','farmsteps','farmdesign','twin','guide']);
export function needsCaseBootstrapRefresh(page) {
  return !INDEPENDENT_PAGES.has(page);
}

export function bilingual([zh,en], mode) {
  return mode==='en' ? en : mode==='both' ? zh+' / '+en : zh;
}
