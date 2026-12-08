import {ResponsiveImage} from './responsive-image';
import firstArt from './content/hero-first-art.json';
import imageVariants from './content/image-variants.json';


import React, {useEffect, useMemo, useRef, useState} from 'react';
import {usePathname} from '@/marketing/shims/next-navigation';
import {HeroChoreography} from './motion/hero-choreography';
import {HeroBrandLights} from './motion/hero-brand-lights';
import {HeroThumbnails} from './hero-thumbnails';
import {Carousel, CarouselContent, CarouselItem, type CarouselApi} from '@/marketing/ui/carousel';

type Photograph = {src:string; alt:string; position?:string; width?:number; height?:number; artWidth?:string; topFill?:string; bottomFill?:string};
const photographs:Record<string,Photograph> = {
  building:{src:'/assets/v2/raad-kabul-building.jpeg',alt:'The Raad Institute building in Kabul',position:'center 43%'},
  classroom:{src:'/assets/v2/raad-classroom-learning.jpeg',alt:'A student learning in a Raad classroom',position:'center 44%'},
  study:{src:'/assets/v2/raad-focused-study.jpeg',alt:'A Raad student studying with notes and a laptop'},
  library:{src:'/assets/v2/raad-study-room.jpeg',alt:'Students working at the Raad study desks'},
  community:{src:'/assets/v2/raad-student-community.jpeg',alt:'Students sharing ideas at Raad Institute'},
  seminar:{src:'/assets/why-raad/acca-2027-seminar.jpeg',alt:'Raad students and faculty gathered for the ACCA 2027 seminar',position:'center 45%',width:1430,height:805},
  gathering:{src:'/assets/v4/raad-community-gathering.jpeg',alt:'A gathering of the Raad learning community'},
};

function heroPhotographs(path:string,image?:string,alt?:string):Photograph[] {
  const names=path.startsWith('/courses')?['study','classroom','community']:
    path.startsWith('/qualifications')?['classroom','study','library']:
    path.includes('why-choose')?['library','classroom','study']:
    path.startsWith('/success-stories')||path.startsWith('/events')?['gathering','community','classroom']:
    ['building','classroom','community'];
  const primary=image?Object.values(photographs).find(p=>p.src===image)||{src:image,alt:alt||'The Raad Institute learning environment'}:undefined;
  const original=[...(primary?[{...primary,alt:alt||primary.alt}]:[]),...names.map(name=>photographs[name])]
    .filter((photo,index,all)=>all.findIndex(p=>p.src===photo.src)===index).slice(0,3)
    .map(photo=>path.startsWith('/courses')?{...photo,alt:photo.alt.replace(/Raad Institute/g,'Raad')}:photo);
  const replacement=firstArt.routes[path as keyof typeof firstArt.routes] as keyof typeof firstArt.artwork|undefined;
  return replacement?[firstArt.artwork[replacement],...original.slice(1)]:original;
}

/** A shared three-photo hero keeps page headings and actions in place as photos rotate. */
export function HeroFrame({children,image,alt,label='Life at Raad',className=''}:{children:React.ReactNode;image?:string;alt?:string;label?:string;className?:string}) {
  const path=usePathname()||'/';
  const slides=useMemo(()=>heroPhotographs(path,image,alt),[path,image,alt]);
  return <HeroScene key={path+image} slides={slides} label={label} className={className}>{children}</HeroScene>;
}

