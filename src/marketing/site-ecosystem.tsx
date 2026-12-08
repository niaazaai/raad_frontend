import {ResponsiveImage} from './responsive-image';
import {ExternalLink} from 'lucide-react';

const ecosystemSites = [
  {key:'ams',name:'AMS Chartered Accountants',descriptor:'Audit · Tax · Advisory',purpose:'Audit, tax and advisory support for organisations operating in Afghanistan.',href:'https://www.ams.af/',logo:'/assets/partners/ams-logo.jpeg',logoSize:570,logoAlt:'AMS Chartered Accountants logo'},
  {key:'zaiflow',name:'ZaiFlow International',descriptor:'Remote finance support',purpose:'Bookkeeping, payroll, reconciliation and financial reporting for U.S. small businesses.',href:'https://www.zaiflowintl.com/',logo:'/assets/partners/zaiflow-logo.png',logoSize:676,logoAlt:'ZaiFlow International logo'},
];

export function HomeEcosystem(){return <section className="section section-neutral ecosystem-section" id="raad-ecosystem" aria-labelledby="raad-ecosystem-title"><div className="container">
  <div className="section-heading ecosystem-heading"><div><span className="eyebrow">THE Raad ECOSYSTEM</span><h2 id="raad-ecosystem-title">Connected expertise.<br/><em>Shared purpose.</em></h2><p>Explore the organisations that extend Raad’s commitment to professional learning, financial clarity and meaningful opportunity.</p></div></div>
  <div className="ecosystem-grid">{ecosystemSites.map(site=><a className={'ecosystem-card ecosystem-card-'+site.key} href={site.href} target="_blank" rel="noopener noreferrer" key={site.key} aria-label={`Visit ${site.name} — opens in a new tab`}><div className="ecosystem-card-top"><span className="ecosystem-logo"><ResponsiveImage src={site.logo} alt={site.logoAlt} width={site.logoSize} height={site.logoSize} loading="lazy"/></span><ExternalLink size={18}/></div><div className="ecosystem-card-copy"><h3>{site.name}</h3><p className="ecosystem-descriptor">{site.descriptor}</p><p>{site.purpose}</p></div><span className="ecosystem-visit">Visit website <ExternalLink size={15}/></span></a>)}</div>
  </div></section>}
