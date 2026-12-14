import { useMemo } from "react";
import Link from "./raad-link";
import { getPublicCoursesFromResponse, usePublicCourses } from "@/hooks/usePublicCourses";
import { LiveCourseCard } from "./live-course-card";

export function HomeLiveCourses() {
  const { data, isLoading, isError } = usePublicCourses({ page: 1, per_page: 6 });
  const courses = useMemo(() => getPublicCoursesFromResponse(data).slice(0, 6), [data]);

  return (
    <section className="section home-paper-courses" id="paper-courses" aria-labelledby="paper-courses-title">
      <div className="container">
        <div className="paper-courses-heading">
          <span className="eyebrow">LEARN PAPER BY PAPER</span>
          <h2 id="paper-courses-title">Explore Our Courses</h2>
          <p>
            Browse active Raad LMS courses. Open a course for the outline, fee, and how to enrol, or explore the full
            finance catalogue.
          </p>
          <p className="actions">
            <Link className="button secondary" href="/courses/finance">
              Explore Finance courses
            </Link>
          </p>
        </div>
        {isLoading ? (
          <p className="results-meta">Loading latest courses…</p>
        ) : isError ? (
          <p>Live courses could not be loaded. Try the finance catalogue or contact Raad.</p>
        ) : courses.length === 0 ? (
          <p>No active courses are listed yet. Ask Raad about upcoming classes.</p>
        ) : (
          <div className="home-paper-course-grid course-grid">
            {courses.map((course) => (
              <LiveCourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}