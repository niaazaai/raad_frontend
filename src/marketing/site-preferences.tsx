import React,{createContext,useContext,useEffect,useLayoutEffect,useState,useSyncExternalStore} from 'react';
import Link from './raad-link';
import {ShieldCheck,Check} from 'lucide-react';
import {createConsent,type Consent,type ConsentChoice} from './consent-policy';
import {getPreferences,getServerPreferences,subscribePreferences,savePreferences} from './preference-store';
const Context=createContext<{theme:string;setTheme:(theme:string)=>void;consent:Consent|null;choose:(choice:ConsentChoice)=>void;open:boolean;setOpen:(open:boolean)=>void;storageError:boolean}>({theme:'motion',setTheme:()=>{},consent:null,choose:()=>{},open:false,setOpen:()=>{},storageError:false});
export const usePreferences=()=>useContext(Context);
export function PreferencesProvider({children}:{children:React.ReactNode}){
 const {theme,consent,storageError}=useSyncExternalStore(subscribePreferences,getPreferences,getServerPreferences);
 const [open,setOpen]=useState(false);
 useEffect(()=>{if(consent)return;const timer=window.setTimeout(()=>setOpen(true),3000);return()=>window.clearTimeout(timer)},[consent]);
 useLayoutEffect(()=>{document.documentElement.dataset.appearance=theme},[theme]);
 function setTheme(value:string){if(!['light','dark','fusion','motion'].includes(value)||value===theme)return;window.dispatchEvent(new CustomEvent('raad:appearance-change',{detail:{from:theme,to:value}}));savePreferences(value,consent)}
 function choose(choice:ConsentChoice){savePreferences(theme,createConsent(choice));setOpen(false)}
 return <Context.Provider value={{theme,setTheme,consent,choose,open,setOpen,storageError}}>{children}</Context.Provider>;
}
export function CookiePreferencesButton(){const {setOpen}=usePreferences();return <button type="button" className="cookie-settings-link" onClick={()=>setOpen(true)}>Cookie preferences</button>}
export function CookieBanner(){const {open,choose,storageError}=usePreferences();if(!open)return null;return <section className="cookie-banner" aria-label="Your privacy choices"><div className="cookie-glow" aria-hidden="true"/><div className="cookie-heading"><span className="cookie-icon"><ShieldCheck size={24}/></span><div><span className="eyebrow">YOUR VISIT. YOUR CHOICE.</span><h2>A little choice goes a long way.</h2></div></div><p>We save essential privacy choices. With your permission, we’ll also remember your preferred appearance. This website has no advertising or analytics trackers.</p><div className="cookie-policy-links"><Link href="/cookie-policy">Cookie policy</Link><Link href="/privacy-policy">Privacy policy</Link></div>{storageError&&<p role="status">Your browser blocks saving preferences. Your choice will apply to this visit.</p>}<div className="cookie-actions"><button onClick={()=>choose('all')} className="button primary">Accept all<Check size={16}/></button><button onClick={()=>choose('rejected')} className="button secondary">Reject optional</button><button onClick={()=>choose('essential')} className="button secondary">Essentials only</button></div></section>}
