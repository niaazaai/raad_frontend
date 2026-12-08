import {useEffect,useRef,useState,type ReactNode} from 'react';
import {motionMode,type ConnectionHint,type DeviceHint} from '../motion-policy';
import {approvedPortrait} from './assets';
import {createPortraitPlayback,type PortraitState} from './playback';
export function AnimatedFacultyPortrait({person,poster,children}:{person:string;poster:string;children:ReactNode}){
 const clip=approvedPortrait(person,poster),wrap=useRef<HTMLDivElement>(null),video=useRef<HTMLVideoElement>(null),controller=useRef<ReturnType<typeof createPortraitPlayback>|null>(null);
 const [load,setLoad]=useState(false),[state,setState]=useState<PortraitState>('poster'),[frame,setFrame]=useState(false),[canReplay,setCanReplay]=useState(false),inView=useRef(false),active=useRef(true);
 useEffect(()=>{
  if(!clip||!wrap.current||typeof IntersectionObserver==='undefined')return;
  const n=navigator as Navigator&DeviceHint&{connection?:ConnectionHint&EventTarget},reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const update=()=>{const enabled=active.current&&motionMode(reduced.matches,n.connection,n)==='full';if(enabled&&inView.current&&!document.hidden)setLoad(true);controller.current?.update({enabled,inView:inView.current,visible:!document.hidden})};
  const observer=new IntersectionObserver(([entry])=>{inView.current=entry.isIntersecting&&entry.intersectionRatio>=.25;update()},{threshold:[0,.25]});observer.observe(wrap.current);
  document.addEventListener('visibilitychange',update);reduced.addEventListener('change',update);n.connection?.addEventListener('change',update);update();
  return()=>{observer.disconnect();document.removeEventListener('visibilitychange',update);reduced.removeEventListener('change',update);n.connection?.removeEventListener('change',update)};
 },[clip]);
 useEffect(()=>{
  if(!load||!clip||!video.current)return;
  const media=video.current;let replayTimer:ReturnType<typeof setTimeout>|undefined;
  const playback=createPortraitPlayback(media,s=>{setState(s);if(s==='playing'){setFrame(true);clearTimeout(loadTimer)}if(s==='complete'){clearTimeout(loadTimer);replayTimer=setTimeout(()=>setCanReplay(true),25000)}if(s==='blocked'||s==='failed')setFrame(false)});controller.current=playback;
  const ready=()=>playback.firstFrame(),ended=()=>playback.ended(),failed=()=>playback.fail();
  media.addEventListener('playing',ready);media.addEventListener('loadeddata',ready);media.addEventListener('ended',ended);media.addEventListener('error',failed);
  const n=navigator as Navigator&DeviceHint&{connection?:ConnectionHint};
  playback.update({enabled:active.current&&motionMode(matchMedia('(prefers-reduced-motion: reduce)').matches,n.connection,n)==='full',inView:inView.current,visible:!document.hidden});
  const loadTimer=setTimeout(()=>{if(playback.state==='loading')playback.fail()},12000);
  return()=>{clearTimeout(replayTimer);clearTimeout(loadTimer);playback.dispose();controller.current=null;media.removeEventListener('playing',ready);media.removeEventListener('loadeddata',ready);media.removeEventListener('ended',ended);media.removeEventListener('error',failed);media.removeAttribute('src');media.querySelectorAll('source').forEach(s=>s.removeAttribute('src'));media.load()};
 },[load,clip]);
 if(!clip)return <>{children}</>;
 const moving=state==='playing'||state==='loading';
 const toggle=()=>{
  if(state==='complete'){setCanReplay(false);void controller.current?.replay();return}
  if(moving){active.current=false;controller.current?.pause();return}
  active.current=true;
  const n=navigator as Navigator&DeviceHint&{connection?:ConnectionHint};
  controller.current?.update({enabled:motionMode(matchMedia('(prefers-reduced-motion: reduce)').matches,n.connection,n)==='full',inView:inView.current,visible:!document.hidden});
 };
 return <div ref={wrap} className="living-portrait" data-state={state} data-frame={frame?'ready':'pending'}>
  {children}
  {load&&<video ref={video} muted playsInline preload="metadata" poster={poster} aria-hidden="true" tabIndex={-1}>{clip.sources.map(s=><source key={s.src} src={s.src} type={s.type}/>)}</video>}
  {load&&state!=='failed'&&state!=='blocked'&&<button className="living-portrait-control" type="button" disabled={state==='complete'&&!canReplay} onClick={toggle} onKeyDown={e=>{if(e.key==='Escape'){active.current=false;controller.current?.pause()}}}>{state==='complete'?'Replay greeting':moving?'Pause greeting':'Resume greeting'}</button>}
 </div>;
}
