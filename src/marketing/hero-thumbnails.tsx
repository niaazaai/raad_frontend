import {ResponsiveImage} from './responsive-image';


export function HeroThumbnails({slides,index,onSelect,paused,onPause,reduced=false}:{slides:{src:string;label:string}[];index:number;onSelect:(index:number)=>void;paused:boolean;onPause:()=>void;reduced?:boolean}){
 return <div className="hero-thumbnail-controls"><div className="hero-thumbnails" role="group" aria-label="Choose a hero slide">{slides.map((slide,i)=><button type="button" key={slide.src} className="hero-thumbnail" aria-label={`Slide ${i+1}: ${slide.label}`} aria-current={i===index?'true':undefined} onClick={()=>onSelect(i)} title={slide.label}><ResponsiveImage src={slide.src} alt="" width={52} height={52} loading="lazy" decoding="async"/></button>)}</div><button type="button" className="hero-motion-access" aria-pressed={paused} disabled={reduced} onClick={onPause}>{paused?'Resume automatic slides':'Pause automatic slides'}</button></div>;
}
