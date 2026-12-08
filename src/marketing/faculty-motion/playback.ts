export type PortraitState='poster'|'loading'|'playing'|'paused'|'complete'|'blocked'|'failed';
export type PortraitContext={visible:boolean;inView:boolean;enabled:boolean};
type Media={play:()=>Promise<void>;pause:()=>void;load:()=>void;currentTime:number;readyState:number};
/** A single gesture per visit; no looping or background playback. */
export function createPortraitPlayback(media:Media,changed:(state:PortraitState)=>void,now=()=>performance.now()){
 let state:PortraitState='poster',context:PortraitContext={visible:false,inView:false,enabled:false},disposed=false,started=false,completedAt=-Infinity,attempt=0;
 const set=(next:PortraitState)=>{if(!disposed){state=next;changed(next)}};
 const allowed=()=>context.visible&&context.inView&&context.enabled&&!disposed;
 async function play(replay=false){
  if(!allowed()||['blocked','failed'].includes(state))return false;
  if(replay){if(state!=='complete'||now()-completedAt<25000)return false;media.currentTime=0;started=false}
  else if(started&&state!=='paused')return false;
  started=true;set('loading');const ticket=++attempt;
  try{await media.play();if(disposed||ticket!==attempt||!allowed()){media.pause();return false}set(media.readyState>=2?'playing':'loading');return true}
  catch{if(disposed||ticket!==attempt)return false;media.pause();set('blocked');return false}
 }
 return {
  get state(){return state},
  update(next:PortraitContext){context=next;if(!allowed()){attempt++;media.pause();if(state==='playing'||state==='loading')set('paused');return}if(state==='poster'||state==='paused')void play()},
  firstFrame(){if(allowed()&&state==='loading')set('playing')},
  ended(){if(disposed)return;media.pause();completedAt=now();set('complete')},
  fail(){attempt++;media.pause();set('failed')},
  pause(){attempt++;media.pause();context={...context,enabled:false};if(state==='playing'||state==='loading')set('paused')},
  replay(){return play(true)},
  dispose(){disposed=true;attempt++;media.pause();media.currentTime=0},
 };
}
