import {breadcrumbItems} from './breadcrumb-data';
import {activeSiteOrigin} from './runtime-config';
import {pageSeo,paperLearningResource,ORGANIZATION_ID} from './seo-data';
export function PageSchema({path}:{path:string}){
 const origin=activeSiteOrigin(),page=pageSeo(path),resource=paperLearningResource(path);
 const graph:Record<string,unknown>[]=[{'@type':'WebPage','@id':page.canonical+'#page',url:page.canonical,name:page.title,description:page.description,inLanguage:'en',isPartOf:{'@id':origin+'/#website'},about:{'@id':ORGANIZATION_ID},...(resource?{mainEntity:{'@id':resource['@id']}}:{})}];
 if(path==='/')graph.push({'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Raad',publisher:{'@id':ORGANIZATION_ID},inLanguage:'en'});
 else graph.push({'@type':'BreadcrumbList',itemListElement:breadcrumbItems(path).map((b,i)=>({'@type':'ListItem',position:i+1,name:b.label,item:origin+b.href}))});
 if(resource)graph.push(resource);
 return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}}/>;
}
