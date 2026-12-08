import {MOTION,motionTheme} from './motion/tokens';
export type ConnectionHint={effectiveType?:string;saveData?:boolean;downlink?:number};
export type MotionMode='full'|'lite'|'reduced';
export type DeviceHint={deviceMemory?:number;hardwareConcurrency?:number};
export function motionMode(reduced:boolean,connection?:ConnectionHint,device?:DeviceHint):MotionMode{
  const limitedDevice=!!((device?.deviceMemory&&device.deviceMemory<=4)||(device?.hardwareConcurrency&&device.hardwareConcurrency<=4));
  return reduced?'reduced':connection?.saveData||/^(slow-)?2g$/.test(connection?.effectiveType||'')||limitedDevice?'lite':'full';
}
export function isPageNavigation(current:string,target:string){
  try{const a=new URL(current),b=new URL(target,a);return a.origin===b.origin&&(a.pathname!==b.pathname||a.search!==b.search)}catch{return false}
}
export function transitionSettings(mode:MotionMode,path:string,initial=false,appearance='light'){
  const family=pageMotionFamily(path);
  if(mode==='reduced')return {duration:120,exit:0,distance:0,stagger:false,family};
  if(mode==='lite')return {duration:280,exit:120,distance:2,stagger:false,family};
  const theme=motionTheme(appearance),calm=family==='support'||family==='reading';
  return {duration:initial&&family==='home'?MOTION.slow:calm?520:theme.enter,exit:theme.exit,distance:calm?6:family==='people'?12:Math.round(10+10*theme.intensity),stagger:!calm,family};
}
export function pageMotionFamily(path:string){
  if(path==='/')return 'home';
  if(path.startsWith('/contact')||path.startsWith('/help-center')||path.startsWith('/student-portal'))return 'support';
  if(path.includes('/papers/')||path.endsWith('-policy'))return 'reading';
  if(path.startsWith('/qualifications'))return 'progression';
  if(path.startsWith('/courses'))return 'courses';
  if(path.startsWith('/success-stories')||path.startsWith('/events-reports'))return 'stories';
  if(/faculty|staff|people|founders|team/.test(path))return 'people';
  return 'editorial';
}
export function canPrefetch(connection?:ConnectionHint){return motionMode(false,connection)==='full'&&(!connection?.downlink||connection.downlink>=1.5)}
