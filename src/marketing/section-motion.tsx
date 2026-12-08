import {useEffect} from 'react';
import {usePathname} from '@/marketing/shims/next-navigation';
import type {ConnectionHint} from './motion-policy';
import {animateTracked,cancelAnimations,currentMotion,currentIntensity,entranceDelay,revealFrames,revealDuration,type AnimationBag,type RevealKind} from './motion/runtime';
import {MOTION} from './motion/tokens';
import {depthCards,editorialMedia} from './motion/selectors';

const seenPages=new Map<string,Set<string>>();
export function SectionMotion(){
 const path=usePathname()||'/';
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)'),connection=(navigator as Navigator&{connection?:ConnectionHint&EventTarget}).connection;
  const bag:AnimationBag=new Set();let observer:IntersectionObserver|undefined,mutation:MutationObserver|undefined,scanFrame=0;
  let seen=seenPages.get(path);if(!seen){seen=new Set();seenPages.set(path,seen);if(seenPages.size>40)seenPages.delete(seenPages.keys().next().value!)}
  const groups:[string,RevealKind][]=[
   ['main h1,.section-heading h2,.home-about-top h2,.testimonial-heading h2,.admissions-copy h2,.split-copy h2,.story-body h2,.story-learning-intro h2,.contact-copy h2,.qualification-prose>section>h2,.paper-reading>section>h2','title'],
   [editorialMedia,'media'],[depthCards,'depth'],
   ['.admissions-band,.mission-card,.vision-card,.cta-panel','mask'],
   ['.section-heading .eyebrow,.section-heading p,.home-about-top p,.benefit-item,.values-grid>div,.timeline>div,.level-paper-directory>a,.paper-study-steps>li,.footer-grid>div,.footer-bottom,.support-rows>div','fade'],
  ];
  const targets=new Map<HTMLElement,{kind:RevealKind;id:string}>();
  function stop(){observer?.disconnect();mutation?.disconnect();cancelAnimationFrame(scanFrame);cancelAnimations(bag)}
  function scan(){
   scanFrame=0;
   targets.forEach((_,el)=>{if(!el.isConnected){observer?.unobserve(el);targets.delete(el)}});
   groups.forEach(([selector,kind])=>document.querySelectorAll<HTMLElement>(selector).forEach((el,i)=>{
    if(targets.has(el)||el.closest('.cinema-hero,.rotating-hero,.showcase-carousel,[data-filter-ghost]'))return;
    if(kind!=='title'&&el.parentElement?.closest('.cta-panel,.admissions-band'))return;
    const id=kind+':'+(el.getAttribute('href')||el.id||el.textContent?.trim().slice(0,100)||i);
    targets.set(el,{kind,id});if(!seen!.has(id))observer?.observe(el);
   }));
  }
  function reveal(el:HTMLElement,stagger:number){
   const item=targets.get(el);if(!item||seen!.has(item.id))return;
   seen!.add(item.id);observer?.unobserve(el);
   if(el.closest('[data-filter-animating]'))return;
   const mode=currentMotion(),mobile=matchMedia('(max-width:760px)').matches;
   animateTracked(el,revealFrames(item.kind,mode,mobile?.25:currentIntensity()),{duration:revealDuration(item.kind,mode),delay:entranceDelay()+(mode==='full'?Math.min(stagger,4)*MOTION.stagger:0),easing:MOTION.ease,fill:'backwards'},bag);
  }
  function start(){
   stop();if(!('IntersectionObserver' in window)||currentMotion()==='reduced')return;
   observer=new IntersectionObserver(entries=>entries.filter(e=>e.isIntersecting).forEach((e,i)=>reveal(e.target as HTMLElement,i)),{threshold:.08,rootMargin:'0px 0px -12px 0px'});
   scan();targets.forEach((item,el)=>{if(!seen!.has(item.id))observer!.observe(el)});
   const main=document.querySelector('main');if(main){mutation=new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length||r.removedNodes.length)&&!scanFrame)scanFrame=requestAnimationFrame(scan)});mutation.observe(main,{childList:true,subtree:true})}
  }
  function focus(event:FocusEvent){const target=event.target;if(!(target instanceof Element))return;targets.forEach((item,el)=>{if(el.contains(target)){seen!.add(item.id);el.getAnimations().forEach(a=>{if(bag.has(a)){a.cancel();bag.delete(a)}});observer?.unobserve(el)}})}
  const hidden=()=>{if(document.hidden)cancelAnimations(bag)};
  start();media.addEventListener('change',start);connection?.addEventListener('change',start);document.addEventListener('focusin',focus);document.addEventListener('visibilitychange',hidden);
  return()=>{stop();media.removeEventListener('change',start);connection?.removeEventListener('change',start);document.removeEventListener('focusin',focus);document.removeEventListener('visibilitychange',hidden)};
 },[path]);
 return null;
}
