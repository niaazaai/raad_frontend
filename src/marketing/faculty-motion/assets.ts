/** Release only a reviewed, silent portrait clip. The reference is a page video, not a portrait asset. */
export type PortraitClip={person:string;poster:string;approved:boolean;compositionVerified:boolean;silent:boolean;duration:number;sources:{src:string;type:'video/mp4'|'video/webm'}[]};
export const prototypePerson='ahmad-masih-shirzai';
export const prototypeAccepted=false;
export const portraitClips:PortraitClip[]=[{person:prototypePerson,poster:'/assets/v5/ahmad-masih-shirzai.png',approved:false,compositionVerified:false,silent:true,duration:10,sources:[]}];
export function approvedPortrait(person:string,poster:string,clips:PortraitClip[]=portraitClips,accepted=prototypeAccepted):PortraitClip|undefined{
 const c=clips.find(x=>x.person===person&&x.poster===poster);
 if(!c||(!accepted&&person!==prototypePerson)||!c.approved||!c.compositionVerified||!c.silent||c.duration<=0||c.duration>12||!c.sources.length)return undefined;
 if(!c.sources.every(s=>/^\/assets\/faculty-motion\/[a-z0-9-]+\.(mp4|webm)$/.test(s.src)&&s.type===(s.src.endsWith('.webm')?'video/webm':'video/mp4')))return undefined;
 return c;
}
