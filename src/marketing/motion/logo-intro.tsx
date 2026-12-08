import {ResponsiveImage} from '../responsive-image';
import {assets} from '../content/site';
/** The untouched existing mark, on a temporary, noninteractive transition plane. */
export function LogoIntro(){return <div className="raad-cinematic-intro" aria-hidden="true"><div className="intro-ambient"/><div className="intro-light-pass"/><div className="intro-logo-stage"><ResponsiveImage src={assets.logo} width={180} height={180} alt="" decoding="sync" fetchPriority="high"/></div></div>}
