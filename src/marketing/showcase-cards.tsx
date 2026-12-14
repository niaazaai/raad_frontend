import {ResponsiveImage} from './responsive-image';


import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowLeft,ArrowRight,ArrowUpRight,Pause,Play} from 'lucide-react';
import {Carousel,CarouselContent,CarouselItem,type CarouselApi} from '@/marketing/ui/carousel';
import Link from './raad-link';

export type ShowcaseCardData={
  image:{src:string;alt:string;width:number;height:number;position?:string};
  category:string;
  eyebrow?:string;
  title:string;
  description?:ReactNode;
  detail?:ReactNode;
  cta:string;
  href:string;
  label?:string;
  theme?:'light'|'dark';
};
export type ShowcaseItem={id:string;label:string;card:ShowcaseCardData;readingText?:string};

/** The same content card works in a carousel or a searchable directory. */
export function ShowcaseCard({card,active=true,tabIndex,heading:Heading='h3',id}:{card:ShowcaseCardData;active?:boolean;tabIndex?:number;heading?:'h2'|'h3';id?:string}){
  return <Link href={card.href} id={id} className="showcase-card" data-active={active} data-card-theme={card.theme} tabIndex={tabIndex} aria-label={card.label} draggable={false}>
    <div className="showcase-photo">
      <ResponsiveImage src={card.image.src} alt={card.image.alt} width={card.image.width} height={card.image.height} style={{objectPosition:card.image.position||'50% 32%'}} loading="lazy" decoding="async" draggable={false}/>
      <span className="showcase-category">{card.category}</span>
    </div>
    <div className="showcase-copy">
      <div className="showcase-copy-body">
        {card.eyebrow&&<span className="showcase-eyebrow">{card.eyebrow}</span>}
        <Heading>{card.title}</Heading>
        {card.detail}
        {card.description&&<p className="showcase-description">{card.description}</p>}
      </div>
      <span className="showcase-cta">{card.cta}<ArrowUpRight size={19} aria-hidden="true"/></span>
    </div>
  </Link>;
}

export function readingDuration(item:ShowcaseItem){
  const words=[item.card.eyebrow,item.card.title,item.readingText].filter(Boolean).join(' ').trim().split(/\s+/).length;
  return words>28?5000:words>18?4000:3200;
}

