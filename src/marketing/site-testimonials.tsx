import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Pause,Play} from 'lucide-react';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/marketing/ui/tabs';
import {ResponsiveImage} from './responsive-image';
import students from './content/student-testimonials.json';

const count=students.length;
const number=(value:number)=>String(value).padStart(2,'0');

export function TestimonialShowcase(){
  const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[hover,setHover]=useState(false),[focus,setFocus]=useState(false),[reduce,setReduce]=useState(true),[visible,setVisible]=useState(false);
  const section=useRef<HTMLElement>(null);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const change=()=>setReduce(media.matches);change();media.addEventListener('change',change);
    let intersecting=false;const visibility=()=>setVisible(intersecting&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{intersecting=entry.isIntersecting;visibility()},{threshold:.2});if(section.current)observer.observe(section.current);
    document.addEventListener('visibilitychange',visibility);
    return()=>{observer.disconnect();media.removeEventListener('change',change);document.removeEventListener('visibilitychange',visibility)};
  },[]);
  const selected=students[index],running=!paused&&!hover&&!focus&&!reduce&&visible;
  useEffect(()=>{
    if(!running)return;
    const timer=window.setTimeout(()=>setIndex(i=>(i+1)%count),6000);
    return()=>window.clearTimeout(timer);
  },[running,index]);
  const first=Math.floor(index/3)*3;
  const windowIds=[first,(first+1)%count,(first+2)%count];
  function move(delta:number){setIndex(i=>(i+delta+count)%count)}
  return <section className="section testimonial-section home-proof student-voices" ref={section} aria-labelledby="testimonial-title" aria-roledescription="carousel" onFocusCapture={e=>setFocus(e.target.matches(':focus-visible')&&!e.target.closest('[data-rotation-toggle]'))} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false)}}>
    <div className="container"><div className="testimonial-heading"><h2 id="testimonial-title">Why Students Choose Raad for ACCA in Afghanistan</h2></div>
      <Tabs value={selected.id} onValueChange={id=>{const next=students.findIndex(s=>s.id===id);if(next>=0)setIndex(next)}} className="portrait-testimonials">
        <TabsList className="testimonial-panels" aria-label="Student testimonials" onPointerEnter={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')setHover(true)}} onPointerLeave={()=>setHover(false)}>{students.map((student,i)=>
          <TabsTrigger key={student.id} value={student.id} className="testimonial-panel" style={{order:windowIds.indexOf(i)}} data-visible={windowIds.includes(i)} aria-label={'Read '+student.name+'’s testimonial'}>
            <span className="student-voice-image"><ResponsiveImage src={student.image} alt="" width={student.width} height={student.height} sizes={index===i?'(max-width:760px) 100vw, (max-width:1280px) 62vw, 760px':'(max-width:760px) 48px, 240px'} loading="lazy" decoding="async"/></span>
            <span className="testimonial-shade" aria-hidden="true"/>
            <span className="testimonial-collapsed-name" aria-hidden="true">{student.name}</span>
            <span className="testimonial-copy" aria-hidden="true"><span className="testimonial-person"><strong>{student.title}</strong></span><span className="testimonial-quote">“{student.quote}”</span><span className="student-voice-byline">{student.name}</span></span>
          </TabsTrigger>
        )}</TabsList>
        {students.map(student=><TabsContent key={student.id} value={student.id} className="sr-only"><strong>{student.title}</strong><blockquote>{student.quote}</blockquote><span>{student.name}</span></TabsContent>)}
      </Tabs>
      <div className="testimonial-footer">
        <div className="testimonial-avatars no-scrollbar" aria-label="Choose a student testimonial">{students.map((student,i)=><button type="button" key={student.id} aria-label={'Show '+student.name+'’s testimonial'} title={student.name} aria-pressed={index===i} onClick={()=>setIndex(i)} className={index===i?'active':''}><ResponsiveImage src={student.image} alt="" width={40} height={40} sizes="40px" loading="lazy"/></button>)}</div>
        <div className="testimonial-controls"><span className="testimonial-count" aria-live={running?'off':'polite'}>{number(index+1)} <span>/ {number(count)}</span></span>
          <button type="button" onClick={()=>move(-1)} aria-label="Previous student testimonial"><ArrowLeft size={19}/></button>
          <button type="button" onClick={()=>move(1)} aria-label="Next student testimonial"><ArrowRight size={19}/></button>
          <button type="button" data-rotation-toggle="" onClick={()=>setPaused(v=>!v)} aria-label={paused?'Resume student testimonials':'Pause student testimonials'} aria-pressed={paused} disabled={reduce} title={reduce?'Automatic motion is off for your reduced-motion preference':paused?'Resume automatic rotation':'Pause automatic rotation'}>{paused||reduce?<Play size={16}/>:<Pause size={16}/>}</button>
        </div>
      </div>
    </div>
  </section>;
}
