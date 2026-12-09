import {assets,categories,courses,type Course} from './content/site';
import editorial from './content/course-editorial.json';
import categoryCopy from './content/course-categories.json';
import {courseAvailability,courseEnquiry,courseLogistics,filterCourses,financeSummaries} from './content/course-catalogue';
import {Link,Intro,Button,Icon,CourseSearch,SectionHeading,CTA,ArrowUpRight} from './site-components';
import {LiveCourseCatalogue} from './LiveCourseCatalogue';

type CourseEditorial={overviewHeading:string;introduction:string[];learningAreas:string[];audience:string;skills:string[];application:string;financeHeading?:string;financeText?:string;whyRaad:string;outcome:string;related:string[]};
const details=editorial as Record<string,CourseEditorial>;
const categoryLinks:Record<string,{href:string;label:string}[]>={
 'technical-skills':[{href:'/courses/finance',label:'Explore Finance courses'}],
 technology:[{href:'/courses/technical-skills/excel-for-data-analysis',label:'Explore Excel for Data Analysis'}],
 'other-trainings':[{href:'/courses/soft-skills/personal-branding',label:'Explore Personal Branding'},{href:'/courses/soft-skills/effective-communication',label:'Explore Effective Communication'}],
};

export function CataloguePage({category}:{category?:string}){
 const cat=categories.find(item=>item.slug===category);
 const copy=cat?categoryCopy[cat.slug as Exclude<keyof typeof categoryCopy,'hub'>]:categoryCopy.hub;
 const categoryBody=cat&&cat.slug!=='languages'?categoryCopy[cat.slug as Exclude<keyof typeof categoryCopy,'hub'|'languages'>]:null;
 const action=cat?.slug==='languages'?categoryCopy.languages.cta:categoryBody?.cta||'Talk to Raad';
 const isFinance=category==='finance';
 return <>
  {!isFinance&&<Intro eyebrow="PROFESSIONAL DEVELOPMENT" title={copy.heading} text={copy.hero} image={assets.hall}>
   <Button href="#catalogue">Explore the catalogue</Button>
  </Intro>}
  {!cat&&<section className="section section-tight"><div className="container"><div className="category-grid">{categories.map(item=><Link key={item.slug} className="category-card" href={'/courses/'+item.slug}><Icon name={item.icon}/><div><h3>{item.name}</h3><p>{item.intro}</p></div><ArrowUpRight size={20}/></Link>)}</div></div></section>}
  <section className={isFinance?'section section-neutral section-tight':'section section-neutral'} id="catalogue"><div className="container">
   {!isFinance&&<div className="prose course-catalogue-introduction"><span className="eyebrow">{cat?cat.name:'EXPLORE ALL SUBJECTS'}</span><h2>{copy.overviewHeading}</h2>
    {copy.paragraphs.map(paragraph=><p key={paragraph}>{paragraph}</p>)}
    {categoryBody&&<><h3>Who These Courses Are For</h3><p>{categoryBody.audience}</p><h3>Practical Outcomes to Explore</h3><ul>{categoryBody.outcomes.map(outcome=><li key={outcome}>{outcome}</li>)}</ul><p>{categoryBody.guidance}</p></>}
    {cat&&categoryLinks[cat.slug]?.map(link=><p key={link.href}><Link href={link.href}>{link.label}</Link></p>)}
   </div>}
   {isFinance ? <LiveCourseCatalogue /> : <CourseSearch initialCategory={category||'all'} items={courses}/>}
  </div></section>
  <CTA title={cat?'Discuss your next step in '+cat.name.toLowerCase():'What would you like to learn next?'} text={courseLogistics} buttonLabel={action}/>
 </>;
}

export function CoursePage({course}:{course:Course}){
 const cat=categories.find(item=>item.slug===course.category)!;
 const copy=details[course.slug];
 const related=copy.related.map(slug=>courses.find(item=>item.slug===slug)).filter((item):item is Course=>!!item&&item.slug!==course.slug);
 const enquiry=courseEnquiry(course);
 return <>
  <Intro eyebrow={cat.name+' · '+courseAvailability(course)} title={course.name} text={course.intro} compact>
   <Button href="/contact">{enquiry}</Button><Button href={'/courses/'+cat.slug} variant="secondary">Explore {cat.name}</Button>
  </Intro>
  <section className="section"><div className="container overview-grid">
   <article className="prose course-editorial" data-course-body={course.slug}>
    <span className="eyebrow">ABOUT THIS COURSE</span><h2>{copy.overviewHeading}</h2>
    {copy.introduction.map(paragraph=><p key={paragraph}>{paragraph}</p>)}
    <section><h2>What You Will Learn</h2><p>These learning areas outline the subject&apos;s scope. Confirm the current curriculum with Raad.</p><ul>{copy.learningAreas.map(area=><li key={area}>{area}</li>)}</ul></section>
    <section><h2>Who This Course Is For</h2><p>{copy.audience}</p></section>
    <section><h2>Practical Skills You Will Develop</h2><p>The intended capabilities include:</p><ul>{copy.skills.map(skill=><li key={skill}>{skill}</li>)}</ul></section>
    <section><h2>A Practical Example</h2><p>{copy.application}</p></section>
    {copy.financeHeading&&<section><h2>{copy.financeHeading}</h2><p>{copy.financeText}</p></section>}
    <section><h2>Why Learn at Raad?</h2><p>{copy.whyRaad}</p></section>
    <section><h2>Course Outcomes</h2><p>{copy.outcome}</p></section>
    {financeSummaries[course.slug]&&course.category!=='finance'&&<p><Link href="/courses/finance">Explore Finance courses</Link> to see how this subject connects with accounting, analysis and planning.</p>}
    {course.slug==='bookkeeping-and-accounting-fundamentals'&&<p>For formal study, explore <Link href="/qualifications/fia">Foundations in Accountancy (FIA)</Link> or the <Link href="/qualifications/acca">ACCA qualification</Link>. Their entry, assessment and award requirements are separate from this practical short course.</p>}
   </article>
   <aside className="entry-card course-detail-card"><Icon name={cat.icon}/><span className="small-tag course-brand-text">{courseAvailability(course)}</span><h3>{course.confirmed?'Ask about current classes':'Discuss this course with Raad'}</h3><p>{course.confirmed?'Raad offers training in this subject. Ask the team about current classes before making arrangements.':'Course availability is not yet confirmed. Tell Raad about your experience and the skills you want to develop.'}</p><p>{courseLogistics}</p><Button href="/contact">{enquiry}</Button></aside>
  </div></section>
  <section className="section section-neutral"><div className="container"><SectionHeading eyebrow="CONTINUE EXPLORING" title="Related Courses"/><CourseSearch items={filterCourses(related)}/></div></section>
  <CTA title={'Discuss '+course.name} text={courseLogistics} buttonLabel={enquiry}/>
 </>;
}
