import { useMemo } from "react";
import Link from "./raad-link";
import { ArrowUpRight, Icon } from "./site-components";
import {
  getPublicCoursesFromResponse,
  usePublicCourses,
  type PublicCourseListItem,
} from "@/hooks/usePublicCourses";

function plainText(value: string | null): string {
  if (!value) return "";
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function priceLabel(course: PublicCourseListItem): string {
  if (course.is_free) return "Free";
  if (course.price == null || String(course.price).trim() === "") return "Ask about fees";
  const amount = Number(course.price);
  if (Number.isNaN(amount)) return String(course.price);
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

export function HomeLiveCourses() {
  const { data, isLoading, isError } = usePublicCourses({ page: 1, per_page: 6 });
  const courses = useMemo(() => getPublicCoursesFromResponse(data).slice(0, 6), [data]);

  return (
    <section className="section home-paper-courses" id="paper-courses" aria-labelledby="paper-courses-title">
      <div className="container">
        <div className="paper-courses-heading">
          <span className="eyebrow">LEARN PAPER BY PAPER</span>
          <h2 id="paper-courses-title">Explore Our Paperwise Courses</h2>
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
              <Link key={course.id} className="course-card" href={`/course/courses/${course.id}/view`}>
                <div className="course-visual finance">
                  <Icon name="calculator" />
                  <span>Finance</span>
                  <ArrowUpRight size={21} />
                </div>
                <div className="course-info">
                  <h3>{course.title || "Course"}</h3>
                  <p>
                    {plainText(course.short_description) ||
                      "Open this course to see the outline, fee, and how to enrol."}
                  </p>
                  <span className="course-status">{priceLabel(course)} · View course</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}