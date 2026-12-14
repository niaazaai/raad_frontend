import {useMemo, useState} from 'react';
import Link from './raad-link';
import {FilterGrid} from './motion/filter-grid';
import {ArrowUpRight, Search} from 'lucide-react';
import {CardCarousel, ShowcaseCard, type ShowcaseCardData, type ShowcaseItem} from './showcase-cards';
import {getPublicListFromResponse, usePublicStudentSuccess, usePublicStudentSuccessAll, type PublicStudentSuccess} from '@/hooks';

function portrait(name: string, url?: string | null): string {
  if (url) return url;
  const letters = name.split(/\s+/).map((part) => part[0] || '').join('').slice(0, 2).toUpperCase() || 'R';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="100%" height="100%" fill="#e7eef6"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Arial,sans-serif" font-size="140" fill="#0b4f8a">${letters}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function storyCard(story: PublicStudentSuccess): ShowcaseCardData {
  const name = story.full_name || 'Raad student';
  const grade = story.grade || story.result || '';
  const image = story.success_story_image_url || story.profile_image_url;
  return {
    image: {src: portrait(name, image), alt: name, width: 600, height: 800},
    category: 'Raad Student Success',
    eyebrow: grade ? 'A milestone worth celebrating.' : 'PART OF OUR COMMUNITY',
    title: name,
    detail: grade
      ? <div className="student-card-result"><strong className="student-card-result-word">{grade}</strong></div>
      : <p className="student-card-community">Meet our learner.</p>,
    cta: 'View story',
    href: `/success-stories#story-${story.id}`,
    label: `View ${name}`,
  };
}

function storyItems(stories: PublicStudentSuccess[]): ShowcaseItem[] {
  return stories.map((story) => ({
    id: String(story.id),
    label: story.full_name || 'Raad student',
    card: storyCard(story),
    readingText: [story.full_name, story.grade, story.result].filter(Boolean).join(' '),
  }));
}

export function SuccessCarousel() {
  const query = usePublicStudentSuccess(12);
  const stories = useMemo(() => getPublicListFromResponse<PublicStudentSuccess>(query.data), [query.data]);
  const items = storyItems(stories);
  return <section className="section success-section" id="student-success" aria-labelledby="success-heading">
    <div className="container section-heading"><div><span className="eyebrow">ACCA &amp; FIA STUDENT SUCCESS</span><h2 id="success-heading">Our Students. Their Success. Our Pride.</h2><p>Their progress. Our proudest moments.<br/>Meet Raad students and explore the success stories shared with the institute.</p></div><Link href="/success-stories" className="text-link">View ACCA &amp; FIA Student Results<ArrowUpRight size={18}/></Link></div>
    {query.isLoading ? <p className="container raad-blog-status">Loading success stories…</p> : items.length ? <CardCarousel items={items} label="Raad student achievements" itemLabel="student" rotationLabel="student stories"/> : <p className="container raad-blog-status">Success stories will appear here when they are published.</p>}
    <p className="container success-footnote">Student results shown on this page are the records published by Raad.</p>
  </section>;
}

export function StudentDirectory() {
  const [query, setQuery] = useState('');
  const request = usePublicStudentSuccessAll({per_page: 100});
  const stories = useMemo(() => getPublicListFromResponse<PublicStudentSuccess>(request.data), [request.data]);
  const needle = query.trim().toLowerCase();
  const filtered = stories.filter((story) => `${story.full_name} ${story.grade || ''} ${story.result || ''} ${story.student_code || ''}`.toLowerCase().includes(needle));
  return <div className="container"><div className="student-filter"><div className="student-search"><Search size={20}/><label htmlFor="student-query" className="sr-only">Find a student</label><input id="student-query" type="search" placeholder="Find a student…" value={query} onChange={(event) => setQuery(event.target.value)}/></div></div>
    {request.isLoading ? <p className="raad-blog-status">Loading success stories…</p> : <>
      <p className="student-result-count" aria-live="polite">{filtered.length} student {filtered.length === 1 ? 'story' : 'stories'}</p>
      <FilterGrid className="student-directory-grid">{filtered.map((story) => <ShowcaseCard key={story.id} id={'story-'+story.id} card={storyCard(story)} heading="h2"/>)}</FilterGrid>
      {!filtered.length && <div className="empty-state"><h2>No matching students yet.</h2><p>{stories.length ? 'Try a shorter name.' : 'Published success stories will appear here.'}</p>{stories.length ? <button className="button secondary" onClick={() => setQuery('')}>Reset search</button> : null}</div>}
    </>}
  </div>;
}
