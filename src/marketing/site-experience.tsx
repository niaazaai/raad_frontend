
import React, {useEffect, useRef, useState} from 'react';
import Link from './raad-link';
import {PreferencesProvider,usePreferences,CookieBanner} from './site-preferences';
import { ArrowUpRight, Sun, Moon, Palette, Orbit, ChevronRight} from 'lucide-react';
import {faculty,staff} from './content/site';
import {NavigationMenu as MenuPrimitive} from 'radix-ui';

import {appearances} from './appearance-policy';
import {SectionMotion} from './section-motion';
const appearanceIcons={light:Sun,dark:Moon,fusion:Palette,motion:Orbit};

export function ExperienceProvider({children}:{children:React.ReactNode}) {
  return <PreferencesProvider>{children}<CookieBanner/><SectionMotion/></PreferencesProvider>;
}

export function AppearanceSwitch() {
  const {theme,setTheme}=usePreferences();
  const selected=appearances.find(a=>a.id===theme)||appearances[0];
  const next=appearances[(appearances.indexOf(selected)+1)%appearances.length];
  const Symbol=appearanceIcons[selected.id];
  return <button type="button" className="appearance-trigger" data-appearance-mode={selected.id} aria-label={`Appearance: ${selected.name}. Switch to ${next.name}`} title={`${selected.name} · Switch to ${next.name}`} onClick={()=>setTheme(next.id)}><Symbol key={selected.id} size={20} aria-hidden="true"/></button>;
}

export function TeamSubmenu() {
  const [active,setActive]=useState('');
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const groups=[{id:'faculty',name:'Faculty',description:'Our lecturers and mentors',list:faculty},{id:'staff',name:'The Team Behind Your Success',description:'Your student support team',list:staff}];
  function open(id:string){clearTimeout(timer.current);setActive(id)}
  return <div className="team-submenu"><p className="menu-heading">MEET OUR TEAM</p><MenuPrimitive.Sub value={active} onValueChange={setActive} orientation="vertical" className="team-flyout-root" onPointerLeave={()=>{timer.current=setTimeout(()=>setActive(''),240)}} onPointerEnter={()=>clearTimeout(timer.current)}><MenuPrimitive.List className="team-flyout-list">{groups.map(g=><MenuPrimitive.Item key={g.id} value={g.id} className="team-flyout-item"><MenuPrimitive.Trigger className="team-flyout-trigger" onPointerEnter={e=>{if(e.pointerType!=='touch')open(g.id)}}><span><strong>{g.name}</strong><small>{g.description}</small></span><ChevronRight size={17}/></MenuPrimitive.Trigger><MenuPrimitive.Content className="team-flyout-content" onEscapeKeyDown={e=>{e.stopPropagation();setActive('')}}><div className="glass-ribbons" aria-hidden="true"><i/><i/></div><MenuPrimitive.Link asChild><Link className="team-directory-link" href={'/about/'+g.id}>Explore {g.id==='faculty'?'all faculty':'the staff directory'}<ArrowUpRight size={17}/></Link></MenuPrimitive.Link><div className="team-profile-links">{g.list.map(p=><MenuPrimitive.Link asChild key={p.slug}><Link href={'/about/people/'+p.slug}>{p.name}<ChevronRight size={14}/></Link></MenuPrimitive.Link>)}</div></MenuPrimitive.Content></MenuPrimitive.Item>)}</MenuPrimitive.List></MenuPrimitive.Sub></div>;
}

export {HomeHero as HeroSlider,heroSlides} from './home-hero';
