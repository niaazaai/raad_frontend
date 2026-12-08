/** One timing and intensity source for CSS and the native animation timelines. */
export const MOTION={
  fast:160,interaction:260,menu:260,normal:520,slow:740,theme:620,stagger:65,wordStagger:45,
  filter:320,filterExit:140,perspective:1200,tiltX:1.5,tiltY:2,
  intro:900,introLite:240,introHandoff:620,pendingAfter:420,veilLimit:1000,routeLimit:12000,
  ease:'cubic-bezier(.22,1,.36,1)',exitEase:'cubic-bezier(.55,0,.8,.35)',
  standardEase:'cubic-bezier(.2,.75,.2,1)',
} as const;
export const MOTION_THEMES={
  light:{intensity:.55,exit:250,enter:560,ambient:34},
  dark:{intensity:.65,exit:250,enter:580,ambient:32},
  fusion:{intensity:.8,exit:260,enter:600,ambient:30},
  motion:{intensity:1,exit:260,enter:620,ambient:28},
} as const;
export type AppearanceId=keyof typeof MOTION_THEMES;
export function motionTheme(value:string|undefined){return MOTION_THEMES[value as AppearanceId]||MOTION_THEMES.light}
export const motionTokenCss=`:root{--motion-fast:${MOTION.fast}ms;--motion-interaction:${MOTION.interaction}ms;--motion-menu:${MOTION.menu}ms;--motion-normal:${MOTION.normal}ms;--motion-slow:${MOTION.slow}ms;--motion-theme:${MOTION.theme}ms;--ease-cinematic:${MOTION.ease};--ease-exit:${MOTION.exitEase};--ease-standard:${MOTION.standardEase};--stagger-small:${MOTION.wordStagger}ms;--stagger-normal:${MOTION.stagger}ms;--motion-intensity:.55;--perspective-standard:${MOTION.perspective}px;--depth-small:4px;--depth-medium:8px;--reveal-small:12px;--reveal-medium:24px;--parallax-small:4px;--parallax-medium:8px;--parallax-large:12px;--intro-duration:${MOTION.intro}ms;--layer-header:50;--layer-dropdown:60;--layer-route:80;--layer-modal:120;--layer-assistant:140}`+
  Object.entries(MOTION_THEMES).map(([id,t])=>`html[data-appearance=${id}]{--motion-intensity:${t.intensity};--ambient-period:${t.ambient}s;--hero-zoom:${1.025+.012*t.intensity};--motion-enter:${t.enter}ms;--motion-exit:${t.exit}ms}`).join('');
