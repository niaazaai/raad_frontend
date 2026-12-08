import {MOTION} from './tokens';
import {CONSENT_KEY,APPEARANCE_KEY} from '../consent-policy';
export const INTRO_SESSION_KEY='raad-intro-seen-v1';
/** Runs before paint. Failure leaves all semantic content visible and usable. */
export const motionBootstrap=`(function(){
 var root=document.documentElement,theme='motion',seen=false,reduced=false,lite=false;
 try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(CONSENT_KEY)})||'null');
 if(c&&c.version===1&&c.choice==='all'&&c.preferences===true&&typeof c.updated==='string'){
 var saved=localStorage.getItem(${JSON.stringify(APPEARANCE_KEY)});if(['light','dark','fusion','motion'].indexOf(saved)>=0)theme=saved;}}
 catch(e){} root.dataset.appearance=theme;
 try{reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;var n=navigator,c=n.connection;
 lite=!!((c&&(c.saveData||/^(slow-)?2g$/.test(c.effectiveType||'')))||(n.deviceMemory&&n.deviceMemory<=4)||(n.hardwareConcurrency&&n.hardwareConcurrency<=4));}catch(e){}
 root.dataset.motion=reduced?'reduced':lite?'lite':'full';root.dataset.cinematic='ready';
 try{seen=sessionStorage.getItem(${JSON.stringify(INTRO_SESSION_KEY)})==='1';sessionStorage.setItem(${JSON.stringify(INTRO_SESSION_KEY)},'1');}catch(e){seen=!!window.__raadIntroSeen;}window.__raadIntroSeen=true;
 var duration=seen||reduced?0:lite?${MOTION.introLite}:${MOTION.intro};
 var now=performance.now();root.dataset.introUntil=String(now+duration);root.dataset.intro=duration?'playing':'complete';
 root.style.setProperty('--intro-duration',duration+'ms');
 var finished=false,timer=0;
 function finish(){if(finished)return;finished=true;clearTimeout(timer);root.dataset.intro='complete';root.dataset.introUntil='0';window.dispatchEvent(new Event('raad:intro-complete'));document.removeEventListener('pointerdown',finish,true);document.removeEventListener('keydown',finish,true);document.removeEventListener('wheel',finish,true);window.removeEventListener('pagehide',finish);}
 if(duration){document.addEventListener('pointerdown',finish,{once:true,capture:true,passive:true});document.addEventListener('keydown',finish,{once:true,capture:true});document.addEventListener('wheel',finish,{once:true,capture:true,passive:true});window.addEventListener('pagehide',finish,{once:true});timer=setTimeout(finish,duration);}
})();`;
