export const homepageHero = {
  slogan: 'Welcome to Raad',
  title: 'Dedicated Home of ACCA and CIA in Afghanistan',
  description: 'Empowering ambitious professionals with focused expertise, practical preparation, and the support needed to pursue globally recognized accounting, finance, audit, and business qualifications.',
};
export const homepageHeroSlides = [
  {...homepageHero,primaryLabel:'Explore ACCA Qualifications',primaryHref:'/qualifications',secondaryLabel:'Why Choose Raad',secondaryHref:'/about/our-story-mission'},
  {slogan:'Learning with purpose',title:'Your Future Starts Here',description:'Discover professional qualifications and practical learning designed to prepare you for real opportunities.',primaryLabel:'Explore Qualifications',primaryHref:'/qualifications',secondaryLabel:'Plan Your Next Step',secondaryHref:'/contact'},
  {slogan:'Quality at every stage',title:'Excellence in Every Step',description:'At RAAD, quality education, experienced instructors, and student success are at the heart of everything we do.',primaryLabel:'Meet Our Lecturers',primaryHref:'/about/faculty',secondaryLabel:'Explore Student Success',secondaryHref:'/success-stories'},
  {slogan:'Knowledge you can apply',title:'Skills for the Real World',description:'Develop practical English, accounting, business, and digital skills that help you succeed beyond the classroom.',primaryLabel:'Explore Our Courses',primaryHref:'/courses',secondaryLabel:'Discuss Your Goals',secondaryHref:'/contact'},
  {slogan:'Progress with guidance',title:'Turning Ambition Into Achievement',description:'We support motivated learners with the guidance, resources, and environment they need to reach their goals.',primaryLabel:'Explore Student Success',primaryHref:'/success-stories',secondaryLabel:'Discover Student Support',secondaryHref:'/about/why-choose-raad'},
  {slogan:'Our learning community',title:'Be Part of RAAD',description:'Join a growing learning community focused on knowledge, professional development, and a stronger future.',primaryLabel:'Join Raad',primaryHref:'/contact',secondaryLabel:'Discover Our Story',secondaryHref:'/about/our-story-mission'},
];
export const homepageSeo = {
  title: 'Raad | ACCA Courses in Kabul & Online Across Afghanistan',
  description: 'Study ACCA, FIA and CIA with Raad in Kabul or online across Afghanistan. Learn with experienced lecturers, exam-focused classes, mock exams, mentoring and student support.',
};

/** Display-only branding for homepage dialogs; destinations and stored data stay intact. */
export function homepageBrandText(text:string){
  return text.replace(/\bRaad Institute\b/gi,'Raad').replace(/\bRAAD\b/g,'Raad');
}