/** Embla supplies snapping/dragging; a single resumable clock owns rotation and progress. */
export function CardCarousel({items,label,itemLabel='card',rotationLabel=label}:{items:ShowcaseItem[];label:string;itemLabel?:string;rotationLabel?:string}){
  const [api,setApi]=useState<CarouselApi>();
  const [index,setIndex]=useState(0),[inView,setInView]=useState<number[]>([0]);
  const [reduced,setReduced]=useState(true),[visible,setVisible]=useState(false);
  const [hover,setHover]=useState(false),[focus,setFocus]=useState(false),[dragging,setDragging]=useState(false);
  const [paused,setPaused]=useState(false),[cooling,setCooling]=useState(false),[settled,setSettled]=useState(true);
  const [cycle,setCycle]=useState(0);
  const host=useRef<HTMLDivElement>(null),fill=useRef<HTMLSpanElement>(null);
  const clock=useRef({elapsed:0,generation:0}),resumeTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const resetClock=useCallback(()=>{clock.current={elapsed:0,generation:clock.current.generation+1};setCycle(v=>v+1)},[]);
  const hold=useCallback(()=>{
    clearTimeout(resumeTimer.current);setCooling(true);
    resumeTimer.current=setTimeout(()=>setCooling(false),1400);
  },[]);
  useEffect(()=>()=>clearTimeout(resumeTimer.current),[]);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setReduced(media.matches);update();media.addEventListener('change',update);
    let intersecting=false;
    const visibility=()=>setVisible(intersecting&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{intersecting=entry.isIntersecting;visibility()},{threshold:.35});
    if(host.current)observer.observe(host.current);
    document.addEventListener('visibilitychange',visibility);
    const release=()=>setDragging(false);window.addEventListener('blur',release);
    return()=>{observer.disconnect();media.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',release)};
  },[]);
  useEffect(()=>{
    if(!api)return;
    const select=()=>{setIndex(api.selectedScrollSnap());setSettled(reduced);resetClock()};
    const view=()=>setInView(api.slidesInView());
    const settle=()=>setSettled(true);
    const down=()=>{setDragging(true);hold()};
    const up=()=>{setDragging(false);hold();resetClock()};
    const reinit=()=>{select();view();settle()};
    reinit();api.on('select',select).on('slidesInView',view).on('settle',settle).on('pointerDown',down).on('pointerUp',up).on('reInit',reinit);
    return()=>{api.off('select',select).off('slidesInView',view).off('settle',settle).off('pointerDown',down).off('pointerUp',up).off('reInit',reinit)};
  },[api,reduced,hold,resetClock]);
  const delay=items[index]?readingDuration(items[index]):4000;
  const rotating=!!api&&items.length>1&&visible&&!reduced&&!paused&&!hover&&!focus&&!dragging&&!cooling;
  const running=rotating&&settled;
  useEffect(()=>{
    const bar=fill.current;
    const fraction=Math.min(clock.current.elapsed/delay,1);
    if(bar)bar.style.transform=`scaleX(${fraction})`;
    if(!running||!api)return;
    const started=performance.now(),generation=clock.current.generation;
    const remaining=Math.max(0,delay-clock.current.elapsed);
    const animation=bar?.animate([{transform:`scaleX(${fraction})`},{transform:'scaleX(1)'}],{duration:remaining,easing:'linear',fill:'forwards'});
    const timer=setTimeout(()=>api.scrollNext(),remaining);
    return()=>{
      clearTimeout(timer);
      if(clock.current.generation===generation){
        clock.current.elapsed=Math.min(delay,clock.current.elapsed+performance.now()-started);
        if(bar)bar.style.transform=`scaleX(${clock.current.elapsed/delay})`;
      }
      animation?.cancel();
    };
  },[api,index,delay,running,cycle]);
  const go=useCallback((target:number)=>{
    if(!api)return;
    hold();resetClock();
    const next=(target+items.length)%items.length;
    if(next!==api.selectedScrollSnap())api.scrollTo(next,reduced);
  },[api,hold,resetClock,items.length,reduced]);
  if(!items.length)return null;
  return <div ref={host} className="showcase-shell" data-running={running} data-reduced={reduced} data-active-index={index} data-duration={delay}
    onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(true)}}
    onPointerLeave={e=>{if(e.pointerType==='mouse'){setHover(false);hold()}}}
    onPointerCancel={()=>{setDragging(false);hold()}}
    onFocusCapture={e=>{if(e.target.matches(':focus-visible'))setFocus(true)}}
    onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget)){setFocus(false);hold()}}}>
    <Carousel setApi={setApi} opts={{loop:items.length>3,align:'start',duration:reduced?0:38,breakpoints:{'(min-width:1100px)':{align:'center'}}}}
      className="showcase-carousel" aria-label={label} tabIndex={0} onKeyDownCapture={e=>{
        if(e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement)return;
        const target=e.key==='ArrowLeft'?index-1:e.key==='ArrowRight'?index+1:e.key==='Home'?0:e.key==='End'?items.length-1:null;
        if(target===null)return;
        e.preventDefault();go(target);
        if((e.target as Element).closest('.showcase-card'))requestAnimationFrame(()=>api?.slideNodes()[api.selectedScrollSnap()]?.querySelector<HTMLElement>('a')?.focus({preventScroll:true}));
      }}>
      <CarouselContent className="showcase-track">{items.map((item,i)=>{
        const available=i===index||inView.includes(i);
        return <CarouselItem key={item.id} className="showcase-slide" aria-label={`${i+1} of ${items.length}: ${item.label}`} aria-hidden={!available} inert={!available}
          onFocusCapture={()=>{if(api&&i!==api.selectedScrollSnap())go(i)}}>
          <ShowcaseCard card={item.card} active={i===index} tabIndex={available?0:-1}/>
        </CarouselItem>;
      })}</CarouselContent>
      <div className="showcase-controls">
        <div className="showcase-pagination" role="group" aria-label={`Choose a ${itemLabel}`}>
          {items.map((item,i)=><button type="button" key={item.id} data-near={Math.abs(index-i)<=1||i===0||i===items.length-1} aria-label={`Show ${itemLabel} ${i+1}: ${item.label}`} aria-current={i===index?'true':undefined} onClick={()=>go(i)}>
            <span className="showcase-pagination-line"><span key={i===index?cycle:'idle'} ref={i===index?fill:undefined}/></span>
          </button>)}
        </div>
        <span className="showcase-counter" aria-live={rotating?'off':'polite'} aria-atomic="true">{String(index+1).padStart(2,'0')}<span> / {String(items.length).padStart(2,'0')}</span></span>
        <div className="showcase-buttons">
          <button type="button" onClick={()=>go(index-1)} aria-label={`Previous ${itemLabel}`} disabled={items.length<2}><ArrowLeft size={19}/></button>
          <button type="button" onClick={()=>{setPaused(v=>!v);hold()}} aria-label={`${paused?'Resume':'Pause'} ${rotationLabel}`} aria-pressed={paused} disabled={reduced||items.length<2}
            title={reduced?'Automatic movement is off for your reduced-motion preference':paused?'Resume automatic rotation':'Pause automatic rotation'}>{paused||reduced?<Play size={16}/>:<Pause size={16}/>}</button>
          <button type="button" onClick={()=>go(index+1)} aria-label={`Next ${itemLabel}`} disabled={items.length<2}><ArrowRight size={19}/></button>
        </div>
      </div>
    </Carousel>
  </div>;
}
