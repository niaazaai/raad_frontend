import {PaperArtwork} from './paper-artwork';
import {BookOpen} from 'lucide-react';
import Link from './raad-link';
import {papers,paperPath} from './content/site';
import {paperCourses,coursePrice} from './content/paper-courses';

export function HomePaperCourses(){
 return <section className="section home-paper-courses" id="paper-courses" aria-labelledby="paper-courses-title"><div className="container"><div className="paper-courses-heading"><span className="eyebrow">LEARN PAPER BY PAPER</span><h2 id="paper-courses-title">Explore Our Paperwise Courses</h2><p>Find your next FIA or ACCA paper. Explore the subject, review the course overview and ask about tuition, class dates and learning access.</p></div><div className="home-paper-course-grid">{paperCourses.map(course=>{
  const paper=papers.find(p=>p.code===course.paperCode)!;
  return <article className="home-paper-course-card" key={course.paperCode} data-paper-course={course.paperCode}>
   <Link href={paperPath(course.paperCode)} className="paper-course-cover" tabIndex={-1} aria-hidden="true">{course.coverImage?<PaperArtwork code={paper.code} name={paper.name} alt={course.coverAlt} overrideSrc={course.coverImage}/>:<><BookOpen size={28}/><strong>{course.paperCode}</strong><span>{course.legacyCode?`Previously ${course.legacyCode}`:course.level}</span></>}</Link>
   <div className="paper-course-body"><span className="paper-course-level">{course.level}{course.legacyCode&&<small className="paper-legacy-code"> · Previously {course.legacyCode}</small>}</span><h3><Link href={paperPath(course.paperCode)}>{paper.name}</Link></h3><p>{paper.overview}</p><div className="paper-course-fee"><span>Tuition fee</span><strong>{coursePrice(course)}</strong></div><Link className="button" href={paperPath(course.paperCode)}>View course</Link></div>
  </article>;
 })}</div></div></section>;
}

export function PaperCourseOverview({code}:{code:string}){
 const course=paperCourses.find(c=>c.paperCode===code),paper=papers.find(p=>p.code===code);
 if(!course||!paper)return null;
 return <section className="section paper-course-overview" id="course-overview" aria-labelledby="paper-course-overview-title"><div className="container paper-course-overview-grid"><div><span className="eyebrow">STUDY {code} AT Raad</span><h2 id="paper-course-overview-title">Course overview</h2><p>{paper.overview}</p><p>Explore the syllabus, learning outcomes and study guidance below. Contact Raad to confirm the current class arrangements and enrolment details for this paper.</p><Link className="text-link" href="#paper-overview">Explore learning outcomes</Link></div><aside className="paper-course-enrolment" aria-label={`${code} course details`}><h3>{code}{course.legacyCode?` / ${course.legacyCode}`:''} tuition</h3><dl><div><dt>Tuition fee</dt><dd>{coursePrice(course)}</dd></div><div><dt>Next class</dt><dd>{course.startDate||'Confirm with admissions'}</dd></div><div><dt>Learning access</dt><dd>{course.lmsUrl?'Student learning portal':'Ask about available lectures and study materials'}</dd></div></dl><Link className="button" href={course.lmsUrl||`/contact?paper=${code}`}>{course.lmsUrl?'Open course':'Enquire about this course'}</Link><p>Confirm fees, teaching arrangements and access before enrolling.</p></aside></div></section>;
}
