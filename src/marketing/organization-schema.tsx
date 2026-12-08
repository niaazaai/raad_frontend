import {usePathname} from '@/marketing/shims/next-navigation';
import {organization} from './seo-data';

/** Match approved homepage and Courses branding without changing other routes. */
export function OrganizationSchema(){
  const path=usePathname()||'/';
  const home=path==='/'||path==='/courses'||path.startsWith('/courses/');
  const data=home?{...organization,name:'Raad'}:organization;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>;
}
