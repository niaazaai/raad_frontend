import {ArrowUpRight,Mail,Phone,MapPin} from 'lucide-react';
import Link from './raad-link';
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from '@/marketing/ui/dialog';
import {DirectEnquiryForm} from './enquiry-form';
import {contact} from './content/site';

export function HomeEnquiry(){
 return <section className="home-enquiry section" aria-labelledby="home-enquiry-title"><div className="container"><div className="admissions-band">
   <div className="admissions-copy"><span className="eyebrow">ACCA ADMISSIONS &amp; STUDY GUIDANCE</span><h2 id="home-enquiry-title">Start Your ACCA Journey with Raad</h2><p>Tell us your current study level and career goals. Our team can help you understand the right ACCA, FIA or CIA starting point, available study options and your next step at Raad.</p></div>
   <div className="admissions-actions"><Dialog><DialogTrigger asChild><button className="button primary">Talk to ACCA Admissions<ArrowUpRight size={19}/></button></DialogTrigger><DialogContent className="admissions-dialog"><DialogTitle>Talk to ACCA Admissions</DialogTitle><DialogDescription>Share your study level, career goals or questions with the Raad admissions team.</DialogDescription><DirectEnquiryForm hideIntroduction/></DialogContent></Dialog><div className="admissions-direct"><a href={'tel:'+contact.tel}><Phone size={17}/>{contact.phone}</a><a href={'mailto:'+contact.email}><Mail size={17}/>{contact.email}</a></div></div>
   <div className="admissions-visit"><span><MapPin size={16}/>{contact.city}</span><span>{contact.hours}</span><Link href="/contact">Visit Raad in Kabul<ArrowUpRight size={16}/></Link></div>
 </div></div></section>;
}
