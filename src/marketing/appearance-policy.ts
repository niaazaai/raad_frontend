/** Keep stored identifiers stable while updating the names visitors see. */
export const appearances = [
  {id:'motion', name:'Raad Dynamic', description:'Layered depth, subtle motion and immersive visuals'},
  {id:'light', name:'Light Mode', description:'Clean, bright surfaces with maximum clarity'},
  {id:'dark', name:'Dark Mode', description:'Deep navy tones with comfortable contrast'},
  {id:'fusion', name:'Raad Signature', description:'A refined blend of Raad blue and purple'},
] as const;

export function pageAtmosphere(path:string) {
  const family=path==='/'?'home':path.includes('/papers/')?'paper':path.startsWith('/about')?'about':path.startsWith('/contact')?'contact':path.startsWith('/courses')?'courses':path.startsWith('/qualifications')?'qualification':path.startsWith('/help-center')||path.startsWith('/student-portal')?'support':'general';
  // Stable variations avoid layout changes on hydration and on Back/Forward.
  const composition=Array.from(path).reduce((value,char)=>(value+char.charCodeAt(0))%3,0);
  return {family,composition};
}
