import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import Link from "./raad-link";
import { ArrowUpRight, Icon } from "./site-components";
import {
  getPublicCoursesFromResponse,
  getPublicCoursesPagination,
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

function courseViewPath(courseId: number): string {
  return `/course/courses/${courseId}/view`;
}

export function LiveCourseCatalogue() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const { data, isLoading, isFetching, isError } = usePublicCourses({ page, per_page: 48 });
  const courses = useMemo(() => getPublicCoursesFromResponse(data), [data]);
  const pagination = useMemo(() => getPublicCoursesPagination(data), [data]);
  const term = query.trim().toLowerCase();
  const visible = term
    ? courses.filter((course) =>
        `${course.title} ${plainText(course.short_description)}`.toLowerCase().includes(term),
      )
    : courses;

  return (
    <div className="live-course-catalogue">
      <div className="catalogue-controls">
        <div>
          <label className="sr-only" htmlFor="live-course-search">
            Search courses
          </label>
          <Search size={18} />
          <input
            id="live-course-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search courses..."
            type="search"
          />
        </div>
      </div>
      <p className="results-meta" aria-live="polite">
        {isLoading
          ? "Loading courses…"
          : `${visible.length} ${visible.length === 1 ? "course" : "courses"}`}
      </p>
      {isLoading ? null : isError ? (
        <p>Courses could not be loaded. Refresh the page or contact Raad.</p>
      ) : visible.length === 0 ? (
        <p>No courses match that search yet.</p>
      ) : (
        <div className="course-grid">
          {visible.map((course) => (
            <Link key={course.id} className="course-card" href={courseViewPath(course.id)}>
              <div className="course-visual finance">
                <Icon name="calculator" />
                <span>Finance</span>
                <ArrowUpRight size={21} />
              </div>
              <div className="course-info">
                <h3>{course.title || "Course"}</h3>
                <p>{plainText(course.short_description) || "Open this course to see the outline, fee, and how to enrol."}</p>
                <span className="course-status">
                  {priceLabel(course)} · View course
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
      {pagination && pagination.total_pages > 1 ? (
        <div className="actions">
          <button
            type="button"
            className="button secondary"
            disabled={page <= 1 || isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </button>
          <span className="results-meta">
            Page {pagination.current_page} of {pagination.total_pages}
          </span>
          <button
            type="button"
            className="button secondary"
            disabled={!pagination.has_more_pages || isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}