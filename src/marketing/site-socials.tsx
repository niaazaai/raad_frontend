import {ResponsiveImage} from './responsive-image';
import {socialLinks} from './content/site';

export function SiteSocialLinks({labels=false}:{labels?:boolean}) {
  return <div className="socials" aria-label="Raad social media">{socialLinks.map(profile=>
    <a key={profile.icon} href={profile.href} target="_blank" rel="noopener noreferrer" aria-label={`Raad on ${profile.label}`} title={profile.label}>
      <ResponsiveImage src={`/assets/v5/social/${profile.icon}.svg`} width={21} height={21} alt=""/>
      {labels&&<span>{profile.label}</span>}
    </a>
  )}</div>;
}
