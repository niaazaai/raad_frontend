import {allRoutes,pageTitle,papers,paperPath} from './content/site';
export type BreadcrumbItem={label:string;href:string};
export function breadcrumbItems(path:string,tail?:string):BreadcrumbItem[]{
 const items:BreadcrumbItem[]=[{label:'Home',href:'/'}];
 const paper=papers.find(p=>paperPath(p.code)===path);
 if(paper){
  items.push({label:'Qualifications',href:'/qualifications'});
  if(paper.group==='fia')items.push({label:'FIA',href:'/qualifications/fia'});
  else {items.push({label:'ACCA',href:'/qualifications/acca'});const group='/qualifications/acca/'+paper.group;items.push({label:paper.group==='applied-knowledge'?'Applied Knowledge':paper.group==='applied-skills'?'Applied Skills':'Strategic Professional',href:group})}
  items.push({label:paper.code+' — '+paper.name,href:path});
 }else{
  const parts=path.split('/').filter(Boolean);
  for(let i=0;i<parts.length;i++){const href='/'+parts.slice(0,i+1).join('/');if(allRoutes.includes(href))items.push({label:pageTitle(href),href})}
 }
 if(tail&&items.length)items[items.length-1].label=tail;
 return items;
}
