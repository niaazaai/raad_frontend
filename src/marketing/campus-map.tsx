import {useState} from 'react';
import {MapPin} from 'lucide-react';
import {ResponsiveImage} from './responsive-image';
import {assets} from './content/site';

// The institute's own contact page embeds this Google Business Profile.
const embed='https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3286.1823754634465!2d69.14406249999999!3d34.5489375!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x38d16f004e5c68a7:0xb12b4ab97b7f9962!2sRaad+Educational+Institute!5e0!3m2!1sen!2sie!4v1768089342312!5m2!1sen!2sie';
const profile='https://www.google.com/maps?cid=12766379729213167970';
export function CampusMapLink(){
  return <a className="text-link" href={profile} target="_blank" rel="noopener noreferrer">Open Raad in Google Maps</a>;
}
export function CampusMap(){
  const [show,setShow]=useState(false);
  return <div className="campus-map">
    {show?<iframe title="Interactive Google map of Raad Educational Institute in Kabul" src={embed} width={780} height={440} allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:
      <><ResponsiveImage src={assets.building} alt="Raad Institute’s building, with its blue and purple sign" width={780} height={440} loading="lazy"/>
        <button type="button" onClick={()=>setShow(true)}><MapPin size={20} aria-hidden="true"/>Show live Google map</button></>}
  </div>;
}
