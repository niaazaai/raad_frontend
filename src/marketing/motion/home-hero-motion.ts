export type HeroMotionMode='full'|'lite'|'reduced';
export const HERO_SCENES=[
 {name:'signature',imageX:0,imageY:0,scale:1.04,titleX:0,titleY:22,mask:false,dwell:7800},
 {name:'forward',imageX:24,imageY:0,scale:1.025,titleX:-22,titleY:0,mask:false,dwell:6800},
 {name:'precision',imageX:0,imageY:0,scale:1.02,titleX:0,titleY:16,mask:true,dwell:6800},
 {name:'skills',imageX:0,imageY:22,scale:1.035,titleX:0,titleY:26,mask:false,dwell:6800},
 {name:'achievement',imageX:0,imageY:0,scale:1,titleX:12,titleY:10,mask:true,dwell:6800},
 {name:'community',imageX:-20,imageY:0,scale:1.025,titleX:18,titleY:0,mask:false,dwell:7200},
] as const;

export function heroDirection(from:number,to:number,count=HERO_SCENES.length){
 const forward=(to-from+count)%count,backward=(from-to+count)%count;
 return forward<=backward?1:-1;
}

export function heroEntrance(index:number,direction:number,mobile:boolean,mode:HeroMotionMode){
 const scene=HERO_SCENES[index],distance=mobile?.45:1;
 if(mode==='reduced')return {image:[{opacity:1},{opacity:1}],title:[{opacity:1},{opacity:1}],body:[{opacity:1},{opacity:1}],duration:1,stagger:0};
 if(mode==='lite')return {image:[{opacity:.7},{opacity:1}],title:[{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],body:[{opacity:0},{opacity:1}],duration:320,stagger:60};
 const image:Keyframe[]=[{opacity:.35,transform:`translate3d(${scene.imageX*distance*direction}px,${scene.imageY*distance}px,0) scale(${scene.scale})`,...(index===2?{clipPath:'inset(0 18% 0 0)'}:{})},{opacity:1,transform:'none',...(index===2?{clipPath:'inset(0)'}:{})}];
 const title:Keyframe[]=[{opacity:0,transform:`translate3d(${scene.titleX*distance*direction}px,${scene.titleY*distance}px,0)`,...(scene.mask?{clipPath:'inset(0 0 100% 0)'}:{})},{opacity:1,transform:'none',...(scene.mask?{clipPath:'inset(-8% -2% -8% -2%)'}:{})}];
 const body:Keyframe[]=[{opacity:0,transform:`translateY(${(index===2?0:9)*distance}px)`},{opacity:1,transform:'none'}];
 return {image,title,body,duration:mobile?720:920,stagger:110};
}
