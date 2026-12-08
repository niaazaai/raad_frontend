import {useEffect} from 'react';
import {usePathname} from '@/marketing/shims/next-navigation';
import {currentMotion,currentIntensity,clamp,sceneProgress,entranceDelay} from './runtime';
import {MOTION} from './tokens';
import {depthCards,editorialMedia} from './selectors';
import type {ConnectionHint} from '../motion-policy';

type Plane={element:HTMLElement;top:number;left:number;width:number;height:number;hero:boolean};
/** One event-driven RAF, batched geometry reads, and no interception of scrolling. */
export function SceneDepth(){
 const path=usePathname();
 useEffect(()=>{
  const fine=matchMedia('(hover: hover) and (pointer: fine)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const connection=(navigator as Navigator&{connection?:ConnectionHint&EventTarget}).connection;
  const atmosphere=document.querySelector<HTMLElement>('.page-atmosphere');
  const visible=new Set<HTMLElement>();
  let planes:Plane[]=[],observer:IntersectionObserver|undefined,resizeObserver:ResizeObserver|undefined;
  let frame=0,measureFrame=0,enabled=false,pointerEnabled=false,viewport=innerHeight,scrollY=window.scrollY;
  let heroTarget={x:0,y:0},heroCurrent={x:0,y:0};
  let card:HTMLElement|null=null,cardRect:DOMRect|null=null,cardTarget={x:0,y:0},cardCurrent={x:0,y:0};
  const cardSelector=depthCards;
  function clearCard(){if(card){card.style.removeProperty('--card-rx');card.style.removeProperty('--card-ry');card.removeAttribute('data-depth-active')}card=null;cardRect=null;cardTarget={x:0,y:0};cardCurrent={x:0,y:0}}
  function reset(){cancelAnimationFrame(frame);cancelAnimationFrame(measureFrame);frame=0;measureFrame=0;heroTarget={x:0,y:0};heroCurrent={x:0,y:0};clearCard();atmosphere?.style.setProperty('--scroll-drift','0px');planes.forEach(p=>{for(const name of ['--media-y','--media-scale','--hero-pointer-x','--hero-pointer-y','--hero-scroll','--hero-scrub','--hero-rx','--hero-ry'])p.element.style.removeProperty(name)})}
  function measure(){
   measureFrame=0;viewport=innerHeight;scrollY=window.scrollY;pointerEnabled=enabled&&fine.matches&&innerWidth>1024;document.documentElement.dataset.scrolled=String(scrollY>18);
   // Read all geometry first. The paint phase writes only custom properties.
   const rectangles=planes.map(p=>p.element.getBoundingClientRect());
   planes.forEach((p,i)=>{const r=rectangles[i];p.top=r.top+scrollY;p.left=r.left;p.width=r.width;p.height=r.height});
   schedule();
  }
  function requestMeasure(){if(!measureFrame)measureFrame=requestAnimationFrame(measure)}
  function paint(){
   frame=0;if(!enabled||document.hidden)return;
   const intensity=currentIntensity(),mobile=innerWidth<900,settle=.16;
   heroCurrent.x+=(heroTarget.x-heroCurrent.x)*settle;heroCurrent.y+=(heroTarget.y-heroCurrent.y)*settle;
   cardCurrent.x+=(cardTarget.x-cardCurrent.x)*settle;cardCurrent.y+=(cardTarget.y-cardCurrent.y)*settle;
   atmosphere?.style.setProperty('--scroll-drift',`${Math.min(82,scrollY*.032)*(mobile?.35:1)}px`);
   planes.forEach(p=>{
    if(!visible.has(p.element))return;
    const progress=sceneProgress(p.top,p.height,scrollY,viewport);
    if(p.hero){
     p.element.style.setProperty('--hero-rx',`${heroCurrent.y*intensity*.055}deg`);p.element.style.setProperty('--hero-ry',`${heroCurrent.x*intensity*-.05}deg`);
     p.element.style.setProperty('--hero-pointer-x',`${heroCurrent.x*intensity}px`);p.element.style.setProperty('--hero-pointer-y',`${heroCurrent.y*intensity}px`);
     p.element.style.setProperty('--hero-scroll',`${clamp((scrollY-p.top)*.035,0,12)*intensity*(mobile?.35:1)}px`);
     p.element.style.setProperty('--hero-scrub',String(clamp((scrollY-p.top)/Math.max(p.height,1),0,1)*intensity));
    }else{
     p.element.style.setProperty('--media-y',`${(progress-.5)*18*intensity*(mobile?.3:1)}px`);
     p.element.style.setProperty('--media-scale',String(1+(1-progress)*.015*intensity));
    }
   });
   if(card){card.style.setProperty('--card-rx',`${cardCurrent.x*intensity}deg`);card.style.setProperty('--card-ry',`${cardCurrent.y*intensity}deg`)}
   const moving=Math.abs(heroTarget.x-heroCurrent.x)+Math.abs(heroTarget.y-heroCurrent.y)+Math.abs(cardTarget.x-cardCurrent.x)+Math.abs(cardTarget.y-cardCurrent.y)>.025;
   if(moving)frame=requestAnimationFrame(paint);
  }
  function schedule(){if(enabled&&!frame)frame=requestAnimationFrame(paint)}
  function update(){enabled=currentMotion()==='full'&&!document.hidden&&('IntersectionObserver' in window);pointerEnabled=enabled&&fine.matches&&innerWidth>1024;planes.forEach(p=>{const attr=p.hero?'data-scene-depth':'data-cinematic-media';if(enabled)p.element.setAttribute(attr,'true');else p.element.removeAttribute(attr)});document.documentElement.dataset.pageVisible=String(!document.hidden);if(!enabled)reset();else requestMeasure()}
  function scroll(){scrollY=window.scrollY;document.documentElement.dataset.scrolled=String(scrollY>18);clearCard();schedule()}
  function move(event:PointerEvent){
   if(!pointerEnabled||event.pointerType==='touch')return;
   const target=event.target instanceof Element?event.target:null;
   if(target?.closest('input,textarea,[contenteditable=true],[role=dialog]')){clearCard();heroTarget={x:0,y:0};schedule();return}
   if(hero&&visible.has(hero.element)&&target?.closest('.cinema-hero,.rotating-hero')){
    heroTarget={x:clamp((event.clientX-hero.left)/Math.max(hero.width,1)-.5,-.5,.5)*18,y:clamp((event.clientY-(hero.top-scrollY))/Math.max(hero.height,1)-.5,-.5,.5)*14};
   }else heroTarget={x:0,y:0};
   const next=target?.closest('[data-filter-animating]')?null:target?.closest<HTMLElement>(cardSelector)||null;
   if(next!==card){clearCard();if(next){const rect=next.getBoundingClientRect();card=next;cardRect=rect;card.dataset.depthActive='true'}}
   if(card&&cardRect)cardTarget={x:clamp(.5-(event.clientY-cardRect.top)/Math.max(cardRect.height,1),-.5,.5)*MOTION.tiltX*2,y:clamp((event.clientX-cardRect.left)/Math.max(cardRect.width,1)-.5,-.5,.5)*MOTION.tiltY*2};
   schedule();
  }
  const leave=()=>{heroTarget={x:0,y:0};clearCard();schedule()};
  const pointerOut=(event:PointerEvent)=>{if(!event.relatedTarget)leave()};
  planes=Array.from(document.querySelectorAll<HTMLElement>('.cinema-hero,.rotating-hero,'+editorialMedia)).map(element=>({element,top:0,left:0,width:0,height:0,hero:element.matches('.cinema-hero,.rotating-hero')}));
  const hero=planes.find(p=>p.hero);
  planes.forEach(p=>{p.element.dataset[p.hero?'sceneDepth':'cinematicMedia']='true'});
  if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting)visible.add(e.target as HTMLElement);else visible.delete(e.target as HTMLElement)});schedule()},{rootMargin:'80px'});planes.forEach(p=>observer!.observe(p.element))}else enabled=false;
  if('ResizeObserver' in window){resizeObserver=new ResizeObserver(requestMeasure);planes.forEach(p=>resizeObserver!.observe(p.element))}
  update();const settleTimer=window.setTimeout(requestMeasure,entranceDelay()+MOTION.slow+50);
  window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',requestMeasure,{passive:true});window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerout',pointerOut,{passive:true});window.addEventListener('blur',leave);
  window.addEventListener('raad:appearance-change',requestMeasure);window.addEventListener('raad:layout-change',requestMeasure);document.addEventListener('visibilitychange',update);fine.addEventListener('change',update);reduce.addEventListener('change',update);connection?.addEventListener('change',update);
  return()=>{reset();cancelAnimationFrame(measureFrame);clearTimeout(settleTimer);observer?.disconnect();resizeObserver?.disconnect();planes.forEach(p=>{p.element.removeAttribute('data-scene-depth');p.element.removeAttribute('data-cinematic-media')});window.removeEventListener('scroll',scroll);window.removeEventListener('resize',requestMeasure);window.removeEventListener('pointermove',move);window.removeEventListener('pointerout',pointerOut);window.removeEventListener('blur',leave);window.removeEventListener('raad:appearance-change',requestMeasure);window.removeEventListener('raad:layout-change',requestMeasure);document.removeEventListener('visibilitychange',update);fine.removeEventListener('change',update);reduce.removeEventListener('change',update);connection?.removeEventListener('change',update)};
 },[path]);
 return null;
}
