import type {Course} from './site';

// Each course is listed in its established category, keeping its existing address.
export const financeOrder=['financial-statement-analysis','budgeting-and-forecasting','bookkeeping-and-accounting-fundamentals'];
export const financeSummaries:Record<string,string>={
 'excel-for-data-analysis':'Apply Excel to accounting schedules, reconciliations, budgets and financial analysis.',
 'quickbooks-fundamentals':'Explore transaction records, bank reconciliation and basic accounting reports with QuickBooks.',
 'power-bi-foundations':'Explore financial dashboards, KPIs and management reports with Power BI.',
 'financial-modelling-essentials':'Connect assumptions, financial schedules and cash forecasts in a reviewable spreadsheet model.',
 'ngo-financial-reporting':'Connect donor budgets, expenditure tracking and project reporting with supporting financial records.',
};
export const courseAvailability=(course:Course)=>course.confirmed?'Training at Raad':'Contact Raad for Availability';
export const courseEnquiry=(course:Course)=>course.confirmed?'Ask About Current Classes':'Enquire About This Course';
export const courseLogistics='Contact Raad for current delivery options, course availability, curriculum, schedules and fees.';
export function filterCourses(items:Course[],category='all',query=''){
 const term=query.toLowerCase().trim();
 const unique=[...new Map(items.map(course=>[course.slug,course])).values()];
 const found=unique.filter(course=>(category==='all'||course.categorySlugs.includes(category))&&`${course.name} ${course.intro} ${financeSummaries[course.slug]||''} ${course.audience} ${course.categorySlugs.join(' ')}`.toLowerCase().includes(term));
 return category==='finance'?found.sort((a,b)=>financeOrder.indexOf(a.slug)-financeOrder.indexOf(b.slug)):found;
}
