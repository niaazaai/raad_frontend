type Metadata = Record<string, unknown>;
import {homepageSeo} from './homepage-copy';
import courseMetadata from './content/course-metadata.json';
import {allRoutes,pageTitle,papers,paperPath,programmes,people,courses,coursePath,articles,articlePath,contact,socialLinks,approvedFounderMessages} from './content/site';
import {paperFacts} from './content/paper-data';
import {activeSiteOrigin} from './runtime-config';
export const ORGANIZATION_ID='https://www.raad.af/#organization';
export const REVIEW_DATE='2026-09-14';
export const updatedPaths=new Set([...papers.map(p=>paperPath(p.code)),'/qualifications/fia','/qualifications/acca/applied-knowledge','/qualifications/acca/applied-skills','/qualifications/acca/strategic-professional']);
export function isIndexable(path:string){return allRoutes.includes(path)&&!/^\/courses(\/|$)/.test(path)&&(!/^\/about\/founders(\/|$)/.test(path)||Boolean(approvedFounderMessages[path.split('/')[3]]))&&!['/student-portal','/sitemap','/privacy-policy','/cookie-policy'].includes(path)}
export function canonicalUrl(path:string){const origin=activeSiteOrigin();return origin+(path==='/'?'/':path.replace(/\/$/,''))}
const descriptions:Record<string,string>={
 '/':homepageSeo.description,
 '/blog':'Read the Raad Blog for ACCA, FIA and CIA study guidance, qualification updates and stories from our learning community in Kabul, Afghanistan.',
 '/blogs':'Read the Raad Blog for ACCA, FIA and CIA study guidance, qualification updates and stories from our learning community in Kabul, Afghanistan.',
 '/students':'Meet Raad students and the success stories published by Raad Institute in Kabul.',
 '/qualifications':'Compare FIA, ACCA and CIA study pathways at Raad Institute in Kabul. Understand papers, progression and options for classroom or online learning in Afghanistan.',
 '/qualifications/fia':'Explore all seven FIA papers, diploma requirements, entry routes and progression to ACCA. Plan foundation accounting study with Raad Institute in Kabul.',
 '/qualifications/acca':'Explore ACCA in Afghanistan: Applied Knowledge, Applied Skills and Strategic Professional. Find paper guides and plan your study with Raad Institute in Kabul.',
 '/qualifications/acca/applied-knowledge':'Explore BT, MA and FA: syllabus guides, exams, the Diploma in Accounting and Business and progression. Plan ACCA Applied Knowledge study with Raad in Kabul.',
 '/qualifications/acca/applied-skills':'Explore LW, PM, TX, FR, AA and FM: syllabuses, exam formats and progression. Plan ACCA Applied Skills study with Raad in Kabul or discuss online arrangements.',
 '/qualifications/acca/strategic-professional':'Compare SBL, SBR, AFM, APM, ATX and AAA. Understand current ACCA exam requirements, Option choices and membership, with detailed Raad paper guides.',
 '/qualifications/cia':'Understand the CIA qualification, three exam parts, eligibility and certification requirements. Discuss internal audit study with Raad Institute in Kabul.',
 '/qualifications/updates':'Read FIA, ACCA and CIA qualification updates with dates and official sources, including the ACCA qualification transition beginning in 2027.',
 '/about':'Meet Raad Institute, a home for ACCA and CIA education in Afghanistan. Explore our story, people, facilities and support for students in Kabul and online.',
 '/about/our-story-mission':'Discover Raad Institute’s story, mission, vision and six core values, supporting professional education and student success in Afghanistan.',
 '/about/why-choose-raad':'Explore Raad’s faculty, quiet study room, student services, mock examinations, mentorship and online learning resources in Kabul, Afghanistan.',
 '/about/team':'Meet Raad Institute’s faculty and student support team. Explore their biographies, responsibilities and verified teaching subjects.',
 '/about/faculty':'Meet Raad’s ACCA faculty. Read professional biographies and explore the papers each lecturer teaches at Raad Institute in Kabul, Afghanistan.',
 '/about/staff':'Meet the team behind your success at Raad Institute. Read staff biographies and learn how they support students and the institute.',
 '/about/founders':'Read the four founders’ own accounts of studying ACCA and building Raad in Afghanistan.',
 '/about/founders/ahmad-masih-shirzai':"Read Ahmad Masih Sherzai's founder message: his ACCA journey, the teaching system behind RAAD, and guidance for students and parents in Kabul.",
 '/contact':'Contact Raad Institute in Kabul about ACCA, FIA, CIA and professional development. Call +93 748 449 000 or send an admissions enquiry.',
 '/events-reports':'Explore Raad Institute events, announcements and reports, with individual stories, photographs and links to published sources.',
 '/help-center':'Find answers about Raad, ACCA, FIA, CIA, study support, exams, enrolment and classroom or online learning in Afghanistan.',
 '/success-stories':'Explore student achievements shared by Raad Institute, with individual profiles and the original published result information.',
 '/courses':courseMetadata['/courses'].description,
 '/student-portal':'Find help with Raad student portal access, learning resources and your account.',
 '/privacy-policy':'Read how Raad’s website handles enquiries, essential services, optional preferences and personal information.',
 '/cookie-policy':'Understand essential website storage, optional appearance preferences and how to change your consent choices.',
 '/sitemap':'Browse the complete Raad website directory, including qualifications, paper guides, people, student stories, events and professional development courses.'
};
export function pageSeo(path:string){
 let title=path==='/'?homepageSeo.title:pageTitle(path)+' | Raad Institute';
 if(path==='/blog')title='Raad Blog | ACCA, FIA & CIA Guides in Afghanistan';
 let description=descriptions[path]||`Explore ${pageTitle(path)} at Raad Institute in Kabul, Afghanistan. Read the available information and discuss your study plans with our team.`;
 let image='/assets/v2/raad-kabul-building.jpeg',imageAlt=path==='/'?'Raad ACCA and CIA learning centre in Kabul, Afghanistan':'Raad Institute building in Kabul, Afghanistan';
 const paper=papers.find(p=>paperPath(p.code)===path),programme=programmes.find(p=>'/qualifications/'+p.slug===path),person=people.find(p=>'/about/people/'+p.slug===path),course=courses.find(c=>coursePath(c)===path),article=articles.find(a=>articlePath(a)===path);
 if(paper){const label=paper.group==='fia'?'FIA':'ACCA';title=`${paper.code}: ${paper.name} | ${label} Guide | Raad Institute`;description=`Explore ${label} ${paper.code} ${paper.name}: syllabus, exam format, study advice and progression. Plan your learning with Raad in Kabul, Afghanistan.`}
 else if(programme){description=descriptions[path]||`${programme.name}: ${programme.intro} Explore requirements and study support at Raad Institute in Kabul.`}
 else if(person){description=`Meet ${person.name}, ${person.role} at Raad Institute. ${person.teachingPapers.length?'Explore '+person.teachingPapers.join(', ')+' and read the full professional biography.':'Read the full biography and learn about their work supporting Raad students.'}`;if(person.image){image=person.image;imageAlt=person.name}}
 else if(course){description=course.intro}
 else if(article){description=article.intro;image=article.image;imageAlt=article.title}
 const courseSeo=courseMetadata[path as keyof typeof courseMetadata];
 if(courseSeo){title=courseSeo.title;description=courseSeo.description;imageAlt='Raad building in Kabul, Afghanistan'}
 if(!allRoutes.includes(path)){title='Page not found | Raad Institute';description='This page could not be found. Explore Raad Institute’s qualifications, paper guides and student support.'}
 return {title,description,image,imageAlt,index:isIndexable(path),canonical:canonicalUrl(path),paper,article};
}
export function metadataForPath(path:string):Metadata{
 const page=pageSeo(path);
 const origin=activeSiteOrigin();
 return {metadataBase:new URL(origin),title:{absolute:page.title},description:page.description,alternates:{canonical:page.canonical},robots:{index:page.index,follow:true},openGraph:{type:page.article?'article':'website',locale:'en_US',siteName:path==='/'||path==='/courses'||path.startsWith('/courses/')?'Raad':'Raad Institute',title:page.title,description:page.description,url:page.canonical,images:[{url:origin+page.image,alt:page.imageAlt}]},twitter:{card:'summary_large_image',title:page.title,description:page.description,images:[origin+page.image]}};
}
export function organizationSchema(){const origin=activeSiteOrigin();return {'@context':'https://schema.org','@type':'EducationalOrganization','@id':ORGANIZATION_ID,name:'Raad Institute',url:'https://www.raad.af/',logo:origin+'/assets/v2/raad-circle.png',image:origin+'/assets/v2/raad-kabul-building.jpeg',email:contact.email,telephone:contact.tel,address:{'@type':'PostalAddress',streetAddress:contact.address,addressLocality:'Kabul',addressCountry:'AF'},sameAs:socialLinks.map(profile=>profile.href)};}
export function paperLearningResource(path:string){const page=pageSeo(path),paper=page.paper;if(!paper)return null;const facts=paperFacts[paper.code];return {'@type':'LearningResource','@id':page.canonical+'#guide',url:page.canonical,name:paper.code+' — '+paper.name,description:page.description,identifier:paper.code,inLanguage:'en',learningResourceType:'Study guide',educationalLevel:facts.level.replaceAll('-',' '),teaches:paper.outcomes,dateModified:REVIEW_DATE,publisher:{'@id':ORGANIZATION_ID},citation:facts.sources.map(s=>s.url)}}
