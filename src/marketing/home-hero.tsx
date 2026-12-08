import {ResponsiveImage} from './responsive-image';

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Carousel,CarouselContent,CarouselItem,type CarouselApi} from '@/marketing/ui/carousel';
import Link from './raad-link';
import {homepageHeroSlides} from './homepage-copy';
import {HeroBrandLights} from './motion/hero-brand-lights';
import {HeroThumbnails} from './hero-thumbnails';
import {HomeHeroChoreography} from './motion/home-hero-choreography';
import {HERO_SCENES,heroDirection,type HeroMotionMode} from './motion/home-hero-motion';
import {motionMode,type ConnectionHint} from './motion-policy';
import {entranceDelay} from './motion/runtime';

export const heroSlides=[
 {image:'/assets/hero-updates/raad-classroom-session.jpeg',width:1380,height:1029,alt:'Students and their instructor during a classroom session at Raad in Kabul',position:'66% 43%',mobilePosition:'63% 38%'},
 {image:'/assets/v2/raad-classroom-learning.jpeg',width:1432,height:1075,alt:'A student attending a classroom lesson at Raad in Kabul',position:'67% 44%',mobilePosition:'65% 38%'},
 {image:'/assets/v2/raad-focused-study.jpeg',width:1429,height:1073,alt:'Raad student practising accounting questions with study notes and a laptop',position:'67% 46%',mobilePosition:'68% 38%'},
 {image:'/assets/v2/raad-study-room.jpeg',width:1429,height:1071,alt:'Students reading and studying at the Raad study desks',position:'68% 44%',mobilePosition:'65% 38%'},
 {image:'/assets/v2/raad-student-community.jpeg',width:1432,height:1075,alt:'Two Raad students discussing their studies with their course books',position:'65% 45%',mobilePosition:'60% 38%'},
 {image:'/assets/v4/raad-community-gathering.jpeg',width:1430,height:804,alt:'The Raad learning community gathered for a group photograph',position:'center 42%',mobilePosition:'center 40%'},
].map((slide,i)=>({...slide,...homepageHeroSlides[i]}));

