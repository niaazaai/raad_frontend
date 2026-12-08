import {useEffect,useState,useSyncExternalStore} from 'react';
import {ChevronDown} from 'lucide-react';
const mobileSubscribe=(callback:()=>void)=>{const media=matchMedia('(max-width:760px)');media.addEventListener('change',callback);return()=>media.removeEventListener('change',callback)};
const mobileSnapshot=()=>matchMedia('(max-width:760px)').matches;
export function PaperGuideNav({items,code}:{items:{id:string;label:string}[];code:string}){
 const [active,setActive]=useState(items[0]?.id),[expanded,setExpanded]=useState<boolean|null>(null);const mobile=useSyncExternalStore(mobileSubscribe,mobileSnapshot,()=>false);const open=expanded??!mobile;
 useEffect(()=>{if(!('IntersectionObserver' in window))return;const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);if(visible[0])setActive(visible[0].target.id)},{rootMargin:'-18% 0px -60% 0px',threshold:0});items.forEach(i=>{const el=document.getElementById(i.id);if(el)observer.observe(el)});return()=>observer.disconnect()},[items]);
 return <div className="paper-nav"><span className="eyebrow paper-nav-title">IN THIS GUIDE</span><button type="button" className="paper-nav-toggle" aria-expanded={open} aria-controls={'guide-navigation-'+code} onClick={()=>setExpanded(!open)}>In this {code} guide<ChevronDown size={18}/></button><nav id={'guide-navigation-'+code} aria-label={`On this page: ${code}`} className={open?'is-open':''}>{items.map(i=><a key={i.id} href={'#'+i.id} aria-current={active===i.id?'location':undefined} onClick={()=>setActive(i.id)}>{i.label}</a>)}</nav></div>;
}
