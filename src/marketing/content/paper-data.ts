import rawGuides from './paper-guides.json';
import rawFacts from './paper-facts.json';
import {papers,paperPath} from './site';
export type GuideBlock={type:string;text?:string;items?:string[]};
export type GuideSection={id:string;title:string;sourceParagraphs:number[];blocks:GuideBlock[]};
export type PaperFacts={tagline:string;intro:string;audience:string;study:string[];progression:string[];progressionText:string;variant:string;level:string;reviewed:string;period:string;sharedSubject?:string;exam:{duration:string;delivery:string;sections:{section:string;marks:number;description:string}[];notes:string[]};sources:{label:string;url:string}[]};
export const paperFacts=rawFacts as Record<string,PaperFacts>;
export const paperGuides=rawGuides as Record<string,{sections:GuideSection[]}>;
export const certificateSource='https://www.accaglobal.com/gb/en/student/exam-entry-and-administration/exam-results/types-of-certificates.html';
export function subjectGuide(code:string){return paperGuides[paperFacts[code]?.sharedSubject||code]}
export function paperFromPath(path:string){return papers.find(p=>paperPath(p.code)===path)}
export function levelPath(code:string){const group=paperFacts[code].level;return group==='fia'?'/qualifications/fia':'/qualifications/acca/'+group}
export function awardForPaper(code:string){
 if(['FA1','MA1','FA2','MA2'].includes(code)){const first=['FA1','MA1'].includes(code);return {title:`A step towards the RQF Level ${first?'2':'3'} diploma`,text:`Complete ${first?'FA1 and MA1':'FA2 and MA2'} with Foundations in Professionalism for the ACCA Diploma in Financial and Management Accounting (RQF Level ${first?'2':'3'}). At least one of the two exams must be sat and passed. Passing ${code} alone does not complete the diploma.`,extra:'ACCA’s individual 85% Certificate of Achievement does not apply to these four introductory papers.'}}
 if(['BT','MA','FA','FBT','FMA','FFA'].includes(code))return {title:'Diploma in Accounting and Business',text:`Complete ${['FBT','FMA','FFA'].includes(code)?'FBT, FMA and FFA':'BT, MA and FA'} plus Foundations in Professionalism for the RQF Level 4 diploma. At least one of the three exams must be sat and passed; full exemptions do not earn this certificate.`,extra:`ACCA also awards a Certificate of Achievement for a score of 85% or higher in ${code}. This individual award is separate from the diploma.`};
 if(paperFacts[code].level==='applied-skills')return {title:'Advanced Diploma in Accounting and Business',text:'Complete the Applied Knowledge and Applied Skills requirements, with at least two Applied Skills exams sat and passed (one on or after 1 June 2011), plus EPSM or the previously completed Professional Ethics module. Full exemptions do not earn this award.',extra:code==='LW'?'ACCA also awards a Certificate of Achievement for a score of 85% or higher in LW (available since June 2015).':'This is an ACCA professional award, not a university bachelor’s degree. A single paper pass does not complete it.'};
 return {title:'Strategic Professional Certificate and membership',text:'Under the current qualification, pass SBL, SBR and two Options to earn the Strategic Professional Certificate. There are no Strategic Professional exemptions. Completing all examination requirements brings affiliate status.',extra:'Membership also requires EPSM, 36 months of relevant supervised experience and nine performance objectives (five Essentials and four Technical), with appropriate sign-off and an approved membership application.'};
}
