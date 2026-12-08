export const CONSENT_KEY='raad-consent-v1';
export const APPEARANCE_KEY='raad-appearance';
export type ConsentChoice='all'|'rejected'|'essential';
export type Consent={version:1;choice:ConsentChoice;preferences:boolean;updated:string};
export function createConsent(choice:ConsentChoice):Consent{return {version:1,choice,preferences:choice==='all',updated:new Date().toISOString()}}
export function parseConsent(value:string|null):Consent|null{try{const c=JSON.parse(value||'null');return c?.version===1&&['all','rejected','essential'].includes(c.choice)&&c.preferences===(c.choice==='all')&&typeof c.updated==='string'?c:null}catch{return null}}
export function rememberedTheme(consent:Consent|null,stored:string|null){return consent?.preferences&&['light','dark','fusion','motion'].includes(stored||'')?stored!:'motion'}
