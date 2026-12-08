
import {useState} from 'react';
import Link from './raad-link';
import {FilterGrid} from './motion/filter-grid';
import {ArrowUpRight,Search,Check} from 'lucide-react';
import {CardCarousel,ShowcaseCard,type ShowcaseCardData,type ShowcaseItem} from './showcase-cards';
import {students,studentPath,studentPhotoAlt,resultLabel,type Student} from './content/student-data';

function studentCard(student:Student,directory=false):ShowcaseCardData {
  const result=student.achievements[0],photo=student.photos[0];
  const notes=[!student.name?'Name awaiting confirmation':'',student.position?`Pictured on the ${student.position}`:''].filter(Boolean).join(' · ');
  return {
    image:{...photo,alt:directory?studentPhotoAlt(student):studentPhotoAlt(student).replace('Raad Institute','Raad'),position:student.position==='right'?'68% 30%':student.position==='left'?'32% 30%':'50% 30%'},
    category:directory?'Raad STUDENT STORIES':'Raad Student Success',
    eyebrow:result?(directory?'A MILESTONE WORTH CELEBRATING':'A milestone worth celebrating.'):'PART OF OUR COMMUNITY',
    title:student.name||(directory?student.label:'A story in the making.'),
    description:notes||undefined,
    detail:result?<div className="student-card-result">
      {result.score!=null?<strong>{result.score}<span>%</span></strong>:<strong className="student-card-result-word">{result.paperCode}</strong>}
      <span><span className="student-card-pass"><Check size={14} aria-hidden="true"/>Pass</span><span>{resultLabel(student)}</span></span>
    </div>:<p className="student-card-community">Meet our learner.</p>,
    cta:directory?'Explore achievements':'View achievements',
    href:studentPath(student),
    label:`View ${student.name||student.label}’s achievements`,
  };
}
const studentCards:ShowcaseItem[]=students.map(student=>({
  id:student.slug,label:student.label,card:studentCard(student),
  readingText:[resultLabel(student),'Pass View achievements',!student.name?'Name awaiting confirmation':'',student.position?`Pictured on the ${student.position}`:''].join(' '),
}));

export function SuccessCarousel(){
  return <section className="section success-section" id="student-success" aria-labelledby="success-heading">
    <div className="container section-heading"><div><span className="eyebrow">ACCA &amp; FIA STUDENT SUCCESS</span><h2 id="success-heading">Our Students. Their Success. Our Pride.</h2><p>Their progress. Our proudest moments.<br/>Meet Raad students and explore their ACCA and FIA exam results, individual paper achievements and progress through their professional accounting journey.</p></div><Link href="/success-stories" className="text-link">View ACCA &amp; FIA Student Results<ArrowUpRight size={18}/></Link></div>
    <CardCarousel items={studentCards} label="Raad student achievements" itemLabel="student" rotationLabel="student stories"/>
    <p className="container success-footnote">Student results shown on this page are based on the result documents provided to Raad. Provisional ACCA CBE results remain subject to official confirmation by ACCA.</p>
  </section>;
}

export function StudentDirectory(){
  const [query,setQuery]=useState(''),[paper,setPaper]=useState('all');
  const filtered=students.filter(s=>(paper==='all'||s.achievements.some(a=>a.paperCode===paper))&&`${s.label} ${resultLabel(s)}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="container"><div className="student-filter"><div className="student-search"><Search size={20}/><label htmlFor="student-query" className="sr-only">Find a student</label><input id="student-query" type="search" placeholder="Find a student or paper…" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="student-paper-filters" aria-label="Filter by paper">{['all','FA1','MA1','FFA'].map(p=><button key={p} aria-pressed={paper===p} onClick={()=>setPaper(p)}>{p==='all'?'All students':p}</button>)}</div></div><p className="student-result-count" aria-live="polite">{filtered.length} student {filtered.length===1?'story':'stories'}</p>
    <FilterGrid className="student-directory-grid">{filtered.map(s=><ShowcaseCard key={s.slug} card={studentCard(s,true)} heading="h2"/>)}</FilterGrid>{!filtered.length&&<div className="empty-state"><h2>No matching students yet.</h2><p>Try a shorter name or choose another paper.</p><button className="button secondary" onClick={()=>{setQuery('');setPaper('all')}}>Reset filters</button></div>}
  </div>;
}
