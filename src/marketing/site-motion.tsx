import {useEffect,useLayoutEffect,useRef} from 'react';
import {usePathname,useSearchParams} from '@/marketing/shims/next-navigation';
import {isPageNavigation,transitionSettings,type ConnectionHint,type MotionMode} from './motion-policy';
import {LogoIntro} from './motion/logo-intro';
import {SceneDepth} from './motion/scene-depth';
import {MOTION} from './motion/tokens';
import {animateTracked,cancelAnimations,currentMotion,currentIntensity,entranceDelay,type AnimationBag} from './motion/runtime';

type NavigationStart=CustomEvent<{url:string;navigationType:'push'|'replace'|'traverse'}>;
type Connection=ConnectionHint&EventTarget;

/** Decorates the native router lifecycle. It never waits for animation to navigate. */
export function SiteMotion(){
 const path=usePathname()||'/',params=useSearchParams(),key=path+'?'+params.toString();
 const state=useRef({mode:'full' as MotionMode,first:true,lastKey:'',index:0,direction:1,pendingIndex:0,pending:false,traverse:false,started:0,page:new Set<Animation>() as AnimationBag,veil:new Set<Animation>() as AnimationBag,theme:new Set<Animation>() as AnimationBag,progressTimer:0,resetTimer:0,veilTimer:0,finishTimer:0,themeTimer:0});
 const progress=useRef<HTMLDivElement>(null),veil=useRef<HTMLDivElement>(null),themeVeil=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const s=state.current,root=document.documentElement,media=matchMedia('(prefers-reduced-motion: reduce)'),connection=(navigator as Navigator&{connection?:Connection}).connection;
  function stopVisuals(){cancelAnimations(s.page);cancelAnimations(s.veil);clearTimeout(s.veilTimer);clearTimeout(s.finishTimer);root.dataset.routeEnterAfter='0'}
  function clear(){stopVisuals();clearTimeout(s.progressTimer);clearTimeout(s.resetTimer);progress.current?.removeAttribute('data-pending');s.pending=false}
  function update(){s.mode=currentMotion();root.dataset.motion=s.mode;if(s.mode!=='full'){stopVisuals();cancelAnimations(s.theme)}if(s.mode==='reduced'){root.dataset.intro='complete';root.dataset.introUntil='0'}}
  update();media.addEventListener('change',update);connection?.addEventListener('change',update);
  s.index=history.state?.__raadMotionIndex??0;
  history.replaceState({...history.state,__raadMotionIndex:s.index},'',location.href);
  function start(event:Event){
   const {url,navigationType}=(event as NavigationStart).detail;
   const visible=new URL(s.lastKey.replace(/\?$/,''),location.origin).href;
   if(!isPageNavigation(visible,url))return;
   clear();s.mode=currentMotion();s.started=performance.now();s.pending=true;s.traverse=navigationType==='traverse';
   const target=history.state?.__raadMotionIndex;
   s.direction=navigationType==='traverse'?(typeof target==='number'&&target>s.index?1:-1):1;
   s.pendingIndex=navigationType==='traverse'?(target??s.index):navigationType==='replace'?s.index:s.index+1;
   const config=transitionSettings(s.mode,new URL(url,location.href).pathname,false,root.dataset.appearance);
   root.dataset.routeFamily=config.family;root.dataset.routeEnterAfter=String(s.started+config.exit);
   const main=document.querySelector('main');
   animateTracked(main,[{opacity:1,transform:'translateY(0) scale(1)'},{opacity:s.mode==='full'?.72:.94,transform:`translateY(${s.traverse?0:-config.distance*.45*s.direction}px) scale(${s.mode==='full'&&!s.traverse?.996:1})`}],{duration:config.exit||100,easing:MOTION.exitEase,fill:'forwards'},s.page,true);
   if(s.mode==='full')animateTracked(veil.current,[{opacity:0,transform:`translateX(${s.direction*-12}%)`},{opacity:.45,transform:'translateX(0)'}],{duration:config.exit,easing:MOTION.ease,fill:'forwards'},s.veil,true);
   s.progressTimer=window.setTimeout(()=>progress.current?.setAttribute('data-pending','true'),MOTION.pendingAfter);
   // Slow or failed requests cannot leave an opaque transition over usable content.
   s.veilTimer=window.setTimeout(stopVisuals,MOTION.veilLimit);
   s.resetTimer=window.setTimeout(clear,MOTION.routeLimit);
  }
  function themeChange(){
   clearTimeout(s.themeTimer);cancelAnimations(s.theme);
   const reduced=currentMotion()==='reduced';root.dataset.themeTransition='true';
   if(themeVeil.current)themeVeil.current.style.backgroundColor=getComputedStyle(document.body).backgroundColor;
   animateTracked(themeVeil.current,[{opacity:reduced?.12:.35},{opacity:0}],{duration:reduced?120:MOTION.theme,easing:MOTION.ease},s.theme);
   s.themeTimer=window.setTimeout(()=>{delete root.dataset.themeTransition;cancelAnimations(s.theme);themeVeil.current?.style.removeProperty('background-color')},reduced?150:MOTION.theme+30);
  }
  const resume=()=>{clear();update();s.index=history.state?.__raadMotionIndex??s.index};
  const hidden=()=>{if(document.hidden){stopVisuals();cancelAnimations(s.theme)}};
  window.addEventListener('raad:intro-complete',stopVisuals);window.addEventListener('raad:navigation-start',start);window.addEventListener('raad:appearance-change',themeChange);window.addEventListener('pageshow',resume);document.addEventListener('visibilitychange',hidden);
  return()=>{clear();clearTimeout(s.themeTimer);cancelAnimations(s.theme);delete root.dataset.themeTransition;media.removeEventListener('change',update);connection?.removeEventListener('change',update);window.removeEventListener('raad:intro-complete',stopVisuals);window.removeEventListener('raad:navigation-start',start);window.removeEventListener('raad:appearance-change',themeChange);window.removeEventListener('pageshow',resume);document.removeEventListener('visibilitychange',hidden)};
 },[]);
 useLayoutEffect(()=>{
  const s=state.current;if(s.lastKey===key)return;
  const main=document.querySelector('main');if(!main)return;
  const initial=s.first;s.first=false;s.lastKey=key;s.mode=currentMotion();
  const root=document.documentElement;root.dataset.motion=s.mode;
  clearTimeout(s.progressTimer);clearTimeout(s.resetTimer);clearTimeout(s.veilTimer);clearTimeout(s.finishTimer);progress.current?.removeAttribute('data-pending');cancelAnimations(s.page);
  const config=transitionSettings(s.mode,path,initial,root.dataset.appearance);root.dataset.routeFamily=config.family;
  const delay=initial?entranceDelay():s.pending?Math.max(0,config.exit-(performance.now()-s.started)):0;
  const preservePosition=!!location.hash||s.traverse;
  const distance=preservePosition?0:config.distance*(initial?1:s.direction),intensity=currentIntensity();
  animateTracked(main,[{opacity:s.mode==='reduced'?.82:.42,transform:`translateY(${distance}px) scale(${s.mode==='full'&&!preservePosition?1-.004*intensity:1})`},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:config.duration,delay,easing:MOTION.ease,fill:'backwards'},s.page);
  if(initial)animateTracked(document.querySelector('.site-header'),s.mode==='reduced'?[{opacity:.8},{opacity:1}]:[{opacity:.4,transform:'translateY(-8px)'},{opacity:1,transform:'translateY(0)'}],{duration:s.mode==='reduced'?120:MOTION.normal,delay,easing:MOTION.ease,fill:'backwards'},s.page);
  if(s.pending&&s.mode==='full')s.veilTimer=window.setTimeout(()=>{cancelAnimations(s.veil);animateTracked(veil.current,[{opacity:.45,transform:'translateX(0)'},{opacity:0,transform:`translateX(${s.direction*10}%)`}],{duration:config.duration*.65,easing:MOTION.ease},s.veil)},delay);
  else cancelAnimations(s.veil);
  s.finishTimer=window.setTimeout(()=>{cancelAnimations(s.page);cancelAnimations(s.veil);root.dataset.routeEnterAfter='0'},delay+config.duration+30);
  if(s.pending){s.index=s.pendingIndex;history.replaceState({...history.state,__raadMotionIndex:s.index},'',location.href);s.pending=false}
  // Preserve native anchors and browser restoration; focus never scrolls the page.
  s.traverse=false;
  if(!initial&&!location.hash){main.setAttribute('tabindex','-1');main.focus({preventScroll:true})}
  return()=>{cancelAnimations(s.page)};
 },[key,path]);
 return <><LogoIntro/><div className="cinematic-route-veil" ref={veil} aria-hidden="true"><span/><span/></div><div className="cinematic-theme-veil" ref={themeVeil} aria-hidden="true"/><div className="route-progress" ref={progress} role="progressbar" aria-label="Loading the next page"><span/></div><SceneDepth/></>;
}