function HeroScene({children,slides,label,className}:{children:React.ReactNode;slides:Photograph[];label:string;className:string}) {
  const artwork=slides[0]?.artWidth?slides[0]:undefined;
  // The existing thumbnail supplies only the edge colours outside the full-size image.
  const artEdge=artwork&&(imageVariants[artwork.src as keyof typeof imageVariants]?.[0]?.src??artwork.src);
  const [api,setApi]=useState<CarouselApi>();
  const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[reduced,setReduced]=useState(true),[visible,setVisible]=useState(true),[focused,setFocused]=useState(false),[playRequested,setPlayRequested]=useState(false),[hovered,setHovered]=useState(false);
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setReduced(media.matches);update();media.addEventListener('change',update);
    let intersecting=true;
    const visibility=()=>setVisible(intersecting&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{intersecting=entry.isIntersecting;visibility()},{threshold:.08});
    if(root.current)observer.observe(root.current);
    document.addEventListener('visibilitychange',visibility);
    return()=>{media.removeEventListener('change',update);observer.disconnect();document.removeEventListener('visibilitychange',visibility)};
  },[]);
  useEffect(()=>{
    if(!api)return;
    const select=()=>setIndex(api.selectedScrollSnap());
    select();api.on('select',select);api.on('reInit',select);
    return()=>{api.off('select',select);api.off('reInit',select)};
  },[api]);
  const running=!!api&&!paused&&!reduced&&visible&&!hovered&&(!focused||playRequested);
  useEffect(()=>{
    if(!running)return;
    const timer=window.setTimeout(()=>api?.scrollNext(),6000);
    return()=>window.clearTimeout(timer);
  },[api,running,index]);
  function move(next:number){api?.scrollTo((next+slides.length)%slides.length,reduced)}
  return <section ref={root} className={`rotating-hero ${className}`} data-hero-slides={slides.length} data-running={running} onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={()=>{setFocused(true);setPlayRequested(false)}} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false)}}>
    <Carousel setApi={setApi} opts={{loop:true,duration:reduced?0:48,watchDrag:true}} aria-label={label} className="page-hero-carousel" tabIndex={0} onKeyDownCapture={event=>{
      if((event.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]'))return;
      if(event.key==='ArrowLeft'){event.preventDefault();move(index-1)}
      if(event.key==='ArrowRight'){event.preventDefault();move(index+1)}
    }}>
      <div className="page-hero-images"><CarouselContent className="page-hero-track">{slides.map((photo,i)=>{
        const img=<ResponsiveImage src={photo.src} alt={photo.alt} width={photo.width??1430} height={photo.height??1073} style={{objectPosition:photo.position}} loading={i===0?'eager':'lazy'} fetchPriority={i===0?'high':'auto'} decoding={i===0?'sync':'async'}/>;
        return <CarouselItem key={photo.src} className="page-hero-slide" aria-label={`${i+1} of ${slides.length}`} aria-hidden={index!==i} data-active={index===i} data-first-art={photo.artWidth?(photo.artWidth==='100%'?'photograph':'diagram'):undefined}>
          {photo.artWidth?null:img}
        </CarouselItem>;
      })}</CarouselContent></div>
      {artwork&&<div className="hero-art-overlay" data-show={index===0} data-kind={artwork.artWidth==='100%'?'photograph':'diagram'} aria-hidden={index!==0} style={{'--art-width':artwork.artWidth,'--art-aspect':(artwork.width??1)/(artwork.height??1),'--art-edge':`url("${artEdge}")`} as React.CSSProperties}>
        <div className="hero-art-window"><ResponsiveImage src={artwork.src} alt={artwork.alt} width={artwork.width} height={artwork.height} sizes="(max-width:760px) 180vw, 100vw" loading="eager" fetchPriority="high" decoding="sync"/></div>
      </div>}
      <div className="page-hero-shade" aria-hidden="true"/>
      <HeroBrandLights/>
      <div className="page-hero-content">{children}</div>
      <div className="container page-hero-controls"><HeroThumbnails slides={slides.map(photo=>({src:photo.src,label:photo.alt}))} index={index} onSelect={move} paused={paused} reduced={reduced} onPause={()=>{setPaused(!paused);setPlayRequested(paused)}}/></div>
    </Carousel>
    <HeroChoreography root={root}/>
  </section>;
}

export function PageHero({eyebrow,title,text,image,alt,children,compact=false}:{eyebrow:string;title:React.ReactNode;text:string;image?:string;alt?:string;children?:React.ReactNode;compact?:boolean}) {
  return <HeroFrame image={image} alt={alt} label={`${eyebrow} photographs`} className={`page-intro${compact?' compact':''}`}><div className="container page-hero-layout"><div className="page-hero-copy"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p>{children&&<div className="actions">{children}</div>}</div></div></HeroFrame>;
}
