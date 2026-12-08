import {paperCovers} from './paper-covers';
// Presentation data for the homepage catalogue. Replace this collection with
// the LMS response at integration time; keep paperCode as the stable key.
export type PaperCourse={paperCode:string;legacyCode?:string;level:string;coverImage:string|null;coverAlt:string;tuitionFee:{amount:number;currency:string}|null;startDate:string|null;lmsCourseId:string|null;lmsUrl:string|null};
export const paperCourses:PaperCourse[]=[
 {paperCode:'FA1',level:'FIA',coverImage:paperCovers.FA1.src,coverAlt:'FA1 – Recording Financial Transactions',tuitionFee:null,startDate:null,lmsCourseId:null,lmsUrl:null},
 {paperCode:'MA1',level:'FIA',coverImage:paperCovers.MA1.src,coverAlt:'MA1 – Management Information',tuitionFee:null,startDate:null,lmsCourseId:null,lmsUrl:null},
 {paperCode:'BT',legacyCode:'F1',level:'ACCA · Applied Knowledge',coverImage:paperCovers.BT.src,coverAlt:'BT – Business and Technology',tuitionFee:null,startDate:null,lmsCourseId:null,lmsUrl:null},
 {paperCode:'MA',legacyCode:'F2',level:'ACCA · Applied Knowledge',coverImage:paperCovers.MA.src,coverAlt:'MA – Management Accounting',tuitionFee:null,startDate:null,lmsCourseId:null,lmsUrl:null},
 {paperCode:'FA',legacyCode:'F3',level:'ACCA · Applied Knowledge',coverImage:paperCovers.FA.src,coverAlt:'FA – Financial Accounting',tuitionFee:null,startDate:null,lmsCourseId:null,lmsUrl:null},
 {paperCode:'LW',legacyCode:'F4',level:'ACCA · Applied Skills',coverImage:paperCovers.LW.src,coverAlt:'LW – Corporate and Business Law',tuitionFee:null,startDate:null,lmsCourseId:null,lmsUrl:null},
];
export function coursePrice(course:PaperCourse){return course.tuitionFee?new Intl.NumberFormat('en',{style:'currency',currency:course.tuitionFee.currency}).format(course.tuitionFee.amount):'Contact for price'}
