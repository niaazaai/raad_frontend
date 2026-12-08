import {paperCovers,fiaCoverMatches} from './content/paper-covers';
import {ResponsiveImage} from './responsive-image';

type Props={code:string;name:string;decorative?:boolean;priority?:boolean;alt?:string;overrideSrc?:string};

export function PaperArtwork({code,name,decorative=false,priority=false,alt,overrideSrc}:Props){
  const match=fiaCoverMatches[code];
  const cover=paperCovers[match?.illustration??code];
  if(!cover)return null;
  const label=alt??(code+' – '+name);
  return <span className={'paper-artwork'+(match?' paper-artwork-fia':'')} data-paper-artwork={code}
    aria-hidden={decorative||undefined} role={!decorative&&match?'img':undefined} aria-label={!decorative&&match?label:undefined}>
    <ResponsiveImage className="paper-artwork-image" src={overrideSrc??cover.src} alt={match||decorative?'':label}
      width={cover.width} height={cover.height} loading={priority?'eager':'lazy'} decoding="async" fetchPriority={priority?'high':undefined}/>
    {match&&<svg className="paper-artwork-type" viewBox="0 0 800 600" aria-hidden="true" focusable="false">
      <g fontFamily="Arial, Helvetica, sans-serif" textAnchor="start">
        <text x="55" y="91" fontSize="20" fontWeight="700" fill="#104d87">FIA</text>
        <path d="M103 73v22" stroke="#b7b7ce" strokeWidth="2"/>
        <text x="119" y="91" fontSize="18" fill="#34455e">Foundations in Accountancy</text>
        <text x="50" y="234" fontSize="118" fontWeight="700" fill="#084b89">{code}</text>
        <path d="M55 264h70" stroke="#552383" strokeWidth="5"/>
        <text x="55" y="324" fontSize="43" fontWeight="700" fill="#142e53">
          <tspan x="55">{match.lines[0]}</tspan><tspan x="55" dy="50">{match.lines[1]}</tspan>
        </text>
      </g>
    </svg>}
  </span>;
}
