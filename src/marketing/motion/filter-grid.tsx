import {Children,Component,createRef,isValidElement,type ReactNode} from 'react';
import {animateTracked,cancelAnimations,currentMotion,type AnimationBag} from './runtime';
import {MOTION} from './tokens';

type Props={className:string;children:ReactNode};
type Position={left:number;top:number;width:number;height:number};
type Snapshot={positions:Map<string,Position>;ghosts:{node:HTMLElement;position:Position}[];height:number};
const keys=(children:ReactNode)=>Children.toArray(children).map((child,i)=>isValidElement(child)?String(child.key??i):String(i));

/** FLIP measures before React changes the list. Existing keys keep their places;
 * removed cards become inert, short-lived visual copies, never duplicate links. */
export class FilterGrid extends Component<Props>{
 root=createRef<HTMLDivElement>();
 animations:AnimationBag=new Set();
 ghosts:HTMLElement[]=[];
 timer:ReturnType<typeof setTimeout>|undefined;
 media:MediaQueryList|undefined;
 clear=()=>{clearTimeout(this.timer);cancelAnimations(this.animations);this.ghosts.forEach(node=>node.remove());this.ghosts=[];if(this.root.current){delete this.root.current.dataset.filterAnimating;this.root.current.style.removeProperty('min-height')}};
 hidden=()=>{if(document.hidden)this.clear()};
 componentDidMount(){this.media=matchMedia('(prefers-reduced-motion: reduce)');this.media.addEventListener('change',this.clear);document.addEventListener('visibilitychange',this.hidden);window.addEventListener('raad:navigation-start',this.clear)}
 componentWillUnmount(){this.clear();this.media?.removeEventListener('change',this.clear);document.removeEventListener('visibilitychange',this.hidden);window.removeEventListener('raad:navigation-start',this.clear)}
 getSnapshotBeforeUpdate(previous:Props):Snapshot|null{
  const oldKeys=keys(previous.children),newKeys=keys(this.props.children);
  if(oldKeys.join('|')===newKeys.join('|'))return null;
  this.clear();const grid=this.root.current;
  if(!grid||currentMotion()==='reduced'||document.hidden)return null;
  const rect=grid.getBoundingClientRect(),positions=new Map<string,Position>(),ghosts:Snapshot['ghosts']=[];
  // One batch of geometry reads; copy only outgoing cards near the viewport.
  const children=Array.from(grid.children) as HTMLElement[];
  const rectangles=children.map(node=>node.getBoundingClientRect());
  children.forEach((node,i)=>{
   const r=rectangles[i],position={left:r.left-rect.left,top:r.top-rect.top,width:r.width,height:r.height},key=oldKeys[i];
   if(!key)return;positions.set(key,position);
   if(!newKeys.includes(key)&&r.bottom>0&&r.top<innerHeight&&ghosts.length<12){
    const copy=node.cloneNode(true) as HTMLElement;
    copy.setAttribute('aria-hidden','true');copy.setAttribute('inert','');copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    copy.querySelectorAll('a,button,input,select,textarea,[tabindex]').forEach(el=>el.setAttribute('tabindex','-1'));
    ghosts.push({node:copy,position});
   }
  });
  return {positions,ghosts,height:rect.height};
 }
 componentDidUpdate(_previous:Props,_state:unknown,snapshot:Snapshot|null){
  const grid=this.root.current;if(!grid||!snapshot)return;
  const mode=currentMotion(),newKeys=keys(this.props.children),children=Array.from(grid.children) as HTMLElement[];
  const base=grid.getBoundingClientRect(),rectangles=children.map(node=>node.getBoundingClientRect());
  grid.dataset.filterAnimating='true';
  children.forEach((node,i)=>{
   const r=rectangles[i],old=snapshot.positions.get(newKeys[i]);
   if(r.bottom<0||r.top>innerHeight+80)return;
   const dx=old?old.left-(r.left-base.left):0,dy=old?old.top-(r.top-base.top):8;
   if(old&&Math.abs(dx)+Math.abs(dy)<1)return;
   const frames=mode==='full'?[{opacity:old?1:0,transform:`translate(${dx}px,${dy}px) scale(${old?1:.985})`},{opacity:1,transform:'translate(0,0) scale(1)'}]:[{opacity:old?.8:0},{opacity:1}];
   animateTracked(node,frames,{duration:mode==='full'?MOTION.filter:180,easing:MOTION.ease,fill:'backwards'},this.animations);
  });
  if(!children.length&&snapshot.ghosts.length)grid.style.minHeight=Math.min(snapshot.height,260)+'px';
  snapshot.ghosts.forEach(({node,position:p})=>{
   Object.assign(node.style,{position:'absolute',left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px',margin:'0',pointerEvents:'none',translate:'none',scale:'none',zIndex:'0'});
   node.dataset.filterGhost='true';grid.appendChild(node);this.ghosts.push(node);
   const a=animateTracked(node,mode==='full'?[{opacity:.7,transform:'scale(1)'},{opacity:0,transform:'scale(.98)'}]:[{opacity:.5},{opacity:0}],{duration:MOTION.filterExit,easing:MOTION.standardEase,fill:'forwards'},this.animations,true);
   if(a)a.onfinish=()=>{node.remove();this.animations.delete(a);a.cancel()};else node.remove();
  });
  this.timer=setTimeout(()=>{this.clear();window.dispatchEvent(new Event('raad:layout-change'))},MOTION.filter+40);
 }
 render(){return <div ref={this.root} className={`${this.props.className} motion-filter-grid`}>{this.props.children}</div>}
}
