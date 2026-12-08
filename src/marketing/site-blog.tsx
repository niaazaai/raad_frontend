import {ResponsiveImage} from './responsive-image';


import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Pause,Play} from 'lucide-react';
import {Carousel,CarouselContent,CarouselItem,type CarouselApi} from '@/marketing/ui/carousel';
import Link from './raad-link';
import {blogArticles as articles,articlePath,type Article} from './content/site';

// The homepage and archive share the existing published article collection.
// Each article supplies its title, introduction, photograph and full reading page.
export function BlogCard({article}:{article:Article}){
  return <article className="raad-blog-card">
    <Link href={articlePath(article)} className="raad-blog-card-link">
      <div className="raad-blog-image"><ResponsiveImage src={article.image} alt="" width={600} height={400} loading="lazy" decoding="async"/><span>{article.category}</span></div>
      <div className="raad-blog-copy"><p className="raad-blog-date">{article.dateLabel}</p><h3>{article.title}</h3><p className="raad-blog-excerpt">{article.intro}</p><span className="raad-blog-read">Read article</span></div>
    </Link>
  </article>;
}

export function BlogGrid(){return <div className="raad-blog-grid">{articles.map(article=><BlogCard key={article.slug} article={article}/>)}</div>}

export function HomeBlog(){
  const [api,setApi]=useState<CarouselApi>();
  const [index,setIndex]=useState(0),[inView,setInView]=useState<number[]>([]),[scrollable,setScrollable]=useState(false);
  const [paused,setPaused]=useState(false),[hovered,setHovered]=useState(false),[focused,setFocused]=useState(false),[reduced,setReduced]=useState(true),[visible,setVisible]=useState(false);
  const section=useRef<HTMLElement>(null);
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const motionChange=()=>setReduced(media.matches);motionChange();media.addEventListener('change',motionChange);
    let intersects=false;
    const visibilityChange=()=>setVisible(intersects&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{intersects=entry.isIntersecting;visibilityChange()},{threshold:.15});
    if(section.current)observer.observe(section.current);
    document.addEventListener('visibilitychange',visibilityChange);
    return()=>{observer.disconnect();media.removeEventListener('change',motionChange);document.removeEventListener('visibilitychange',visibilityChange)};
  },[]);
  useEffect(()=>{
    if(!api)return;
    const sync=()=>{setIndex(api.selectedScrollSnap());setInView(api.slidesInView());setScrollable(api.canScrollNext()||api.canScrollPrev())};
    sync();api.on('select',sync);api.on('slidesInView',sync);api.on('reInit',sync);
    return()=>{api.off('select',sync);api.off('slidesInView',sync);api.off('reInit',sync)};
  },[api]);
  const running=!!api&&scrollable&&visible&&!paused&&!hovered&&!focused&&!reduced;
  useEffect(()=>{
    if(!running)return;
    const timer=window.setInterval(()=>{if(api?.canScrollNext())api.scrollNext();else api?.scrollTo(0)},6500);
    return()=>window.clearInterval(timer);
  },[api,running,index]);
  const move=(direction:'previous'|'next')=>{
    if(!api)return;
    if(direction==='next'){if(api.canScrollNext())api.scrollNext(reduced);else api.scrollTo(0,reduced)}
    else {if(api.canScrollPrev())api.scrollPrev(reduced);else api.scrollTo(api.scrollSnapList().length-1,reduced)}
  };
  return <section className="section home-blog" id="raad-blog" aria-labelledby="raad-blog-title" ref={section} onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={()=>setFocused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false)}}>
    <div className="container">
      <div className="raad-blog-heading"><div><span className="eyebrow">IDEAS, GUIDANCE & UPDATES</span><h2 id="raad-blog-title">Raad Blog</h2><p>Explore ACCA, FIA and CIA insights, qualification news and stories from our learning community.</p></div><Link href="/blog" className="button secondary">All articles</Link></div>
      <Carousel setApi={setApi} opts={{loop:true,align:'start',slidesToScroll:1,inViewThreshold:.6,duration:reduced?0:35}} aria-label="Articles from Raad" className="raad-blog-carousel">
        <CarouselContent className="raad-blog-track" aria-live={running?'off':'polite'}>{articles.map((article,i)=>{
          const outside=!!api&&inView.length>0&&!inView.includes(i);
          return <CarouselItem key={article.slug} className="raad-blog-slide" aria-label={`${i+1} of ${articles.length}`} aria-hidden={outside||undefined} inert={outside}><BlogCard article={article}/></CarouselItem>;
        })}</CarouselContent>
        <div className="raad-blog-controls"><p className="raad-blog-position" aria-live="off"><strong>{String(index+1).padStart(2,'0')}</strong><span> / {String(articles.length).padStart(2,'0')}</span></p><div className="raad-blog-control-buttons"><button type="button" aria-label="Previous articles" onClick={()=>move('previous')} disabled={!scrollable}><ArrowLeft size={19}/></button><button type="button" aria-label="Next articles" onClick={()=>move('next')} disabled={!scrollable}><ArrowRight size={19}/></button><button type="button" aria-label={paused?'Resume automatic articles':'Pause automatic articles'} aria-pressed={paused} onClick={()=>setPaused(value=>!value)} disabled={reduced||!scrollable} title={reduced?'Automatic rotation is off for reduced-motion preference':paused?'Resume automatic rotation':'Pause automatic rotation'}>{paused||reduced?<Play size={18}/>:<Pause size={18}/>}</button></div></div>
      </Carousel>
    </div>
  </section>;
}
