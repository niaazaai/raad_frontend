import Link from "./raad-link";
import { ArrowUpRight, Icon } from "./site-components";
import type { PublicCourseListItem } from "@/hooks/usePublicCourses";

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

export function LiveCourseCard({ course }: { course: PublicCourseListItem }) {
  const image = typeof course.thumbnail_url === "string" ? course.thumbnail_url.trim() : "";
  const title = course.title || "Course";

  return (
    <Link className="course-card" href={`/course/courses/${course.id}/view`}>
      <div className={image ? "course-visual course-visual-photo finance" : "course-visual finance"}>
        {image ? (
          <img src={image} alt="" width={640} height={400} loading="lazy" decoding="async" />
        ) : (
          <Icon name="calculator" />
        )}
        <span>Finance</span>
        <ArrowUpRight size={21} />
      </div>
      <div className="course-info">
        <h3>{title}</h3>
        <p>{plainText(course.short_description) || "Open this course to see the outline, fee, and how to enrol."}</p>
        <span className="course-status">{priceLabel(course)} · View course</span>
      </div>
    </Link>
  );
}
