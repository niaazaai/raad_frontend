import {useLayoutEffect,useRef,type RefObject} from 'react';
import {animateTracked,cancelAnimations,entranceDelay,type AnimationBag} from './runtime';
import {heroEntrance,type HeroMotionMode} from './home-hero-motion';

export function HomeHeroChoreography({root,index,direction,mode,ready}:{root:RefObject<HTMLElement|null>;index:number;direction:number;mode:HeroMotionMode;ready:boolean}){
 const first=useRef(true);
 useLayoutEffect(()=>{
  const hero=root.current;if(!hero||!ready)return;
  const bag:AnimationBag=new Set();
  const delay=first.current?entranceDelay():0;first.current=false;
  const frames=heroEntrance(index,direction,window.innerWidth<760,mode);
  const options={easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards' as const};
  const picture=hero.querySelector<HTMLImageElement>(`[data-hero-image="${index}"]`);
  const imageEntrance=()=>animateTracked(picture,frames.image,{...options,duration:frames.duration,delay:picture?.complete?delay:0},bag);
  if(picture?.complete)imageEntrance();else picture?.addEventListener('load',imageEntrance,{once:true});
  const copy=hero.querySelector(`[data-hero-copy="${index+1}"]`);
  if(copy){
   const elements=[copy.querySelector('.eyebrow'),copy.querySelector('.hero-scene-title'),copy.querySelector('p'),...copy.querySelectorAll('a')];
   elements.forEach((element,i)=>animateTracked(element,i===1?frames.title:frames.body,{...options,duration:mode==='full'?(i===1?720:i>2?540:600):frames.duration,delay:delay+(i?140:0)+i*frames.stagger},bag));
  }
  const stop=()=>cancelAnimations(bag);
  const hidden=()=>{if(document.hidden)stop()};
  const focus=(event:FocusEvent)=>{if(event.target instanceof Element&&event.target.closest('a,button'))stop()};
  document.addEventListener('visibilitychange',hidden);hero.addEventListener('focusin',focus);
  return()=>{stop();picture?.removeEventListener('load',imageEntrance);document.removeEventListener('visibilitychange',hidden);hero.removeEventListener('focusin',focus)};
 },[root,index,direction,mode,ready]);
 return null;
}
