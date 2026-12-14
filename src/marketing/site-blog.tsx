import {ResponsiveImage} from './responsive-image';


import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Pause,Play} from 'lucide-react';
import {Carousel,CarouselContent,CarouselItem,type CarouselApi} from '@/marketing/ui/carousel';
import Link from './raad-link';
import {sanitizeHtml} from '@/lib/sanitizeHtml';
import {getPublicItemFromResponse,getPublicListFromResponse,usePublicBlog,usePublicBlogs,type PublicBlog} from '@/hooks';

function blogImage(blog: PublicBlog): string | null {
  return blog.image_signed_url || blog.image_url || null;
}

function blogExcerpt(blog: PublicBlog): string {
  return (blog.description || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
}

function blogDate(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
}

export function BlogCard({blog}:{blog:PublicBlog}){
  const image = blogImage(blog);
  const category = blog.category_label || blog.category || 'Raad';
  return <article className="raad-blog-card">
    <Link href={'/blog/'+blog.id} className="raad-blog-card-link">
      <div className="raad-blog-image">{image ? <ResponsiveImage src={image} alt="" width={600} height={400} loading="lazy" decoding="async"/> : <div className="raad-blog-image-fallback" aria-hidden="true"/>}<span>{category}</span></div>
      <div className="raad-blog-copy"><p className="raad-blog-date">{blogDate(blog.created_at)}</p><h3>{blog.title}</h3><p className="raad-blog-excerpt">{blogExcerpt(blog)}</p><span className="raad-blog-read">Read article</span></div>
    </Link>
  </article>;
}

export function BlogGrid(){
  const query = usePublicBlogs({page: 1, per_page: 12});
  const blogs = useMemo(() => getPublicListFromResponse<PublicBlog>(query.data), [query.data]);
  if (query.isLoading) return <p className="raad-blog-status">Loading articles…</p>;
  if (!blogs.length) return <div className="empty-state"><h2>No articles yet.</h2><p>Published posts from the Raad Blog will appear here.</p></div>;
  return <div className="raad-blog-grid">{blogs.map((blog) => <BlogCard key={blog.id} blog={blog}/>)}</div>;
}

export function HomeBlog(){
  const query = usePublicBlogs({page: 1, per_page: 8});
  const articles = useMemo(() => getPublicListFromResponse<PublicBlog>(query.data), [query.data]);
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
      {query.isLoading ? <p className="raad-blog-status">Loading articles…</p> : articles.length === 0 ? <p className="raad-blog-status">Published articles will appear here.</p> : <Carousel setApi={setApi} opts={{loop:true,align:'start',slidesToScroll:1,inViewThreshold:.6,duration:reduced?0:35}} aria-label="Articles from Raad" className="raad-blog-carousel">
        <CarouselContent className="raad-blog-track" aria-live={running?'off':'polite'}>{articles.map((article,i)=>{
          const outside=!!api&&inView.length>0&&!inView.includes(i);
          return <CarouselItem key={article.id} className="raad-blog-slide" aria-label={`${i+1} of ${articles.length}`} aria-hidden={outside||undefined} inert={outside}><BlogCard blog={article}/></CarouselItem>;
        })}</CarouselContent>
        <div className="raad-blog-controls"><p className="raad-blog-position" aria-live="off"><strong>{String(index+1).padStart(2,'0')}</strong><span> / {String(articles.length).padStart(2,'0')}</span></p><div className="raad-blog-control-buttons"><button type="button" aria-label="Previous articles" onClick={()=>move('previous')} disabled={!scrollable}><ArrowLeft size={19}/></button><button type="button" aria-label="Next articles" onClick={()=>move('next')} disabled={!scrollable}><ArrowRight size={19}/></button><button type="button" aria-label={paused?'Resume automatic articles':'Pause automatic articles'} aria-pressed={paused} onClick={()=>setPaused(value=>!value)} disabled={reduced||!scrollable} title={reduced?'Automatic rotation is off for reduced-motion preference':paused?'Resume automatic rotation':'Pause automatic rotation'}>{paused||reduced?<Play size={18}/>:<Pause size={18}/>}</button></div></div>
      </Carousel>}
    </div>
  </section>;
}

export function LiveBlogArticle({id}:{id:number}){
  const query = usePublicBlog(id);
  const blog = getPublicItemFromResponse<PublicBlog>(query.data);
  if (query.isLoading) return <section className="section"><div className="container"><p className="raad-blog-status">Loading article…</p></div></section>;
  if (!blog) return <section className="section"><div className="container"><h1>Article not found.</h1><p>This post is unpublished or no longer available.</p><Link href="/blog" className="button secondary">Back to Raad Blog</Link></div></section>;
  const image = blogImage(blog);
  const body = blog.description || '';
  const html = /<[a-z][\s\S]*>/i.test(body);
  const meta = [blogDate(blog.created_at), blog.author_name || blog.author, blog.category_label || blog.category].filter(Boolean).join(' · ');
  return <section className="section section-tight"><div className="container raad-blog-article">
    <Link href="/blog" className="eyebrow">RAAD BLOG</Link>
    <h1>{blog.title}</h1>
    {meta ? <p className="raad-blog-date">{meta}</p> : null}
    {image ? <img className="raad-blog-cover" src={image} alt={blog.title}/> : null}
    {html
      ? <div className="article-body" dangerouslySetInnerHTML={{__html: sanitizeHtml(body)}}/>
      : <div className="article-body">{body.split(/\n\n+/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
  </div></section>;
}
