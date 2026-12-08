import {useLayoutEffect,useRef,type RefObject} from 'react';
import {usePathname} from '@/marketing/shims/next-navigation';
import {pageMotionFamily} from '../motion-policy';
import {animateTracked,cancelAnimations,currentMotion,currentIntensity,entranceDelay,revealFrames,type AnimationBag} from './runtime';
import {MOTION} from './tokens';

/** Block-level typography preserves natural wrapping, semantics and text selection. */
export function HeroChoreography({root,sceneKey=0,home=false}:{root:RefObject<HTMLElement|null>;sceneKey?:number;home?:boolean}){
 const first=useRef(true),path=usePathname()||'/';
 useLayoutEffect(()=>{
  const hero=root.current;if(!hero)return;
  const bag:AnimationBag=new Set(),media=matchMedia('(prefers-reduced-motion: reduce)');
  const mode=currentMotion(),intensity=currentIntensity(),initial=first.current;first.current=false;
  const delay=initial?entranceDelay():0,family=pageMotionFamily(path),calm=family==='support'||family==='reading';
  const duration=mode==='full'?(initial?(calm?560:700):420):mode==='lite'?260:120;
  const scope=hero.querySelector(home?'.cinema-copy-inner:not([hidden])':'.page-hero-content');
  const sequence:Element[]=[];
  if(scope){
   for(const selector of ['.eyebrow',home?'h1,h2':'h1','p','.actions,.button,.hero-secondary-link']){
    scope.querySelectorAll(selector).forEach(el=>{if(!sequence.some(parent=>parent===el||parent.contains(el))&&!el.closest('.staff-switcher,.paper-exam-strip,figcaption'))sequence.push(el)});
   }
  }
  sequence.forEach((el,i)=>{
   const kind=el.matches(home?'h1,h2':'h1')?'title':'fade';
   animateTracked(el,revealFrames(kind,mode,calm?.4:intensity),{duration,delay:delay+(mode==='full'?Math.min(i,4)*MOTION.stagger:0),easing:MOTION.ease,fill:'backwards'},bag);
  });
  // The full photographic entrance is only for arrival, never every carousel change.
  if(initial){
   const image=hero.querySelector(home?'.cinema-images':'.page-hero-images');
   const frames=mode==='full'?[{opacity:.55,transform:`scale(${home?1.04:1.025})`},{opacity:1,transform:'scale(1)'}]:[{opacity:.7},{opacity:1}];
   animateTracked(image,frames,{duration:mode==='full'?800:180,delay,easing:MOTION.ease,fill:'backwards'},bag);
   const controls=hero.querySelector(home?'.hero-controls':'.page-hero-controls');
   animateTracked(controls,revealFrames('fade',mode,.4),{duration:mode==='full'?400:120,delay:delay+(mode==='full'?280:0),easing:MOTION.ease,fill:'backwards'},bag);
   hero.querySelectorAll('.faculty-art,.staff-portrait-frame,.student-profile-photo,.paper-hero-photo').forEach(el=>animateTracked(el,revealFrames('media',mode,.35),{duration:mode==='full'?650:160,delay,easing:MOTION.ease,fill:'backwards'},bag));
  }
  const stop=()=>cancelAnimations(bag),hidden=()=>{if(document.hidden)stop()};
  const focus=(event:FocusEvent)=>{if(event.target instanceof Element&&event.target.closest('a,button,input,select,textarea')&&hero.contains(event.target))stop()};
  media.addEventListener('change',stop);window.addEventListener('raad:navigation-start',stop);document.addEventListener('focusin',focus);document.addEventListener('visibilitychange',hidden);
  return()=>{stop();media.removeEventListener('change',stop);window.removeEventListener('raad:navigation-start',stop);document.removeEventListener('focusin',focus);document.removeEventListener('visibilitychange',hidden)};
 },[root,sceneKey,home,path]);
 return null;
}
