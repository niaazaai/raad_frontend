import {financeSummaries,courseAvailability} from './course-catalogue';
import {allRoutes,pageTitle,people,programmes,papers,paperPath,courses,coursePath,articles,articlePath,categories,whyFacilities,institution,contact,approvedFounderMessages} from './site';
import {faqs} from './faqs';
import {students,studentPath,resultLabel} from './student-data';
import staffBios from './staff-bios.json';
import facultyBios from './faculty-bios.json';
import qualificationCopy from './qualification-copy.json';

export type SearchEntry={path:string;title:string;category:string;text:string};
export function searchCategory(path:string){
  if(path.startsWith('/success-stories'))return 'Student stories';
  if(path.startsWith('/about/people'))return 'People';
  if(path.startsWith('/about'))return 'About Raad';
  if(path.startsWith('/qualifications/updates'))return 'Qualification updates';
  if(path.startsWith('/qualifications'))return 'Qualifications';
  if(path.startsWith('/courses'))return 'Courses';
  if(path.startsWith('/events-reports'))return 'Events & Reports';
  return 'Raad & support';
}
const normalize=(value:string)=>value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const stop=new Set(['a','an','the','at','to','of','is','are','for','and','in','on','i','my','me','what','how','can','do','does','please','tell','about','raad','who','where','which','want','need','with']);
const aliases:Record<string,string>={f1:'bt',f2:'ma',f3:'fa',f4:'lw',f5:'pm',f6:'tx',f7:'fr',f8:'aa',f9:'fm',founder:'founders',teacher:'faculty',teachers:'faculty',fees:'fees',price:'fees',prices:'fees',nexa:'help'};
export const searchIndex:SearchEntry[]=allRoutes.filter(p=>p!=='/sitemap').map(path=>{
  const person=people.find(p=>path==='/about/people/'+p.slug||path==='/about/founders/'+p.slug);
  const programme=programmes.find(p=>path==='/qualifications/'+p.slug);
  const paper=papers.find(p=>path===paperPath(p.code));
  const course=courses.find(c=>path===coursePath(c));
  const article=articles.find(a=>path===articlePath(a));
  const student=students.find(s=>path===studentPath(s));
  const category=categories.find(c=>path==='/courses/'+c.slug);
  const founderMessage=path.startsWith('/about/founders/')?approvedFounderMessages[path.split('/')[3]]:undefined;
  const extras=[
    founderMessage&&[...founderMessage.paragraphs,founderMessage.name,founderMessage.signature].join(' '),
    person&&[person.name,person.role,person.credentials,person.bio,person.amsRole,person.teachingPapers.join(' '),JSON.stringify(staffBios[person.slug as keyof typeof staffBios]||facultyBios[person.slug as keyof typeof facultyBios]||{})].join(' '),
    programme&&JSON.stringify(programme),paper&&JSON.stringify(paper),course&&[JSON.stringify(course),financeSummaries[course.slug]||'',courseAvailability(course)].join(' '),article&&JSON.stringify(article),category&&category.intro,
    student&&[student.label,resultLabel(student),student.achievements.map(a=>a.score==null?'':a.score+' percent')].join(' '),
    faqs.filter(f=>f.href===path).map(f=>f.question+' '+f.answer).join(' '),
    path==='/about/why-choose-raad'&&JSON.stringify(whyFacilities),path==='/about/our-story-mission'&&JSON.stringify([institution.story,institution.mission,institution.vision,institution.values]),
    path==='/contact'&&JSON.stringify(contact),path==='/help-center'&&'Nexa help frequently asked questions support',
    path==='/success-stories'&&'student success results achievements passed exams milestones',
    /^\/qualifications\/(fia|acca|cia)$/.test(path)&&JSON.stringify(qualificationCopy[path.split('/')[2] as keyof typeof qualificationCopy]),
  ];
  return {path,title:pageTitle(path),category:searchCategory(path),text:extras.filter(Boolean).join(' ')};
});
export function searchSite(query:string,limit=12):SearchEntry[]{
  const tokens=normalize(query).split(' ').filter(t=>t&&!stop.has(t)).map(t=>aliases[t]||t);
  if(!tokens.length)return [];
  return searchIndex.map(entry=>{
    const title=normalize(entry.title),category=normalize(entry.category),words=new Set(normalize(entry.title+' '+entry.text+' '+entry.category+' '+entry.path).split(' '));
    let score=0;
    for(const token of tokens){
      if(!words.has(token)&&!(token.length>=4&&Array.from(words).some(w=>w.startsWith(token))))return {entry,score:0};
      score+=title.split(' ').includes(token)?30:title.includes(token)?12:category.includes(token)?6:2;
    }
    if(title===tokens.join(' '))score+=100;
    return {entry,score};
  }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.entry.title.localeCompare(b.entry.title)).slice(0,limit).map(r=>r.entry);
}
export type HelpReply={text:string;links:{href:string;label:string}[];personSlug?:string};
const terms=(s:string)=>normalize(s).split(' ').filter(w=>!stop.has(w)&&!['it','you','your','we','be','there','would','could','some','their','our','much','many','us','get','am','they','he','his','she','her'].includes(w)).map(w=>aliases[w]||({requirements:'requirement',exams:'exam',papers:'paper',studies:'study',starting:'start',studying:'study',required:'requirement',teach:'teaching',teaches:'teaching'} as Record<string,string>)[w]||w);
function excerpt(s:string,max=650){const text=s.replace(/\s+/g,' ').trim();if(text.length<=max)return text;const sentences=text.match(/[^.!?]+[.!?]+(?:\s|$)/g)||[];let result='';for(const sentence of sentences){if((result+sentence).length>max)break;result+=sentence}return result.trim()||text.slice(0,max).replace(/\s+\S*$/,'')+'…'}
function faqReply(id:string):HelpReply|undefined{const f=faqs.find(f=>f.id===id);return f?{text:id==='faq-30'?'Raad currently teaches FA1 and MA1. FA2 and MA2 are not offered as separate classes; related topics are covered in FA and MA. Raad recommends considering FA after FA1. This tuition recommendation does not create exemptions or automatic exam eligibility—confirm your intended award with ACCA.':excerpt(f.answer),links:[{href:f.href,label:f.linkLabel},{href:'/help-center#'+f.id,label:'Read the complete answer'}]}:undefined}
export function answerQuestion(question:string,contextPerson?:string):HelpReply{
 const q=normalize(question).replace(/khaledtad|khaleqdat|khaled[dt]ad/g,'khaleqdad').replace(/sherzai/g,'shirzai');
 const words=terms(q);
 const links=[{href:'/help-center',label:'Browse the Help Center'}];
 if(/^(hi|hello|hey|salaam|salam)( nexa)?$/.test(q))return {text:'Hello! It’s good to have you here. I’m Nexa, Raad’s website guide. What would you like to know about your studies or the institute?',links};
 if(/^(how are you|how are you doing|how s it going|how do you do)( nexa)?$/.test(q))return {text:'I’m here and ready to help. How are you? We can explore a qualification, find a lecturer or talk through a question about studying at Raad.',links};
 if(/^(i m fine|i am fine|i m good|fine|good|doing well|i am good)( thanks)?$/.test(q))return {text:'Glad to hear it. What can I help you explore today—ACCA, FIA, CIA or something about Raad?',links};
 if(/^(thank you|thanks|thank you nexa|thanks nexa|great thanks)$/.test(q))return {text:'You’re welcome. I’m here whenever you have another question about Raad or your studies.',links:[]};
 if(/^(bye|goodbye|see you|good night)$/.test(q))return {text:'Take care, and good luck with your studies. You can come back to ask me a question any time.',links:[]};
 if(/who are you|are you.*(ai|bot)|what.*nexa|can you do/.test(q))return {text:'I’m Nexa, Raad’s website guide. I find answers in the institute’s pages, biographies and Help Center. I can explain that information and link you to the details. I’m not a live adviser, and this chat does not send your questions to Raad.',links:[{href:'/contact',label:'Speak with Raad'}]};
 const mentioned=people.find(p=>{const parts=normalize(p.name).replace(/sherzai/g,'shirzai').split(' ');const matched=parts.filter(w=>q.split(' ').includes(w));return matched.length>=2||matched.some(w=>w.length>=5&&people.filter(other=>normalize(other.name).split(' ').includes(w)).length===1)});
 const person=mentioned||(/\b(he|his|she|her|they|their)\b/.test(q)?people.find(p=>p.slug===contextPerson):undefined);
 if(person){const teaching=/teach|paper|subject|course/.test(q);return {text:teaching?(person.teachingPapers.length?`${person.name} teaches ${person.teachingPapers.map(c=>c+' — '+(papers.find(p=>p.code===c)?.name||c)).join('; ')} at Raad. The academic team can confirm current class dates.`:`${person.name} is part of Raad’s student support team. ${person.role}. ${excerpt(person.bio,350)}`):excerpt(`${person.name} is Raad’s ${person.role}. ${person.bio}`,750),links:[{href:'/about/people/'+person.slug,label:`Explore ${person.name}’s profile`}],personSlug:person.slug}}
 const exactQuestion=faqs.find(f=>normalize(f.question)===normalize(question));
 if(exactQuestion)return faqReply(exactQuestion.id)!;
 if(/who.*teach|which.*(lecturer|teacher|faculty)|faculty.*paper/.test(q)){
  const code=papers.find(p=>q.split(' ').some(t=>(aliases[t]||t)===p.code.toLowerCase())||q.includes(normalize(p.name)))?.code;
  if(code){const teachers=people.filter(p=>p.teachingPapers.includes(code));return {text:teachers.length?`${new Intl.ListFormat('en',{style:'long',type:'conjunction'}).format(teachers.map(p=>p.name))} ${teachers.length===1?'teaches':'teach'} ${code} at Raad. Open a profile to explore the lecturer’s biography and paper information. Confirm the class schedule with the academic team.`:['FA2','MA2'].includes(code)?`Raad does not offer ${code} as a separate class. The FIA guide explains the related study pathway.`:`A lecturer has not been allocated to ${code} in the current website information. Please ask the academic team.`,links:teachers.length?teachers.map(p=>({href:'/about/people/'+p.slug,label:p.name})):[{href:'/contact',label:'Ask the academic team'}]}}
 }
 if(/whats ?app/.test(q))return {text:`Raad’s confirmed contact number is ${contact.phone}. I don’t have a separately verified WhatsApp number in the current contact information. Call the team or email ${contact.email} to confirm the correct WhatsApp contact.`,links:[{href:'/contact',label:'Contact Raad'}]};
 if(/\b(scholarship|reimburse|reimbursement)\b/.test(q))return faqReply('faq-36')!;
 if(/refund|cancel/.test(q))return faqReply('faq-3')!;
 if(/(how much|tuition|current).*(fee|cost|price)|payment arrangement|^fees$/.test(q))return faqReply('fees')!;
 if(/\b(start date|timetable|schedule|next class)\b/.test(q))return faqReply('schedule')!;
 if(/\bcia\b/.test(q)&&/entry|eligible|eligibility/.test(q))return faqReply('faq-42')!;
 if(/\b(lms|portal|sign in|log ?in)\b/.test(q)&&!/locked|support|forgot|password/.test(q))return faqReply('online')!;
 if(/^fia$/.test(q))return faqReply('fia')!;
 if(/^acca$/.test(q))return faqReply('faq-12')!;
 if(/^cia$/.test(q))return faqReply('faq-25')!;
 if(/^2027$/.test(q))return faqReply('faq-132')!;
 // Rank the actual questions first. Distinctive words carry more weight than shared topic words.
 const frequency=new Map<string,number>();for(const f of faqs)for(const w of new Set(terms(f.question)))frequency.set(w,(frequency.get(w)||0)+1);
 const ranked=faqs.map(f=>{const qt=new Set(terms(f.question)),at=new Set(terms(f.answer));let matched=0,score=0;for(const w of words){if(qt.has(w)){matched++;score+=1+Math.log(1+faqs.length/(frequency.get(w)||1))}else if(at.has(w))score+=.1}const overlap=words.length?matched/words.length:0;const exact=normalize(f.question)===normalize(question);if(overlap<.6&&!exact)score=0;else score*=overlap;if(exact)score+=100;if(/\bcia\b/.test(q)&&!(/\bcia\b/i.test(f.question)))score=0;if(/2027|redesign|transition/.test(q)&&f.category!=='acca-2027')score*=.2;return {f,score}}).sort((a,b)=>b.score-a.score);
 if(ranked[0]?.score>=3)return faqReply(ranked[0].f.id)!;
 const matches=searchSite(question,3);
 if(matches.length){const match=matches[0];const programme=programmes.find(p=>match.path==='/qualifications/'+p.slug);const paper=papers.find(p=>match.path===paperPath(p.code));const course=courses.find(c=>match.path===coursePath(c));const article=articles.find(a=>match.path===articlePath(a));const student=students.find(s=>match.path===studentPath(s));const text=programme?.overview||paper?.overview||course?.intro||article?.intro||(student?`${student.label}: ${resultLabel(student)}. Open this student’s story to see the available achievement records.`:match.path==='/success-stories'?'Raad’s student stories bring together the supplied examination results and achievements. You can explore individual students and the records available for each.':match.path==='/about/faculty'?'Raad’s six faculty members teach the papers listed on their profiles. Explore their professional experience and choose a subject to see its learning outcomes.':match.path==='/contact'?`You can reach Raad on ${contact.phone} or ${contact.email}. Visit ${contact.address}, ${contact.city}.`:null);if(text)return {text:excerpt(text),links:matches.map(m=>({href:m.path,label:m.title}))}}
 return {text:'I don’t have a confirmed answer to that in Raad’s website information. Our team can help with your individual question. You can also try a lecturer’s name, a paper code or a specific question about ACCA, FIA or CIA.',links:[{href:'/contact',label:'Contact Raad'},{href:'/help-center',label:'Browse common questions'}]};
}
