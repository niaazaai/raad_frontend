import {usePathname} from '@/marketing/shims/next-navigation';
import {portraitClips,approvedPortrait} from './faculty-motion/assets';
import {pageAtmosphere} from './appearance-policy';

/** Abstract interface surfaces only; photographs stay in their original files. */
export function PageAtmosphere(){
  const path=usePathname()||'/',scene=pageAtmosphere(path);
  return <div className="page-atmosphere" data-calm={portraitClips.some(c=>path==='/about/people/'+c.person&&approvedPortrait(c.person,c.poster))?true:undefined} data-family={scene.family} data-composition={scene.composition} aria-hidden="true"><div className="ambient-layer ambient-blue"><span/></div><div className="ambient-layer ambient-purple"><span/></div><div className="ambient-layer ambient-fold"><span/></div></div>;
}
