import {motionMode,type ConnectionHint,type MotionMode} from '../motion-policy';
import {MOTION,motionTheme} from './tokens';
export type AnimationBag=Set<Animation>;
export type RevealKind='title'|'media'|'depth'|'mask'|'fade';
export function currentMotion(){return motionMode(matchMedia('(prefers-reduced-motion: reduce)').matches,(navigator as Navigator&{connection?:ConnectionHint}).connection,navigator)}
export function currentIntensity(){return motionTheme(document.documentElement.dataset.appearance).intensity}
export function entranceDelay(){const root=document.documentElement;return Math.max(0,Math.min(MOTION.intro,Math.max(Number(root.dataset.introUntil||0)-MOTION.introHandoff,Number(root.dataset.routeEnterAfter||0))-performance.now()))}
export function cancelAnimations(bag:AnimationBag){bag.forEach(a=>a.cancel());bag.clear()}
export function animateTracked(element:Element|null,frames:Keyframe[],options:KeyframeAnimationOptions,bag:AnimationBag,retain=false){
 if(!element||typeof element.animate!=='function')return;
 try{const a=element.animate(frames,options);bag.add(a);a.onfinish=()=>{if(!retain){bag.delete(a);a.cancel()}};a.oncancel=()=>bag.delete(a);return a}catch{return undefined}
}
export function revealFrames(kind:RevealKind,mode:MotionMode,intensity=.55):Keyframe[]{
 if(mode==='reduced')return [{opacity:.8},{opacity:1}];
 if(mode==='lite')return [{opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}];
 const distance=Math.round(12+14*intensity);
 if(kind==='title')return [{opacity:.15,clipPath:'inset(0 0 100% 0)',transform:`translateY(${distance}px)`},{opacity:1,clipPath:'inset(-10% -2% -10% -2%)',transform:'translateY(0)'}];
 if(kind==='media')return [{opacity:.4,clipPath:'inset(0 100% 0 0)',transform:'scale(1.025)'},{opacity:1,clipPath:'inset(0 0 0 0)',transform:'scale(1)'}];
 if(kind==='depth')return [{opacity:.1,transform:`perspective(${MOTION.perspective}px) translateY(${distance}px) rotateX(${intensity*1.5}deg) scale(.985)`},{opacity:1,transform:`perspective(${MOTION.perspective}px) translateY(0) rotateX(0deg) scale(1)`}];
 if(kind==='mask')return [{opacity:.3,clipPath:'inset(0 12% 0 0)',transform:`translateY(${distance*.5}px)`},{opacity:1,clipPath:'inset(-2% -2% -2% -2%)',transform:'translateY(0)'}];
 return [{opacity:.1,transform:`translateY(${distance*.45}px)`},{opacity:1,transform:'translateY(0)'}];
}
export function revealDuration(kind:RevealKind,mode:MotionMode){return mode==='reduced'?120:mode==='lite'?280:kind==='title'||kind==='media'?MOTION.slow:MOTION.normal}
export function clamp(value:number,min:number,max:number){return Math.min(max,Math.max(min,value))}
export function sceneProgress(top:number,height:number,scrollY:number,viewport:number){return clamp((scrollY+viewport-top)/(viewport+Math.max(1,height)),0,1)}