export function HomeHero(){
 const root=useRef<HTMLElement>(null),current=useRef(0),request=useRef(0),first=useRef(true);
 const [api,setApi]=useState<CarouselApi>();
 const [index,setIndex]=useState(0),[direction,setDirection]=useState(1),[paused,setPaused]=useState(false),[hovered,setHovered]=useState(false),[focused,setFocused]=useState(false),[visible,setVisible]=useState(true),[waiting,setWaiting]=useState(false);
 const [mode,setMode]=useState<HeroMotionMode|null>(null);
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const connection=(navigator as Navigator&{connection?:ConnectionHint&EventTarget}).connection;
  const update=()=>setMode(motionMode(media.matches,connection,navigator));update();media.addEventListener('change',update);connection?.addEventListener('change',update);
  let intersecting=true;const visibility=()=>setVisible(intersecting&&!document.hidden);
  const observer=new IntersectionObserver(([entry])=>{intersecting=entry.isIntersecting;visibility()},{threshold:.12});
  if(root.current)observer.observe(root.current);document.addEventListener('visibilitychange',visibility);
  return()=>{observer.disconnect();media.removeEventListener('change',update);connection?.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility)};
 },[]);
 useEffect(()=>{
  if(!api)return;
  let alive=true;
  const select=()=>{
   const next=api.selectedScrollSnap(),ticket=++request.current;
   setWaiting(next!==current.current);
   if(next===current.current)return;
   const picture=root.current?.querySelector<HTMLImageElement>(`[data-hero-image="${next}"]`);
   const show=()=>{
    if(!alive||ticket!==request.current||api.selectedScrollSnap()!==next)return;
    setDirection(heroDirection(current.current,next));current.current=next;setIndex(next);setWaiting(false);
   };
   // Keep the current scene visible until the destination photograph is decoded.
   if(picture&&!picture.complete&&typeof picture.decode==='function')picture.decode().then(show,()=>{if(alive&&ticket===request.current){setWaiting(false);api.scrollTo(current.current,true)}});
   else if(!picture||picture.naturalWidth>0)show();
   else {setWaiting(false);api.scrollTo(current.current,true)};
  };
  api.on('select',select);return()=>{alive=false;api.off('select',select)};
 },[api]);
 const running=!!api&&visible&&!waiting&&!paused&&!hovered&&!focused&&mode!==null&&mode!=='reduced';
 useEffect(()=>{
  if(!running)return;
  const delay=first.current?entranceDelay():0;first.current=false;
  const timer=window.setTimeout(()=>api?.scrollNext(true),HERO_SCENES[index].dwell+delay);
  return()=>window.clearTimeout(timer);
 },[api,running,index]);
 function move(next:number){api?.scrollTo((next+heroSlides.length)%heroSlides.length,true)}
 return <section ref={root} className="cinema-hero home-scene-hero" data-cinematic-hero="true" data-hero-slides={heroSlides.length} data-running={running} data-scene={HERO_SCENES[index].name} data-scene-motion={mode} style={{'--scene-direction':direction} as CSSProperties} aria-label="Welcome to Raad" onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={()=>setFocused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false)}}>
  <div className="hero-atmosphere" aria-hidden="true"/><HeroBrandLights/>
  <Carousel setApi={setApi} opts={{loop:true,duration:0,watchDrag:true}} className="cinema-carousel" aria-label="Life at Raad" tabIndex={0} onKeyDownCapture={event=>{
   if((event.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]'))return;
   if(event.key==='ArrowRight'){event.preventDefault();move(index+1)}
   if(event.key==='ArrowLeft'){event.preventDefault();move(index-1)}
   if(event.key==='Home'){event.preventDefault();move(0)}
   if(event.key==='End'){event.preventDefault();move(heroSlides.length-1)}
  }}>
   <div className="cinema-layout">
    <div className="cinema-copy"><div className="cinema-copy-stack">{heroSlides.map((slide,i)=><div key={slide.image} className="cinema-copy-inner" data-hero-copy={i+1} data-scene-active={i===index} aria-hidden={i!==index} inert={i!==index}>
     <span className="eyebrow home-hero-slogan"><strong>{slide.slogan}</strong></span>
     {i===0?<h1 className="hero-scene-title">{slide.title}</h1>:<h2 className="hero-scene-title">{slide.title}</h2>}
     <p>{slide.description}</p><div className="hero-scene-actions"><Link className="button hero-qualification-cta" href={slide.primaryHref}>{slide.primaryLabel}</Link><Link className="hero-secondary-link" href={slide.secondaryHref}>{slide.secondaryLabel}</Link></div>
    </div>)}</div>
     <HeroThumbnails slides={heroSlides.map(slide=>({src:slide.image,label:slide.title}))} index={index} onSelect={move} paused={paused} onPause={()=>setPaused(value=>!value)} reduced={mode==='reduced'}/>
    </div>
    <div className="cinema-images">
     <div className="hero-scene-stack">{heroSlides.map((slide,i)=><figure key={slide.image} className="hero-scene-layer" data-scene-active={i===index} data-scene-number={i+1} aria-hidden={i!==index} style={{'--hero-focal':slide.position,'--hero-mobile-focal':slide.mobilePosition} as CSSProperties}><div className="hero-scene-drift"><ResponsiveImage data-hero-image={i} src={slide.image} sizes={i===0?'100vw':undefined} width={slide.width} height={slide.height} alt={slide.alt} loading={i<2?'eager':'lazy'} fetchPriority={i===0?'high':'auto'} decoding={i===0?'sync':'async'}/></div></figure>)}</div>
     <CarouselContent className="cinema-track hero-gesture-track" aria-hidden="true">{heroSlides.map(slide=><CarouselItem key={slide.image} className="hero-gesture-slide"><span/></CarouselItem>)}</CarouselContent>
    </div>
   </div>
  </Carousel>
  <div className="hero-bottom-line" aria-hidden="true"/><HomeHeroChoreography root={root} index={index} direction={direction} mode={mode||'reduced'} ready={mode!==null}/>
 </section>;
}
