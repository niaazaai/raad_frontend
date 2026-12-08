import records from './students.json';

export type StudentPhoto = {src:string; width:number; height:number; sourceImage:number};
export type Achievement = {paperCode:string; score:number|null; status:'Pass'; evidence:'provisional'|'exam-history'; sourceImage:number};
export type Student = {slug:string; name:string|null; label:string; photos:StudentPhoto[]; position:string|null; achievements:Achievement[]};
export const students = records as Student[];
export const studentPath = (student:Student) => '/success-stories/'+student.slug;
export const studentPhotoAlt = (student:Student) => student.position
  ? `Raad students with their results; ${student.name||'the featured learner'} is pictured on the ${student.position}`
  : `${student.name||'A Raad learner'} holding a result sheet at Raad Institute`;
export const resultLabel = (student:Student) => student.achievements.length
  ? student.achievements.map(a=>a.paperCode+' · Pass').join(' / ')
  : 'Student spotlight';
