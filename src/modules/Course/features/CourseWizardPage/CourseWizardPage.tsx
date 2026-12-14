import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import type { Resolver } from "react-hook-form";
import { Controller, useForm } from "react-hook-form";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Paperclip as Attachment, Check, CreditCard, Download, Pencil as EditPencil, ExternalLink, Folder, File as Page, FilePen as PageEdit, Play, Plus, Search, Timer, Trash2 as Trash } from "lucide-react";
import { downloadMedia, openMediaInNewTab } from "@/lib/openMedia";
import {
  Button,
  Checkbox,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerTitle,
  ImageDropzone,
  Input,
  Label,
  MultiImageDropzone,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from "@/components/ui";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import {
  COURSE_LANGUAGE_OPTIONS,
  COURSE_LEVEL_OPTIONS,
  CourseLanguage,
  CourseLevel,
  courseLevelLabel,
  isCourseLevelValue,
  type CourseLanguageValue,
  type CourseLevelValue,
} from "@/data/enums/courseWizard";
import { cn } from "@/lib/utils";
import { API_V1_BASE } from "@/services/apiClient";
import {
  getCourseEntityDetailFromResponse,
  getCourseListFromResponse,
  useCourseEntityDetail,
  useCourseEntityList,
  useCreateCourseEntity,
  useDeleteCourseEntity,
  useUpdateCourseEntity,
} from "../../hooks/useCourseEntity";
import {
  abortLessonMultipartUpload,
  LESSON_VIDEO_ACCEPT,
  uploadLessonVideoMultipart,
  validateLessonVideoFile,
} from "../../services/lessonVideoMultipartUpload";

const COURSE_DETAIL_FLAG_FIELDS = [
  "is_featured",
  "is_popular",
  "is_new",
  "is_free",
] as const;

type CourseDetailFlagField = (typeof COURSE_DETAIL_FLAG_FIELDS)[number];

const COURSE_DETAIL_FLAG_LABELS: Record<CourseDetailFlagField, string> = {
  is_featured: "Featured",
  is_popular: "Popular",
  is_new: "New",
  is_free: "Free",
};

function toCourseFlag(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

/** Radix Select cannot use empty string — optional numeric FKs use this sentinel */
const SELECT_NONE_VALUE = "__none__";

function stripHtmlToText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const courseLanguageSchema = z.enum(["PASHTOO", "DARI", "ENGLISH"]);
const courseLevelSchema = z.enum([
  CourseLevel.ESSENTIAL,
  CourseLevel.COMPREHENSIVE,
  CourseLevel.PRACTICE_INTENSIVE,
  CourseLevel.EXPERT_LED,
]);

const schema = z.object({
  course_main_category_id: z.coerce.number().min(1, "Main category is required"),
  course_sub_category_id: z.coerce.number().min(1, "Sub category is required"),
  course_module_id: z.coerce.number().optional(),
  title: z.string().min(1, "Title is required"),
  short_description: z.string().optional(),
  long_description: z.string().optional(),
  prerequisites: z.string().optional(),
  language: courseLanguageSchema.default(CourseLanguage.DARI),
  level: z.union([courseLevelSchema, z.literal("")]),
  thumbnail: z.string().optional(),
  banner: z.string().optional(),
  instructor_id: z.coerce.number().optional(),
  is_featured: z.boolean().default(false),
  is_popular: z.boolean().default(false),
  is_new: z.boolean().default(false),
  is_free: z.boolean().default(false),
});

type FormData = z.infer<typeof schema>;

type StepConfig = {
  id: string;
  title: string;
  hint: string;
};

const DOWNLOADABLE_RESOURCE_MAX_BYTES = 50 * 1024 * 1024;

function wizardStepFromState(state: unknown): number {
  if (!state || typeof state !== "object" || !("wizardStep" in state)) return 0;
  const step = Number((state as { wizardStep?: unknown }).wizardStep);
  if (Number.isInteger(step) && step >= 0 && step < steps.length) return step;
  return 0;
}

const steps: StepConfig[] = [
  {
    id: "category",
    title: "Select category",
    hint: "Main & sub category",
  },
  {
    id: "details",
    title: "Course details",
    hint: "Title, media, pricing",
  },
  {
    id: "subscriptions",
    title: "Subscription plans",
    hint: "Attach up to three plans",
  },
  {
    id: "lessons",
    title: "Lessons",
    hint: "Lessons and chapter files",
  },
  {
    id: "resources",
    title: "Downloadable resources",
    hint: "Files for learners",
  },
  {
    id: "mock-tests",
    title: "Mock Test",
    hint: "Practice test PDFs",
  },
  {
    id: "quiz",
    title: "Quiz files",
    hint: "Assessment files",
  },
];

type CategoryRow = Record<string, unknown>;

const DESC_MAX_LEN = 200;

/** Tick inside circular indicator (DESIGN: subtle, not heavy) */
const CATEGORY_CARD_CHECK_ICON_CLASS = "h-3 w-3 stroke-[2]";

/** Full-circle checkbox at end of row; vertically centered with `items-center` on the button */
function CategoryCardSelectIndicator({ selected }: { selected: boolean }) {
  return (
    <span
      className={cn(
        "flex size-[22px] shrink-0 items-center justify-center rounded-full border transition-colors",
        selected
          ? "border-primary bg-primary text-white"
          : "border-border bg-background text-transparent"
      )}
      aria-hidden
    >
      {selected ? <Check className={CATEGORY_CARD_CHECK_ICON_CLASS} /> : null}
    </span>
  );
}

function mainCategoryThumbnailUrl(id: number): string {
  return `${API_V1_BASE}/main-categories/${id}/thumbnail`;
}

function subCategoryThumbnailUrl(id: number): string {
  return `${API_V1_BASE}/sub-categories/${id}/thumbnail`;
}

function normalizeCourseLanguage(raw: unknown): CourseLanguageValue {
  const s = String(raw ?? "")
    .trim()
    .toUpperCase();
  if (s === "PASHTOO" || s === "DARI" || s === "ENGLISH") return s;
  return CourseLanguage.DARI;
}

function normalizeCourseLevel(raw: unknown): CourseLevelValue | "" {
  return isCourseLevelValue(String(raw ?? "").trim()) ? (String(raw).trim() as CourseLevelValue) : "";
}

function mediaUrlForPreview(path: unknown): string | undefined {
  if (path == null) return undefined;
  const u = String(path).trim();
  if (!u) return undefined;
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  if (u.startsWith("/")) return u;
  return undefined;
}

function courseSaveErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "fieldErrors" in err) {
    const fields = (err as { fieldErrors?: Record<string, string> }).fieldErrors;
    const first = fields
      ? Object.values(fields).find((message) => message.trim() !== "")
      : undefined;
    if (first) return first;
  }
  if (err instanceof Error && err.message.trim() !== "") return err.message;
  return "Could not save the course";
}

function signedMediaUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
    return trimmed;
  }
  return null;
}

function AttachmentFileActions({ url, label }: { url: string; label: string }) {
  if (!url) return null;
  return (
    <span className="flex shrink-0 items-center gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 px-2"
        onClick={() => openMediaInNewTab(url)}
        aria-label={`Open ${label}`}
        title="Open"
      >
        <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 px-2"
        onClick={() => void downloadMedia(url, fileLabelFromUrl(url) || label)}
        aria-label={`Download ${label}`}
        title="Download"
      >
        <Download className="h-4 w-4" strokeWidth={1.5} />
      </Button>
    </span>
  );
}

function fileLabelFromUrl(path: unknown): string {
  const u = String(path ?? "").trim();
  if (!u) return "";
  try {
    const pathname = new URL(u, window.location.origin).pathname;
    const seg = pathname.split("/").pop();
    return seg && seg.length > 0 ? decodeURIComponent(seg) : u;
  } catch {
    const withoutQuery = u.split("?")[0] ?? u;
    const seg = withoutQuery.split(/[/\\]/).pop();
    return seg && seg.length > 0 ? seg : u;
  }
}

function truncateDescription(raw: unknown, max = DESC_MAX_LEN): string {
  if (raw == null) return "";
  const s = String(raw).replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max)}...`;
}

function getThumbnailUrlFromRow(row: CategoryRow): string | null {
  const u = row.thumbnail_url;
  if (typeof u === "string" && u.trim().length > 0) return u.trim();
  return null;
}

function CategoryCardImage({
  thumbnailUrl,
  endpointFallbackUrl,
  title,
  sizeClass,
}: {
  thumbnailUrl?: string | null;
  endpointFallbackUrl: string;
  title: string;
  sizeClass: string;
}) {
  const initials =
    title.trim().length >= 2
      ? title.trim().slice(0, 2).toUpperCase()
      : title.trim().slice(0, 1).toUpperCase() || "?";

  type Phase = "api" | "endpoint" | "placeholder";
  const initialPhase: Phase =
    thumbnailUrl && String(thumbnailUrl).trim() !== "" ? "api" : "endpoint";

  const [phase, setPhase] = useState<Phase>(initialPhase);

  useEffect(() => {
    setPhase(thumbnailUrl && String(thumbnailUrl).trim() !== "" ? "api" : "endpoint");
  }, [thumbnailUrl, endpointFallbackUrl]);

  const src =
    phase === "api" && thumbnailUrl && String(thumbnailUrl).trim() !== ""
      ? String(thumbnailUrl).trim()
      : phase === "endpoint"
        ? endpointFallbackUrl
        : null;

  if (phase === "placeholder" || !src) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg border border-border/80 bg-primary/10 text-[10px] font-semibold text-primary shadow-inner",
          sizeClass
        )}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      className={cn("shrink-0 rounded-lg border border-border object-cover", sizeClass)}
      onError={() => {
        if (phase === "api") setPhase("endpoint");
        else setPhase("placeholder");
      }}
    />
  );
}

function SelectionChips({ mainDone, subDone }: { mainDone: boolean; subDone: boolean }) {
  return (
    <div className="mb-3 flex shrink-0 flex-wrap items-center gap-6">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors",
            mainDone ? "border-primary bg-primary text-white" : "border-border bg-background"
          )}
          aria-hidden
        >
          {mainDone ? <Check className="h-3 w-3 stroke-[2]" /> : null}
        </span>
        <span className="text-sm font-medium text-foreground">Main category</span>
      </div>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors",
            subDone ? "border-primary bg-primary text-white" : "border-border bg-background"
          )}
          aria-hidden
        >
          {subDone ? <Check className="h-3 w-3 stroke-[2]" /> : null}
        </span>
        <span className="text-sm font-medium text-foreground">Sub category</span>
      </div>
    </div>
  );
}

interface VerticalStepperProps {
  stepsConfig: StepConfig[];
  currentStep: number;
  stepComplete: boolean[];
  onStepChange: (index: number) => void;
}

function VerticalCourseStepper({
  stepsConfig,
  currentStep,
  stepComplete,
  onStepChange,
}: VerticalStepperProps) {
  const stepIcon = (step: StepConfig, index: number) => {
    const ic = "h-[18px] w-[18px] shrink-0 text-current";
    switch (step.id) {
      case "category":
        return <Folder className={ic} strokeWidth={1.5} aria-hidden />;
      case "details":
        return <PageEdit className={ic} strokeWidth={1.5} aria-hidden />;
      case "lessons":
        return <Play className={ic} strokeWidth={1.5} aria-hidden />;
      case "subscriptions":
        return <CreditCard className={ic} strokeWidth={1.5} aria-hidden />;
      case "resources":
        return <Attachment className={ic} strokeWidth={1.5} aria-hidden />;
      case "mock-tests":
        return <Timer className={ic} strokeWidth={1.5} aria-hidden />;
      case "quiz":
        return <Page className={ic} strokeWidth={1.5} aria-hidden />;
      default:
        return <span className="text-xs font-semibold tabular-nums">{index + 1}</span>;
    }
  };

  return (
    <nav
      className="rounded-lg border border-border bg-card p-4 shadow-sm"
      aria-label="Course wizard steps"
    >
      <p className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Steps
      </p>
      <ol className="relative space-y-0">
        {stepsConfig.map((step, index) => {
          const done = stepComplete[index];
          const active = currentStep === index;
          /** Checkmark for completed steps only when not the current step — avoids "pre-filled" look */
          const showDoneMark = done && !active;
          const isLast = index === stepsConfig.length - 1;

          return (
            <li key={step.id} className="relative flex gap-3">
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => onStepChange(index)}
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                    showDoneMark &&
                      "border-primary bg-primary text-white shadow-sm shadow-primary/25",
                    active &&
                      !showDoneMark &&
                      "border-primary bg-primary/10 text-primary ring-2 ring-primary/20",
                    !active &&
                      !showDoneMark &&
                      "border-border bg-muted/40 text-muted-foreground hover:border-primary/40 hover:bg-muted"
                  )}
                  aria-current={active ? "step" : undefined}
                >
                  {showDoneMark ? (
                    <Check className="h-[18px] w-[18px] text-white" strokeWidth={2.5} aria-hidden />
                  ) : (
                    stepIcon(step, index)
                  )}
                </button>
                {!isLast ? (
                  <div
                    className={cn(
                      "my-1 w-px min-h-[20px] flex-1",
                      stepComplete[index] ? "bg-primary/35" : "bg-border"
                    )}
                    aria-hidden
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1 pb-6 last:pb-0">
                <button
                  type="button"
                  onClick={() => onStepChange(index)}
                  className={cn(
                    "w-full rounded-lg px-2 py-1 text-left transition-colors",
                    active ? "bg-primary/10" : "hover:bg-muted/60"
                  )}
                >
                  <span
                    className={cn(
                      "block text-sm font-semibold leading-snug",
                      active ? "text-primary" : "text-foreground"
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                    {step.hint}
                  </span>
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface FieldLabelProps {
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
}

function FieldLabel({ htmlFor, children, required }: FieldLabelProps) {
  return (
    <Label htmlFor={htmlFor}>
      <span>{children}</span>
      {required ? (
        <span className="text-danger ml-0.5 font-semibold" aria-hidden>
          *
        </span>
      ) : null}
    </Label>
  );
}

const CourseWizardPage = () => {
  const textAreaClassName =
    "border-input bg-background ring-offset-background focus-visible:ring-ring min-h-[88px] w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 disabled:opacity-60";

  const navigate = useNavigate();
  const location = useLocation();
  const { courseId } = useParams<{ courseId: string }>();
  const [searchParams] = useSearchParams();
  const viewMode = searchParams.get("mode") === "view";
  const editId = courseId ? Number(courseId) : null;

  useEffect(() => {
    if (viewMode && editId != null && !Number.isNaN(editId)) {
      navigate(`/course/courses/${editId}/view`, { replace: true });
    }
  }, [viewMode, editId, navigate]);

  const [currentStep, setCurrentStep] = useState(() => wizardStepFromState(location.state));
  /** Persisted course id before route includes `:courseId` (create flow). */
  const [draftCourseId, setDraftCourseId] = useState<number | null>(null);
  const effectiveCourseId = editId ?? draftCourseId;

  const queryClient = useQueryClient();

  const mainCategoriesQuery = useCourseEntityList("main-categories", { per_page: 200 });
  const subCategoriesQuery = useCourseEntityList("sub-categories", { per_page: 400 });
  const instructorsQuery = useCourseEntityList("instructors", { per_page: 200 });
  const detailQuery = useCourseEntityDetail("courses", editId, { enabled: editId != null });

  const modulesQuery = useCourseEntityList(
    effectiveCourseId != null ? "course-faasls" : null,
    effectiveCourseId != null ? { course_id: effectiveCourseId, per_page: 200 } : undefined,
    { enabled: effectiveCourseId != null }
  );
  const lessonsQuery = useCourseEntityList(
    effectiveCourseId != null ? "lessons" : null,
    effectiveCourseId != null ? { course_id: effectiveCourseId, per_page: 500 } : undefined,
    { enabled: effectiveCourseId != null }
  );
  const resourcesListQuery = useCourseEntityList(
    effectiveCourseId != null ? "downloadable-resources" : null,
    effectiveCourseId != null ? { course_id: effectiveCourseId, per_page: 200 } : undefined,
    { enabled: effectiveCourseId != null }
  );
  const [selectedSubscriptionPlanIds, setSelectedSubscriptionPlanIds] = useState<number[]>([]);

  const subscriptionPlansCatalog = useCourseEntityList("subscription-plans", {
    per_page: 100,
    status: "active",
  });
  const quizListQuery = useCourseEntityList(
    effectiveCourseId != null ? "quiz-files" : null,
    effectiveCourseId != null ? { course_id: effectiveCourseId, per_page: 200 } : undefined,
    { enabled: effectiveCourseId != null }
  );
  const mockTestsListQuery = useCourseEntityList(
    effectiveCourseId != null ? "mock-tests" : null,
    effectiveCourseId != null ? { course_id: effectiveCourseId, per_page: 200 } : undefined,
    { enabled: effectiveCourseId != null }
  );
  const assignmentsQuery = useCourseEntityList(
    effectiveCourseId != null ? "assignments" : null,
    effectiveCourseId != null ? { course_id: effectiveCourseId, per_page: 200 } : undefined,
    { enabled: effectiveCourseId != null }
  );

  const createMutation = useCreateCourseEntity("courses");
  const updateMutation = useUpdateCourseEntity("courses");
  const createFaaslMutation = useCreateCourseEntity("course-faasls");
  const updateFaaslMutation = useUpdateCourseEntity("course-faasls");
  const deleteFaaslMutation = useDeleteCourseEntity("course-faasls");
  const createLessonMutation = useCreateCourseEntity("lessons");
  const updateLessonMutation = useUpdateCourseEntity("lessons");
  const deleteLessonMutation = useDeleteCourseEntity("lessons");
  const createResourceMutation = useCreateCourseEntity("downloadable-resources");
  const updateResourceMutation = useUpdateCourseEntity("downloadable-resources");
  const deleteResourceMutation = useDeleteCourseEntity("downloadable-resources");
  const createQuizMutation = useCreateCourseEntity("quiz-files");
  const updateQuizMutation = useUpdateCourseEntity("quiz-files");
  const deleteQuizMutation = useDeleteCourseEntity("quiz-files");
  const createMockTestMutation = useCreateCourseEntity("mock-tests");
  const deleteMockTestMutation = useDeleteCourseEntity("mock-tests");
  const createAssignmentMutation = useCreateCourseEntity("assignments");
  const updateAssignmentMutation = useUpdateCourseEntity("assignments");
  const deleteAssignmentMutation = useDeleteCourseEntity("assignments");

  const form = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      course_main_category_id: 0,
      course_sub_category_id: 0,
      course_module_id: undefined,
      title: "",
      is_featured: false,
      is_popular: false,
      is_new: false,
      is_free: false,
      language: CourseLanguage.DARI,
      level: editId != null ? "" : CourseLevel.ESSENTIAL,
    },
  });

  const { register, handleSubmit, setValue, watch, control, formState, getValues, trigger } =
    form;

  const [savedLegacyLevel, setSavedLegacyLevel] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string | null>(null);
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState<string | null>(null);
  const hydratedCourseIdRef = useRef<number | null>(null);

  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({});

  const [resourceDrawerOpen, setResourceDrawerOpen] = useState(false);
  const [resourceDraft, setResourceDraft] = useState<{
    id?: number;
    title: string;
    file: File | null;
    existingFileUrl?: string | null;
  }>({ title: "", file: null });

  const [quizDrawerOpen, setQuizDrawerOpen] = useState(false);
  const [quizDraft, setQuizDraft] = useState<{
    id?: number;
    title: string;
    file: File | null;
    existingFileUrl?: string | null;
  }>({ title: "", file: null });

  const [mockTestFiles, setMockTestFiles] = useState<File[]>([]);
  const [mockTestsUploading, setMockTestsUploading] = useState(false);

  const [assignmentDrawerOpen, setAssignmentDrawerOpen] = useState(false);
  const [assignmentDraft, setAssignmentDraft] = useState<{
    moduleId: number;
    id: number | null;
    title: string;
    description: string;
    file: File | null;
    existingFileUrl: string | null;
  }>({
    moduleId: 0,
    id: null,
    title: "",
    description: "",
    file: null,
    existingFileUrl: null,
  });

  const [lessonDrawerOpen, setLessonDrawerOpen] = useState(false);
  const [lessonDraft, setLessonDraft] = useState<{
    moduleId: number;
    lessonId: number | null;
    title: string;
    description: string;
    videoFile: File | null;
    existingVideoUrl: string | null;
  }>({
    moduleId: 0,
    lessonId: null,
    title: "",
    description: "",
    videoFile: null,
    existingVideoUrl: null,
  });

  const [moduleRenameDialog, setModuleRenameDialog] = useState<{
    open: boolean;
    id: number;
    title: string;
  }>({ open: false, id: 0, title: "" });

  const selectedMain = watch("course_main_category_id");
  const selectedSub = watch("course_sub_category_id");

  const mainRows = useMemo(
    () => getCourseListFromResponse(mainCategoriesQuery.data),
    [mainCategoriesQuery.data]
  );

  const allSub = useMemo(
    () => getCourseListFromResponse(subCategoriesQuery.data),
    [subCategoriesQuery.data]
  );

  const filteredSubCategories = useMemo(() => {
    if (!selectedMain || Number(selectedMain) <= 0) return [];
    return allSub.filter((row) => Number(row.main_category_id) === Number(selectedMain));
  }, [allSub, selectedMain]);

  const [mainCategorySearch, setMainCategorySearch] = useState("");
  const [subCategorySearch, setSubCategorySearch] = useState("");

  const mainFilteredRows = useMemo(() => {
    const q = mainCategorySearch.trim().toLowerCase();
    if (!q) return mainRows;
    return mainRows.filter((row) => {
      const t = String(row.title ?? "").toLowerCase();
      const d = String(row.description ?? "").toLowerCase();
      return t.includes(q) || d.includes(q);
    });
  }, [mainRows, mainCategorySearch]);

  const subFilteredRows = useMemo(() => {
    const q = subCategorySearch.trim().toLowerCase();
    if (!q) return filteredSubCategories;
    return filteredSubCategories.filter((row) => {
      const t = String(row.title ?? "").toLowerCase();
      const d = String(row.description ?? "").toLowerCase();
      return t.includes(q) || d.includes(q);
    });
  }, [filteredSubCategories, subCategorySearch]);

  useEffect(() => {
    setSubCategorySearch("");
  }, [selectedMain]);

  useEffect(() => {
    const detail = getCourseEntityDetailFromResponse(detailQuery.data);
    if (!detail) return;
    setValue("course_main_category_id", Number(detail.course_main_category_id ?? 0));
    setValue("course_sub_category_id", Number(detail.course_sub_category_id ?? 0));
    const cm = Number(detail.course_module_id ?? 0);
    setValue("course_module_id", cm > 0 ? cm : undefined);
    setValue("title", String(detail.title ?? ""));
    setValue("short_description", String(detail.short_description ?? ""));
    setValue("long_description", String(detail.long_description ?? ""));
    setValue("prerequisites", String(detail.prerequisites ?? ""));
    setValue("language", normalizeCourseLanguage(detail.language));
    const nextLevel = normalizeCourseLevel(detail.level);
    setValue("level", nextLevel);
    const rawLevel = String(detail.level ?? "").trim();
    setSavedLegacyLevel(nextLevel || !rawLevel ? null : rawLevel);
    setValue("thumbnail", String(detail.thumbnail ?? ""));
    setValue("banner", String(detail.banner ?? ""));
    setThumbnailPreviewUrl(signedMediaUrl(detail.thumbnail_url));
    setBannerPreviewUrl(signedMediaUrl(detail.banner_url));
    const detailId = Number(detail.id ?? 0);
    if (hydratedCourseIdRef.current != null && hydratedCourseIdRef.current !== detailId) {
      setThumbnailFile(null);
      setBannerFile(null);
    }
    hydratedCourseIdRef.current = detailId > 0 ? detailId : hydratedCourseIdRef.current;
    const instructorId = Number(detail.instructor_id ?? 0);
    setValue("instructor_id", instructorId > 0 ? instructorId : undefined);
    setValue("is_featured", toCourseFlag(detail.is_featured));
    setValue("is_popular", toCourseFlag(detail.is_popular));
    setValue("is_new", toCourseFlag(detail.is_new));
    setValue("is_free", toCourseFlag(detail.is_free));
    const planIdsRaw = detail.subscription_plan_ids;
    if (Array.isArray(planIdsRaw)) {
      setSelectedSubscriptionPlanIds(
        planIdsRaw.map((x) => Number(x)).filter((n) => Number.isFinite(n) && n > 0)
      );
    } else {
      setSelectedSubscriptionPlanIds([]);
    }
  }, [detailQuery.data, setValue]);

  const watchedValues = watch();

  const numId = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const modulesRowsStep = useMemo(
    () => getCourseListFromResponse(modulesQuery.data),
    [modulesQuery.data]
  );
  const lessonsRowsStep = useMemo(
    () => getCourseListFromResponse(lessonsQuery.data),
    [lessonsQuery.data]
  );
  const assignmentRowsStep = useMemo(
    () => getCourseListFromResponse(assignmentsQuery.data),
    [assignmentsQuery.data]
  );

  const mainSelected = Boolean(selectedMain && Number(selectedMain) > 0);
  const subSelected = Boolean(selectedSub && Number(selectedSub) > 0);

  const selectMainCategory = (id: number) => {
    if (viewMode) return;
    setValue("course_main_category_id", id, { shouldDirty: true, shouldValidate: true });
    setValue("course_sub_category_id", 0, { shouldDirty: true });
  };

  const selectSubCategory = (id: number) => {
    if (viewMode) return;
    setValue("course_sub_category_id", id, { shouldDirty: true, shouldValidate: true });
  };

  const buildCoursePayload = (values: FormData): Record<string, unknown> => {
    const payload: Record<string, unknown> = {
      course_main_category_id: values.course_main_category_id,
      course_sub_category_id: values.course_sub_category_id,
      course_module_id:
        values.course_module_id != null && Number(values.course_module_id) > 0
          ? Number(values.course_module_id)
          : null,
      title: values.title,
      short_description: values.short_description,
      long_description: values.long_description,
      prerequisites: values.prerequisites,
      language: values.language,
      instructor_id: values.instructor_id && Number(values.instructor_id) > 0
        ? Number(values.instructor_id)
        : null,
      is_featured: toCourseFlag(values.is_featured),
      is_popular: toCourseFlag(values.is_popular),
      is_new: toCourseFlag(values.is_new),
      is_free: toCourseFlag(values.is_free),
      status: "active",
      subscription_plan_ids: selectedSubscriptionPlanIds,
    };
    if (values.level) payload.level = values.level;
    if (thumbnailFile) payload.thumbnail_file = thumbnailFile;
    else payload.thumbnail = values.thumbnail ?? "";
    if (bannerFile) payload.banner_file = bannerFile;
    else payload.banner = values.banner ?? "";
    return payload;
  };

  const rememberSavedMedia = (saved: Record<string, unknown> | null) => {
    if (!saved) return;
    setThumbnailPreviewUrl(signedMediaUrl(saved.thumbnail_url));
    setBannerPreviewUrl(signedMediaUrl(saved.banner_url));
    if (typeof saved.thumbnail === "string") setValue("thumbnail", saved.thumbnail);
    if (typeof saved.banner === "string") setValue("banner", saved.banner);
    setThumbnailFile(null);
    setBannerFile(null);
  };

  const onSubmit = async (values: FormData) => {
    const payload = buildCoursePayload(values);
    const targetId = editId ?? draftCourseId;
    try {
      if (targetId && !Number.isNaN(targetId)) {
        const res = await updateMutation.mutateAsync({ id: targetId, body: payload });
        rememberSavedMedia(getCourseEntityDetailFromResponse(res));
      } else {
        const res = await createMutation.mutateAsync(payload);
        rememberSavedMedia(getCourseEntityDetailFromResponse(res));
      }
      navigate("/course/courses");
    } catch (err) {
      toast.error(courseSaveErrorMessage(err));
    }
  };

  /**
   * Validate the fields the backend requires to create/update a course (title + categories).
   * Runs RHF/zod validation so inline errors show and we never POST data that would 422.
   * Returns false and jumps to the step owning the first invalid field.
   */
  const validateCoreCourseFields = async (): Promise<boolean> => {
    const ok = await trigger(["title", "course_main_category_id", "course_sub_category_id"]);
    if (!ok) {
      const values = getValues();
      const categoriesMissing =
        !values.course_main_category_id ||
        Number(values.course_main_category_id) <= 0 ||
        !values.course_sub_category_id ||
        Number(values.course_sub_category_id) <= 0;
      if (categoriesMissing) {
        setCurrentStep(0);
        toast.error("Select a main and sub category first.");
      } else {
        setCurrentStep(1);
        toast.error("Add a course title first.");
      }
    }
    return ok;
  };

  const ensureCoursePersisted = async (): Promise<number> => {
    if (editId != null && !Number.isNaN(editId)) return editId;
    if (draftCourseId != null) return draftCourseId;
    if (!(await validateCoreCourseFields())) {
      throw new Error("Course details are incomplete");
    }
    const payload = buildCoursePayload(getValues());
    const res = await createMutation.mutateAsync(payload);
    rememberSavedMedia(getCourseEntityDetailFromResponse(res));
    const fromEnvelope = getCourseEntityDetailFromResponse(res as unknown);
    const fallbackId =
      res && typeof res === "object" && res !== null && "id" in res
        ? (res as { id?: unknown }).id
        : undefined;
    const nid = Number(fromEnvelope?.id ?? fallbackId ?? 0);
    if (!nid) throw new Error("Course could not be saved");
    setDraftCourseId(nid);
    await queryClient.invalidateQueries({ queryKey: ["course", "entity", "courses"] });
    return nid;
  };

  const advanceStep = async () => {
    try {
      if (currentStep === 0 && !viewMode && (!mainSelected || !subSelected)) {
        toast.error("Select a main and sub category first.");
        return;
      }
      if (currentStep === 1 && !viewMode) {
        const createdNow = editId == null && draftCourseId == null;
        const nid = await ensureCoursePersisted();
        if (!createdNow) {
          const res = await updateMutation.mutateAsync({
            id: nid,
            body: buildCoursePayload(getValues()),
          });
          rememberSavedMedia(getCourseEntityDetailFromResponse(res));
        }
        if (createdNow) {
          const nextStep = Math.min(currentStep + 1, steps.length - 1);
          setCurrentStep(nextStep);
          navigate(`/course/courses/${nid}/edit`, {
            replace: true,
            state: { wizardStep: nextStep },
          });
          return;
        }
      }
      if (currentStep === 2 && !viewMode) {
        const cid = editId ?? draftCourseId ?? effectiveCourseId;
        if (cid != null && !Number.isNaN(cid)) {
          await updateMutation.mutateAsync({
            id: cid,
            body: { subscription_plan_ids: selectedSubscriptionPlanIds },
          });
          await queryClient.invalidateQueries({ queryKey: ["course", "entity", "courses"] });
          if (editId != null) {
            await queryClient.invalidateQueries({
              queryKey: ["course", "entity", "courses", "detail", editId],
            });
          }
        }
      }
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    } catch (err) {
      if (err instanceof Error && err.message === "Course details are incomplete") return;
      toast.error(courseSaveErrorMessage(err));
    }
  };

  const goToStep = async (index: number) => {
    if (index > currentStep && index >= 2 && !editId && draftCourseId == null && !viewMode) {
      try {
        const nid = await ensureCoursePersisted();
        setCurrentStep(index);
        navigate(`/course/courses/${nid}/edit`, {
          replace: true,
          state: { wizardStep: index },
        });
      } catch {
        return;
      }
      return;
    }
    setCurrentStep(index);
  };

  const invalidateCourseLists = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["course"] });
  }, [queryClient]);

  /**
   * lesson id → upload progress:
   *   -1  = queued (waiting for a slot)
   *   0–100 = uploading (percent)
   *   absent = not uploading
   */
  const [lessonVideoUploadPct, setLessonVideoUploadPct] = useState<Record<number, number>>({});

  /** Queue of pending uploads: each entry is the work to kick off when a slot opens. */
  const uploadQueueRef = useRef<Array<() => void>>([]);
  /** Count of uploads currently running (not queued). */
  const activeUploadCountRef = useRef(0);
  const MAX_CONCURRENT_UPLOADS = 4;

  const processUploadQueue = useCallback(() => {
    while (
      activeUploadCountRef.current < MAX_CONCURRENT_UPLOADS &&
      uploadQueueRef.current.length > 0
    ) {
      const next = uploadQueueRef.current.shift();
      if (next) {
        activeUploadCountRef.current += 1;
        next();
      }
    }
  }, []);

  const beginLessonVideoUpload = useCallback(
    (lessonId: number, file: File) => {
      const invalid = validateLessonVideoFile(file);
      if (invalid) {
        toast.error(invalid);
        return;
      }
      const runUpload = () => {
        setLessonVideoUploadPct((prev) => ({ ...prev, [lessonId]: 0 }));
        void uploadLessonVideoMultipart(lessonId, file, {
          onProgress: (loaded, total) =>
            setLessonVideoUploadPct((prev) => ({
              ...prev,
              [lessonId]: total > 0 ? Math.round((loaded / total) * 100) : 0,
            })),
        })
          .then(() => {
            toast.success("Video uploaded. Transcoding will run in the background.");
            setLessonVideoUploadPct((prev) => {
              const next = { ...prev };
              delete next[lessonId];
              return next;
            });
            invalidateCourseLists();
          })
          .catch((err: unknown) => {
            toast.error(err instanceof Error ? err.message : "Video upload failed");
            setLessonVideoUploadPct((prev) => {
              const next = { ...prev };
              delete next[lessonId];
              return next;
            });
            void abortLessonMultipartUpload(lessonId).catch(() => undefined);
          })
          .finally(() => {
            activeUploadCountRef.current -= 1;
            processUploadQueue();
          });
      };

      if (activeUploadCountRef.current < MAX_CONCURRENT_UPLOADS) {
        activeUploadCountRef.current += 1;
        runUpload();
      } else {
        // Mark as queued (-1) until a slot opens
        setLessonVideoUploadPct((prev) => ({ ...prev, [lessonId]: -1 }));
        uploadQueueRef.current.push(() => runUpload());
      }
    },
    [invalidateCourseLists, processUploadQueue]
  );

  const closeLessonDrawer = () => {
    setLessonDrawerOpen(false);
    setLessonDraft({
      moduleId: 0,
      lessonId: null,
      title: "",
      description: "",
      videoFile: null,
      existingVideoUrl: null,
    });
  };

  const mainLoading = mainCategoriesQuery.isFetching;
  const subLoading = subCategoriesQuery.isFetching;

  const instructorRows = useMemo(
    () =>
      (instructorsQuery.data as { data?: Array<Record<string, unknown>> } | undefined)?.data ?? [],
    [instructorsQuery.data]
  );

  const resourcesRows = useMemo(
    () => getCourseListFromResponse(resourcesListQuery.data),
    [resourcesListQuery.data]
  );
  const planCatalogRows = useMemo(
    () => getCourseListFromResponse(subscriptionPlansCatalog.data),
    [subscriptionPlansCatalog.data]
  );

  const toggleSubscriptionPlanSelection = (planId: number) => {
    if (viewMode) return;
    setSelectedSubscriptionPlanIds((prev) => {
      if (prev.includes(planId)) return prev.filter((id) => id !== planId);
      if (prev.length >= 3) return prev;
      return [...prev, planId];
    });
  };

  const quizRowsList = useMemo(
    () => getCourseListFromResponse(quizListQuery.data),
    [quizListQuery.data]
  );

  const mockTestsRows = useMemo(
    () => getCourseListFromResponse(mockTestsListQuery.data),
    [mockTestsListQuery.data]
  );

  /** Do not mark optional steps complete until there is real content (avoids “pre-checked” stepper). */
  const stepState = [
    numId(watchedValues.course_main_category_id) > 0 &&
      numId(watchedValues.course_sub_category_id) > 0,
    String(watchedValues.title ?? "").trim().length > 0,
    currentStep > 2 || selectedSubscriptionPlanIds.length > 0,
    modulesRowsStep.length >= 1 && lessonsRowsStep.length >= 1,
    resourcesRows.length >= 1,
    mockTestsRows.length >= 1,
    quizRowsList.length >= 1,
  ];

  return (
    <div
      className={cn(
        "flex min-h-0 w-full flex-col",
        currentStep === 0
          ? "h-full max-h-full flex-1 gap-4 overflow-hidden"
          : "space-y-6"
      )}
    >
      <div className={cn(currentStep === 0 && "shrink-0")}>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {editId ? "Edit course" : "Create course"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Complete each step — you can move back anytime before saving.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
        }}
        className={cn(
          "grid min-h-0 w-full gap-8 lg:grid-cols-[minmax(220px,280px)_minmax(0,1fr)]",
          currentStep === 0
            ? "min-h-0 flex-1 overflow-hidden lg:items-stretch [&>*]:min-h-0"
            : "lg:items-start"
        )}
      >
        <div className={cn("min-h-0 lg:sticky lg:top-4", currentStep === 0 ? "self-start" : "")}>
          <VerticalCourseStepper
            stepsConfig={steps}
            currentStep={currentStep}
            stepComplete={stepState}
            onStepChange={goToStep}
          />
        </div>

        <section
          className={cn(
            "min-w-0 rounded-lg border border-border bg-card p-5 md:p-6",
            currentStep === 0 && "flex min-h-0 flex-1 flex-col overflow-hidden"
          )}
        >
          <input type="hidden" {...register("course_main_category_id", { valueAsNumber: true })} />
          <input type="hidden" {...register("course_sub_category_id", { valueAsNumber: true })} />
          {currentStep === 0 && (
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
              <div className="flex shrink-0 items-start gap-3 border-b border-border pb-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Folder className="h-5 w-5 stroke-[1.5]" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Select category</h2>
                  <p className="text-sm text-muted-foreground">
                    Choose a main category, then pick a sub category on the right.
                  </p>
                </div>
              </div>

              <SelectionChips mainDone={mainSelected} subDone={subSelected} />

              <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-hidden lg:grid-cols-2 lg:gap-4">
                {/* Main categories — DESIGN: thin border, flat card, scroll inside only */}
                <div
                  className={cn(
                    "flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card p-3"
                  )}
                >
                  <h3 className="mb-2 shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Main categories
                  </h3>
                  <div className="relative mb-2 shrink-0">
                    <Search
                      className="  absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      strokeWidth={1.5}
                    />
                    <Input
                      type="search"
                      value={mainCategorySearch}
                      onChange={(e) => setMainCategorySearch(e.target.value)}
                      placeholder="Search title or description…"
                      className="h-9 border-border/90 bg-background pl-9 text-sm shadow-inner"
                      aria-label="Search main categories"
                    />
                  </div>
                  <div>
                    {mainLoading ? (
                      <div className="flex min-h-[120px] flex-1 items-center justify-center py-6">
                        <Spinner className="h-8 w-8 text-primary" />
                      </div>
                    ) : mainRows.length === 0 ? (
                      <p className="px-2 py-4 text-sm text-muted-foreground">
                        No main categories available.
                      </p>
                    ) : mainFilteredRows.length === 0 ? (
                      <p className="px-2 py-4 text-sm text-muted-foreground">
                        No matches for &quot;{mainCategorySearch.trim()}&quot;.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {mainFilteredRows.map((row) => {
                          const id = Number(row.id);
                          const title = String(row.title ?? "");
                          const descRaw = row.description;
                          const descShown = truncateDescription(descRaw, DESC_MAX_LEN);
                          const thumb = getThumbnailUrlFromRow(row);
                          const isActive = Number(selectedMain) === id;
                          return (
                            <button
                              key={String(row.id)}
                              type="button"
                              disabled={viewMode}
                              onClick={() => selectMainCategory(id)}
                              className={cn(
                                "relative z-10 flex w-full cursor-pointer items-center gap-2 rounded-lg border p-2 text-left transition-colors duration-150",
                                "disabled:pointer-events-none disabled:opacity-50",
                                isActive
                                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                                  : "border-border bg-background hover:border-primary/40 hover:bg-muted/30"
                              )}
                            >
                              <CategoryCardImage
                                thumbnailUrl={thumb}
                                endpointFallbackUrl={mainCategoryThumbnailUrl(id)}
                                title={title}
                                sizeClass="h-9 w-9"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold leading-snug text-foreground">
                                  {title}
                                </p>
                                {descShown.length > 0 ? (
                                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {descShown}
                                  </p>
                                ) : null}
                              </div>
                              <CategoryCardSelectIndicator selected={isActive} />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Sub categories */}
                <div
                  className={cn(
                    "flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card p-3"
                  )}
                >
                  <h3 className="mb-2 shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Sub categories
                  </h3>
                  <div className="relative mb-2 shrink-0">
                    <Search
                      className="  absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      strokeWidth={1.5}
                    />
                    <Input
                      type="search"
                      value={subCategorySearch}
                      onChange={(e) => setSubCategorySearch(e.target.value)}
                      placeholder="Search title or description…"
                      disabled={!mainSelected}
                      className="h-9 border-border/90 bg-background pl-9 text-sm shadow-inner disabled:opacity-50"
                      aria-label="Search sub categories"
                    />
                  </div>
                  <div>
                    {!mainSelected ? (
                      <div className="flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 px-4 py-8 text-center">
                        <Folder className="h-9 w-9 text-muted-foreground/45 stroke-[1]" />
                        <p className="text-sm text-muted-foreground">
                          Select a main category to load sub categories.
                        </p>
                      </div>
                    ) : subLoading ? (
                      <div className="flex min-h-[140px] items-center justify-center py-8">
                        <Spinner className="h-8 w-8 text-primary" />
                      </div>
                    ) : filteredSubCategories.length === 0 ? (
                      <p className="px-2 py-4 text-sm text-muted-foreground">
                        No sub categories for this main category.
                      </p>
                    ) : subFilteredRows.length === 0 ? (
                      <p className="px-2 py-4 text-sm text-muted-foreground">
                        No matches for &quot;{subCategorySearch.trim()}&quot;.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {subFilteredRows.map((row) => {
                          const id = Number(row.id);
                          const title = String(row.title ?? "");
                          const descRaw = row.description;
                          const descShown = truncateDescription(descRaw, DESC_MAX_LEN);
                          const thumb = getThumbnailUrlFromRow(row);
                          const isActive = Number(selectedSub) === id;
                          return (
                            <button
                              key={String(row.id)}
                              type="button"
                              disabled={viewMode}
                              onClick={() => selectSubCategory(id)}
                              className={cn(
                                "relative z-10 flex w-full cursor-pointer items-center gap-2 rounded-lg border p-2 text-left transition-colors duration-150",
                                "disabled:pointer-events-none disabled:opacity-50",
                                isActive
                                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                                  : "border-border bg-background hover:border-primary/40 hover:bg-muted/30"
                              )}
                            >
                              <CategoryCardImage
                                thumbnailUrl={thumb}
                                endpointFallbackUrl={subCategoryThumbnailUrl(id)}
                                title={title}
                                sizeClass="h-8 w-8"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold leading-snug text-foreground">
                                  {title}
                                </p>
                                {descShown.length > 0 ? (
                                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {descShown}
                                  </p>
                                ) : null}
                              </div>
                              <CategoryCardSelectIndicator selected={isActive} />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-4">
              <input type="hidden" {...register("thumbnail")} />
              <input type="hidden" {...register("banner")} />

              <div className="space-y-1.5">
                <FieldLabel htmlFor="course-title" required>
                  Course title
                </FieldLabel>
                <Input
                  id="course-title"
                  placeholder="e.g. Practical accounting fundamentals"
                  {...register("title")}
                  disabled={viewMode}
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="course-short-description">Short description</FieldLabel>
                <textarea
                  id="course-short-description"
                  className={textAreaClassName}
                  placeholder="One or two lines for cards and listings (shown in browse views)"
                  {...register("short_description")}
                  disabled={viewMode}
                />
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="min-w-0 space-y-1.5">
                  <FieldLabel>Long description</FieldLabel>
                  <Controller
                    name="long_description"
                    control={control}
                    render={({ field }) => (
                      <RichTextEditor
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        disabled={viewMode}
                        minHeight="min-h-[220px]"
                        placeholder="Describe modules, learning outcomes, format, and ideal audience…"
                      />
                    )}
                  />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <FieldLabel>Prerequisites</FieldLabel>
                  <Controller
                    name="prerequisites"
                    control={control}
                    render={({ field }) => (
                      <RichTextEditor
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        disabled={viewMode}
                        minHeight="min-h-[220px]"
                        placeholder="Prior courses, skills, or experience learners should have…"
                      />
                    )}
                  />
                </div>
              </div>

              <div className="grid items-start gap-4 lg:grid-cols-2">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="min-w-0 space-y-1.5">
                  <FieldLabel htmlFor="course-language">Language</FieldLabel>
                  <Controller
                    name="language"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={viewMode}
                      >
                        <SelectTrigger id="course-language">
                          <SelectValue placeholder="Teaching language" />
                        </SelectTrigger>
                        <SelectContent>
                          {COURSE_LANGUAGE_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <FieldLabel htmlFor="course-level">Level</FieldLabel>
                  <Controller
                    name="level"
                    control={control}
                    render={({ field }) => (
                      <>
                        <Select
                          value={field.value || undefined}
                          onValueChange={(value) => {
                            field.onChange(value);
                            setSavedLegacyLevel(null);
                          }}
                          disabled={viewMode}
                        >
                          <SelectTrigger id="course-level">
                            <SelectValue placeholder="Select level" />
                          </SelectTrigger>
                          <SelectContent>
                            {COURSE_LEVEL_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {savedLegacyLevel ? (
                          <p className="text-xs text-muted-foreground">
                            Saved as {courseLevelLabel(savedLegacyLevel)}. Choose a level to replace it.
                          </p>
                        ) : null}
                      </>
                    )}
                  />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <FieldLabel htmlFor="course-instructor">Instructor</FieldLabel>
                  <Controller
                    name="instructor_id"
                    control={control}
                    render={({ field }) => {
                      const sel =
                        field.value != null && Number(field.value) > 0
                          ? String(Number(field.value))
                          : SELECT_NONE_VALUE;
                      return (
                        <Select
                          value={sel}
                          onValueChange={(next) => {
                            if (next === SELECT_NONE_VALUE) field.onChange(undefined);
                            else field.onChange(Number(next));
                          }}
                          disabled={viewMode}
                        >
                          <SelectTrigger id="course-instructor">
                            <SelectValue placeholder="Choose an instructor" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={SELECT_NONE_VALUE}>No instructor</SelectItem>
                            {instructorRows.map((row) => (
                              <SelectItem
                                key={String(row.id)}
                                value={String(Number(row.user_id ?? row.id))}
                              >
                                {String(row.user_name ?? row.specialization ?? `Instructor #${row.id}`)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      );
                    }}
                  />
                </div>
                </div>
                <div className="space-y-1.5">
                  <span className="block text-sm font-medium leading-none" aria-hidden>
                    {"\u00A0"}
                  </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {COURSE_DETAIL_FLAG_FIELDS.map((key) => (
                    <Controller
                      key={key}
                      name={key}
                      control={control}
                      render={({ field }) => {
                        const checked = toCourseFlag(field.value);
                        return (
                          <label
                            htmlFor={`course-flag-${key}`}
                            className={cn(
                              "relative flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-2.5 transition-colors",
                              "hover:border-primary/40 hover:bg-muted/30",
                              checked && "border-primary bg-primary/10",
                              viewMode && "pointer-events-none opacity-60"
                            )}
                          >
                            <Checkbox
                              id={`course-flag-${key}`}
                              checked={checked}
                              onCheckedChange={(next) => field.onChange(next === true)}
                              disabled={viewMode}
                              aria-label={COURSE_DETAIL_FLAG_LABELS[key]}
                            />
                            <span className="truncate text-sm font-medium leading-none text-foreground">
                              {COURSE_DETAIL_FLAG_LABELS[key]}
                            </span>
                          </label>
                        );
                      }}
                    />
                  ))}
                </div>
                </div>
              </div>

              <div className="grid items-stretch gap-4 lg:grid-cols-2">
                <ImageDropzone
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  label="Thumbnail"
                  hint="JPEG, PNG, WebP or GIF — up to 10 MB"
                  value={thumbnailFile}
                  onSelect={(file) => {
                    setThumbnailFile(file);
                    if (!file) {
                      setValue("thumbnail", "");
                      setThumbnailPreviewUrl(null);
                    }
                  }}
                  previewMode="square"
                  initialPreviewUrl={
                    thumbnailFile ? null : thumbnailPreviewUrl ?? mediaUrlForPreview(watch("thumbnail"))
                  }
                  initialPreviewName={(watch("thumbnail") ?? "").trim() || null}
                />
                <ImageDropzone
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  label="Banner"
                  hint="Wide banner — JPEG, PNG, WebP or GIF — up to 10 MB"
                  value={bannerFile}
                  onSelect={(file) => {
                    setBannerFile(file);
                    if (!file) {
                      setValue("banner", "");
                      setBannerPreviewUrl(null);
                    }
                  }}
                  previewMode="wide"
                  initialPreviewUrl={
                    bannerFile ? null : bannerPreviewUrl ?? mediaUrlForPreview(watch("banner"))
                  }
                  initialPreviewName={(watch("banner") ?? "").trim() || null}
                />
              </div>
            </div>
          )}

          {currentStep === 2 && effectiveCourseId != null && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Subscription plans</h3>
                <p className="text-sm text-muted-foreground">
                  Pick up to three existing plans learners can use for this course. Details are loaded from
                  your catalog.
                </p>
              </div>
              {subscriptionPlansCatalog.isFetching ? (
                <div className="flex justify-center py-12">
                  <Spinner className="h-8 w-8" />
                </div>
              ) : planCatalogRows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                  No active subscription plans yet. Create them under{" "}
                  <span className="font-medium text-foreground">Subscription plans</span>, then return
                  here.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {planCatalogRows.map((row) => {
                    const pid = Number(row.id);
                    const selected = selectedSubscriptionPlanIds.includes(pid);
                    const atMax = selectedSubscriptionPlanIds.length >= 3 && !selected;
                    const name = String(row.plan_name ?? "");
                    const plain = stripHtmlToText(String(row.plan_description ?? ""));
                    const excerpt =
                      plain.length > 160 ? `${plain.slice(0, 160)}…` : plain || "No description";
                    const price =
                      typeof row.price_label === "string" && row.price_label.trim() !== ""
                        ? row.price_label
                        : row.price != null && row.price !== ""
                          ? `${String(row.price)} AFN`
                          : "—";
                    const duration =
                      row.duration_in_days != null && Number(row.duration_in_days) > 0
                        ? `${row.duration_in_days} days`
                        : "—";
                    const subType = String(row.subscription_type ?? "—");
                    return (
                      <button
                        key={pid}
                        type="button"
                        disabled={viewMode || atMax}
                        onClick={() => toggleSubscriptionPlanSelection(pid)}
                        aria-pressed={selected}
                        className={cn(
                          "flex h-full flex-col overflow-hidden rounded-xl border bg-card text-start transition-colors",
                          selected
                            ? "border-primary bg-primary/[0.04]"
                            : "border-border hover:border-primary/40",
                          (viewMode || atMax) && !selected && "cursor-not-allowed opacity-50"
                        )}
                      >
                        <div className="flex items-start gap-3 p-4">
                          <span
                            className={cn(
                              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                              selected
                                ? "border-primary bg-primary text-white"
                                : "border-border bg-background"
                            )}
                            aria-hidden
                          >
                            {selected ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-base font-semibold leading-snug text-foreground">{name}</p>
                              <span className="shrink-0 rounded-full bg-success px-2 py-0.5 text-[10px] font-medium capitalize text-white">
                                {subType}
                              </span>
                            </div>
                            <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                              {excerpt}
                            </p>
                          </div>
                        </div>
                        <dl className="mt-auto grid grid-cols-3 divide-x divide-border border-t border-border rtl:divide-x-reverse">
                          <div className="px-3 py-3">
                            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                              Price
                            </dt>
                            <dd className="mt-1 whitespace-nowrap text-sm font-semibold tabular-nums text-foreground">{price}</dd>
                          </div>
                          <div className="px-3 py-3">
                            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                              Duration
                            </dt>
                            <dd className="mt-1 text-sm font-semibold text-foreground">{duration}</dd>
                          </div>
                          <div className="px-3 py-3">
                            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                              Type
                            </dt>
                            <dd className="mt-1 text-sm font-semibold capitalize text-foreground">{subType}</dd>
                          </div>
                        </dl>
                      </button>
                    );
                  })}
                </div>
              )}
              {!viewMode ? (
                <p className="text-xs text-muted-foreground">
                  {selectedSubscriptionPlanIds.length} of 3 selected — selections are saved when you click
                  Next.
                </p>
              ) : null}
            </div>
          )}

          {currentStep === 2 && effectiveCourseId == null && (
            <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              Save <span className="font-medium text-foreground">Course details</span> first (click Next on
              that step), then you can attach subscription plans here.
            </div>
          )}

          {currentStep === 3 && effectiveCourseId != null && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Lessons</h3>
                  <p className="text-sm text-muted-foreground">
                    Each module holds lesson videos and chapter files — notes, summaries, and practice sheets.
                  </p>
                </div>
                {!viewMode ? (
                  <Button
                    type="button"
                    onClick={() => {
                      setNewModuleTitle("");
                      setModuleModalOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" strokeWidth={2} />
                    New module
                  </Button>
                ) : null}
              </div>

              {modulesRowsStep.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                  No modules yet — click &quot;New Module&quot; to create one for this course.
                </div>
              ) : (
                <div className="space-y-3">
                  {modulesRowsStep.map((mod) => {
                    const mid = Number(mod.id);
                    const open = expandedModules[mid] ?? true;
                    const lessonsForModule = lessonsRowsStep.filter(
                      (row) => Number(row.course_module_id) === mid
                    );
                    const assignmentsForModule = assignmentRowsStep.filter(
                      (row) => Number(row.course_module_id) === mid
                    );
                    const openNewLesson = () => {
                      setLessonDraft({
                        moduleId: mid,
                        lessonId: null,
                        title: "",
                        description: "",
                        videoFile: null,
                        existingVideoUrl: null,
                      });
                      setLessonDrawerOpen(true);
                    };
                    const openNewAssignment = () => {
                      setAssignmentDraft({
                        moduleId: mid,
                        id: null,
                        title: "",
                        description: "",
                        file: null,
                        existingFileUrl: null,
                      });
                      setAssignmentDrawerOpen(true);
                    };
                    return (
                      <div key={mid} className="overflow-hidden rounded-lg border border-border bg-card">
                        <div className="flex w-full items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40">
                          <button
                            type="button"
                            className="flex min-w-0 flex-1 items-center text-left font-semibold text-foreground transition-colors"
                            onClick={() =>
                              setExpandedModules((prev) => ({ ...prev, [mid]: !open }))
                            }
                            aria-expanded={open}
                          >
                            <span className="truncate">{String(mod.title ?? "")}</span>
                          </button>
                          {!viewMode ? (
                            <span className="flex shrink-0 items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2"
                                onClick={() => {
                                  setModuleRenameDialog({
                                    open: true,
                                    id: mid,
                                    title: String(mod.title ?? ""),
                                  });
                                }}
                              >
                                <EditPencil className="h-4 w-4" strokeWidth={1.5} />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-danger hover:text-danger"
                                onClick={() => {
                                  deleteFaaslMutation.mutate(mid, {
                                    onSuccess: () => invalidateCourseLists(),
                                  });
                                }}
                              >
                                <Trash className="h-4 w-4" strokeWidth={1.5} />
                              </Button>
                            </span>
                          ) : null}
                        </div>
                        {open ? (
                          <div className="grid grid-cols-1 border-t border-border lg:grid-cols-2">
                            <div className="flex min-w-0 flex-col lg:border-e lg:border-border">
                            {lessonsForModule.length === 0 ? (
                              <div className="flex min-h-48 flex-1 flex-col items-center justify-center px-4 py-8 text-center">
                                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                  Lessons
                                </p>
                                <p className="mt-2 text-sm text-muted-foreground">No lessons in this module yet.</p>
                              </div>
                            ) : (
                              <div className="space-y-3 px-4 py-4">
                              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Lessons
                              </p>
                              <div className="grid grid-cols-1 gap-3">
                              {lessonsForModule.map((lesson) => {
                                const lid = Number(lesson.id);
                                const pct = lessonVideoUploadPct[lid];
                                const isQueued = pct === -1;
                                const vStatus = String(lesson.video_status ?? "");
                                const showDeterminate = pct !== undefined && pct >= 0;
                                const showIndeterminate =
                                  pct === undefined && vStatus === "uploading";

                                return (
                                  <div
                                    key={lid}
                                    className="flex h-full flex-col gap-2 rounded-xl border border-border bg-background p-3"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-foreground">
                                          {String(lesson.title ?? "")}
                                        </p>
                                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                          {truncateDescription(lesson.description, 120) || "No description"}
                                        </p>
                                      </div>
                                      {!viewMode ? (
                                        <span className="flex shrink-0 items-center gap-1">
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 px-2"
                                            onClick={() => {
                                              setLessonDraft({
                                                moduleId: mid,
                                                lessonId: lid,
                                                title: String(lesson.title ?? ""),
                                                description: String(lesson.description ?? ""),
                                                videoFile: null,
                                                existingVideoUrl:
                                                  typeof lesson.primary_video_url === "string"
                                                    ? lesson.primary_video_url
                                                    : null,
                                              });
                                              setLessonDrawerOpen(true);
                                            }}
                                          >
                                            <EditPencil className="h-4 w-4" strokeWidth={1.5} />
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 px-2 text-danger hover:text-danger"
                                            onClick={() =>
                                              deleteLessonMutation.mutate(lid, {
                                                onSuccess: () => invalidateCourseLists(),
                                              })
                                            }
                                          >
                                            <Trash className="h-4 w-4" strokeWidth={1.5} />
                                          </Button>
                                        </span>
                                      ) : null}
                                    </div>
                                    {isQueued ? (
                                      <p className="text-[11px] text-muted-foreground">
                                        Queued — waiting for upload slot…
                                      </p>
                                    ) : showDeterminate || showIndeterminate ? (
                                      <div className="space-y-1">
                                        <div className="flex justify-between text-[11px] text-muted-foreground">
                                          <span>
                                            {showDeterminate
                                              ? "Uploading video"
                                              : "Preparing upload…"}
                                          </span>
                                          {showDeterminate ? <span>{pct}%</span> : null}
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                          {showDeterminate ? (
                                            <div
                                              className="h-full bg-primary transition-[width] duration-300"
                                              style={{ width: `${pct}%` }}
                                            />
                                          ) : (
                                            <div className="h-full w-1/3 animate-pulse rounded-full bg-primary/80" />
                                          )}
                                        </div>
                                      </div>
                                    ) : (
                                      <p className="text-[11px] text-muted-foreground">
                                        {vStatus === "failed"
                                          ? `Video failed: ${String(lesson.video_error ?? "Error")}`
                                          : vStatus === "ready"
                                            ? "Video ready"
                                            : vStatus === "queued"
                                              ? "Uploaded — transcoding queued"
                                              : vStatus
                                                ? `Video: ${vStatus.replace(/_/g, " ")}`
                                                : "No video yet"}
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                              </div>
                              </div>
                            )}
                            {!viewMode ? (
                              <button
                                type="button"
                                onClick={openNewLesson}
                                className="mt-auto flex w-full items-center justify-center gap-1.5 border-t border-border px-4 py-3 text-sm font-medium text-primary transition-colors hover:bg-muted/40"
                              >
                                <Plus className="h-4 w-4" strokeWidth={1.5} />
                                Add lesson
                              </button>
                            ) : null}
                            </div>
                            <div className="flex min-w-0 flex-col border-t border-border lg:border-t-0">
                              {assignmentsForModule.length === 0 ? (
                                <div className="flex min-h-48 flex-1 flex-col items-center justify-center px-4 py-8 text-center">
                                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    Chapter files
                                  </p>
                                  <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                                    PDF notes, class summaries, and Word or Excel practice files for this module.
                                  </p>
                                  <p className="mt-2 text-sm text-muted-foreground">No chapter files yet.</p>
                                </div>
                              ) : (
                                <div className="space-y-3 px-4 py-4">
                                <div>
                                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    Chapter files
                                  </p>
                                  <p className="mt-1 text-sm text-muted-foreground">
                                    PDF notes, class summaries, and Word or Excel practice files for this module.
                                  </p>
                                </div>
                                  <div className="grid grid-cols-1 gap-3">
                                    {assignmentsForModule.map((fileRow) => {
                                      const aid = Number(fileRow.id);
                                      const atitle = String(fileRow.title ?? "");
                                      const adesc = truncateDescription(fileRow.description, 120);
                                      const aurl = String(fileRow.assignment_file_url ?? "");
                                      return (
                                        <div
                                          key={aid}
                                          className="flex flex-col gap-2 rounded-xl border border-border bg-background p-3"
                                        >
                                          <div className="flex items-start justify-between gap-2">
                                            <div className="flex min-w-0 items-start gap-2">
                                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                                                <Page className="h-4 w-4 text-primary" strokeWidth={1.5} />
                                              </span>
                                              <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-foreground">{atitle}</p>
                                                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                                  {adesc || fileLabelFromUrl(aurl) || "File attached"}
                                                </p>
                                              </div>
                                            </div>
                                            <span className="flex shrink-0 items-center gap-1">
                                              <AttachmentFileActions url={aurl} label={atitle || "chapter file"} />
                                              {!viewMode ? (
                                                <>
                                                  <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-2"
                                                    onClick={() => {
                                                      setAssignmentDraft({
                                                        moduleId: mid,
                                                        id: aid,
                                                        title: atitle,
                                                        description: String(fileRow.description ?? ""),
                                                        file: null,
                                                        existingFileUrl: aurl || null,
                                                      });
                                                      setAssignmentDrawerOpen(true);
                                                    }}
                                                    aria-label="Edit chapter file"
                                                  >
                                                    <EditPencil className="h-4 w-4" strokeWidth={1.5} />
                                                  </Button>
                                                  <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-2 text-danger hover:text-danger"
                                                    onClick={() =>
                                                      deleteAssignmentMutation.mutate(aid, {
                                                        onSuccess: () => invalidateCourseLists(),
                                                      })
                                                    }
                                                    aria-label="Delete chapter file"
                                                  >
                                                    <Trash className="h-4 w-4" strokeWidth={1.5} />
                                                  </Button>
                                                </>
                                              ) : null}
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                              {!viewMode ? (
                                <button
                                  type="button"
                                  onClick={openNewAssignment}
                                  className="mt-auto flex w-full items-center justify-center gap-1.5 border-t border-border px-4 py-3 text-sm font-medium text-primary transition-colors hover:bg-muted/40"
                                >
                                  <Plus className="h-4 w-4" strokeWidth={1.5} />
                                  Add chapter file
                                </button>
                              ) : null}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}

              <Drawer open={assignmentDrawerOpen} onClose={() => setAssignmentDrawerOpen(false)}>
                <DrawerOverlay />
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>
                      {assignmentDraft.id != null ? "Edit chapter file" : "Add chapter file"}
                    </DrawerTitle>
                  </DrawerHeader>
                  <DrawerBody>
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="assignment-drawer-title">Title</Label>
                        <Input
                          id="assignment-drawer-title"
                          value={assignmentDraft.title}
                          onChange={(e) =>
                            setAssignmentDraft((d) => ({ ...d, title: e.target.value }))
                          }
                          placeholder="Chapter notes, summary, or practice sheet"
                          disabled={viewMode}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="assignment-drawer-description">Description</Label>
                        <textarea
                          id="assignment-drawer-description"
                          className={textAreaClassName}
                          value={assignmentDraft.description}
                          onChange={(e) =>
                            setAssignmentDraft((d) => ({ ...d, description: e.target.value }))
                          }
                          placeholder="What this file is for"
                          disabled={viewMode}
                        />
                      </div>
                      <ImageDropzone
                        accept=".pdf,.doc,.docx,.xls,.xlsx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                        label="File"
                        hint="PDF, Word, or Excel — up to 20 MB"
                        value={assignmentDraft.file}
                        onSelect={(file) => setAssignmentDraft((d) => ({ ...d, file }))}
                        previewMode="square"
                        initialPreviewUrl={
                          assignmentDraft.file
                            ? null
                            : mediaUrlForPreview(assignmentDraft.existingFileUrl)
                        }
                        initialPreviewName={
                          assignmentDraft.file
                            ? null
                            : fileLabelFromUrl(assignmentDraft.existingFileUrl) || null
                        }
                      />
                    </div>
                  </DrawerBody>
                  <DrawerFooter>
                    <Button type="button" variant="outline" onClick={() => setAssignmentDrawerOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      disabled={
                        viewMode ||
                        createAssignmentMutation.isPending ||
                        updateAssignmentMutation.isPending ||
                        assignmentDraft.moduleId <= 0 ||
                        (assignmentDraft.id == null &&
                          !assignmentDraft.title.trim() &&
                          assignmentDraft.file == null) ||
                        (assignmentDraft.id == null && assignmentDraft.file == null)
                      }
                      onClick={() => {
                        const cid = effectiveCourseId;
                        if (!cid || assignmentDraft.moduleId <= 0) return;
                        const title =
                          assignmentDraft.title.trim() ||
                          (assignmentDraft.file?.name ? assignmentDraft.file.name : "Untitled");
                        if (assignmentDraft.id != null) {
                          const body: Record<string, unknown> = {
                            course_id: cid,
                            course_module_id: assignmentDraft.moduleId,
                            title,
                            description: assignmentDraft.description.trim(),
                          };
                          if (assignmentDraft.file) body.assignment_file = assignmentDraft.file;
                          updateAssignmentMutation.mutate(
                            { id: assignmentDraft.id, body },
                            {
                              onSuccess: () => {
                                invalidateCourseLists();
                                setAssignmentDrawerOpen(false);
                              },
                            }
                          );
                          return;
                        }
                        if (!assignmentDraft.file) return;
                        createAssignmentMutation.mutate(
                          {
                            course_id: cid,
                            course_module_id: assignmentDraft.moduleId,
                            title,
                            description: assignmentDraft.description.trim(),
                            assignment_file: assignmentDraft.file,
                            status: "active",
                          },
                          {
                            onSuccess: () => {
                              invalidateCourseLists();
                              setAssignmentDrawerOpen(false);
                            },
                          }
                        );
                      }}
                    >
                      {createAssignmentMutation.isPending || updateAssignmentMutation.isPending ? (
                        <Spinner className="h-4 w-4" />
                      ) : assignmentDraft.id != null ? (
                        "Save changes"
                      ) : (
                        "Add file"
                      )}
                    </Button>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>
            </div>
          )}

          {currentStep === 3 && effectiveCourseId == null && (
            <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              Save <span className="font-medium text-foreground">Course details</span> first (click
              Next on that step), then you can add modules and lessons here.
            </div>
          )}

          {currentStep === 4 && effectiveCourseId != null && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Downloadable resources</h3>
                  <p className="text-sm text-muted-foreground">
                    Add files learners can download — drag a file into the drawer or pick one on disk.
                  </p>
                </div>
                {!viewMode ? (
                  <Button
                    type="button"
                    onClick={() => {
                      setResourceDraft({ title: "", file: null, existingFileUrl: null });
                      setResourceDrawerOpen(true);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" strokeWidth={1.5} />
                    New Resource
                  </Button>
                ) : null}
              </div>

              {resourcesRows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                  No downloadable resources yet — click &quot;New Resource&quot; to add a file.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {resourcesRows.map((row) => {
                    const rid = Number(row.id);
                    const rtitle = String(row.title ?? "");
                    const rurl = String(row.resource_file_url ?? "");
                    return (
                      <div
                        key={rid}
                        className="group relative overflow-hidden rounded-lg border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
                      >
                        <div className="absolute right-2 top-2 z-10 flex gap-1 rounded-md bg-card/90 p-0.5 opacity-0 shadow-sm backdrop-blur-sm transition-opacity group-hover:opacity-100">
                          <AttachmentFileActions url={rurl} label={rtitle || "resource"} />
                          {!viewMode ? (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2"
                                onClick={() => {
                                  setResourceDraft({
                                    id: rid,
                                    title: rtitle,
                                    file: null,
                                    existingFileUrl: rurl || null,
                                  });
                                  setResourceDrawerOpen(true);
                                }}
                                aria-label="Edit resource"
                              >
                                <EditPencil className="h-4 w-4" strokeWidth={1.5} />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-danger hover:text-danger"
                                onClick={() =>
                                  deleteResourceMutation.mutate(rid, {
                                    onSuccess: () => invalidateCourseLists(),
                                  })
                                }
                                aria-label="Delete resource"
                              >
                                <Trash className="h-4 w-4" strokeWidth={1.5} />
                              </Button>
                            </>
                          ) : null}
                        </div>
                        <div className="flex items-start gap-3 pr-14">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                            <Attachment className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-foreground">{rtitle}</p>
                            <p className="mt-1 truncate text-xs text-muted-foreground" title={rurl}>
                              {fileLabelFromUrl(rurl) || "File attached"}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <Drawer open={resourceDrawerOpen} onClose={() => setResourceDrawerOpen(false)}>
                <DrawerOverlay />
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>
                      {resourceDraft.id != null ? "Edit resource" : "New resource"}
                    </DrawerTitle>
                  </DrawerHeader>
                  <DrawerBody>
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="resource-drawer-title">Title</Label>
                        <Input
                          id="resource-drawer-title"
                          value={resourceDraft.title}
                          onChange={(e) =>
                            setResourceDraft((d) => ({ ...d, title: e.target.value }))
                          }
                          placeholder="Resource title"
                          disabled={viewMode}
                        />
                      </div>
                      <ImageDropzone
                        accept="*/*"
                        label="File"
                        hint="PDF, ZIP, or documents — up to 50 MB"
                        value={resourceDraft.file}
                        onSelect={(file) => setResourceDraft((d) => ({ ...d, file }))}
                        previewMode="square"
                        initialPreviewUrl={
                          resourceDraft.file
                            ? null
                            : mediaUrlForPreview(resourceDraft.existingFileUrl)
                        }
                        initialPreviewName={
                          resourceDraft.file
                            ? null
                            : fileLabelFromUrl(resourceDraft.existingFileUrl) || null
                        }
                      />
                    </div>
                  </DrawerBody>
                  <DrawerFooter>
                    <Button type="button" variant="outline" onClick={() => setResourceDrawerOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      disabled={
                        createResourceMutation.isPending ||
                        updateResourceMutation.isPending ||
                        viewMode ||
                        (!resourceDraft.title.trim() &&
                          resourceDraft.id == null &&
                          resourceDraft.file == null)
                      }
                      onClick={() => {
                        const cid = effectiveCourseId;
                        if (!cid) return;
                        if (
                          resourceDraft.file &&
                          resourceDraft.file.size > DOWNLOADABLE_RESOURCE_MAX_BYTES
                        ) {
                          toast.error("Downloadable files must be 50 MB or smaller.");
                          return;
                        }
                        const title =
                          resourceDraft.title.trim() ||
                          (resourceDraft.file?.name ? resourceDraft.file.name : "Untitled");
                        if (resourceDraft.id != null) {
                          const body: Record<string, unknown> = { title };
                          if (resourceDraft.file) body.resource_file = resourceDraft.file;
                          updateResourceMutation.mutate(
                            { id: resourceDraft.id, body },
                            {
                              onSuccess: () => {
                                invalidateCourseLists();
                                setResourceDrawerOpen(false);
                                setResourceDraft({ title: "", file: null, existingFileUrl: null });
                              },
                            }
                          );
                          return;
                        }
                        if (!resourceDraft.file) return;
                        createResourceMutation.mutate(
                          {
                            course_id: cid,
                            title,
                            resource_file: resourceDraft.file,
                            uploaded_at: new Date().toISOString(),
                          },
                          {
                            onSuccess: () => {
                              invalidateCourseLists();
                              setResourceDrawerOpen(false);
                              setResourceDraft({ title: "", file: null, existingFileUrl: null });
                            },
                          }
                        );
                      }}
                    >
                      {createResourceMutation.isPending || updateResourceMutation.isPending ? (
                        <Spinner className="h-4 w-4" />
                      ) : resourceDraft.id != null ? (
                        "Save changes"
                      ) : (
                        "Add resource"
                      )}
                    </Button>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>
            </div>
          )}

          {currentStep === 4 && effectiveCourseId == null && (
            <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              Save <span className="font-medium text-foreground">Course details</span> first to manage
              downloadable resources.
            </div>
          )}

          {currentStep === 5 && effectiveCourseId != null && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Mock Test</h3>
                  <p className="text-sm text-muted-foreground">
                    Upload one or more mock test PDFs. Learners can download them from the course
                    view page to practice.
                  </p>
                </div>
              </div>

              {!viewMode ? (
                <div className="space-y-3 rounded-lg border border-border bg-card p-4">
                  <MultiImageDropzone
                    accept="application/pdf"
                    label="Mock test files (PDF)"
                    hint="Drag and drop or click to add multiple PDF files."
                    maxFiles={20}
                    value={mockTestFiles}
                    onSelect={(files) =>
                      setMockTestFiles(
                        files.filter((f) => f.type === "application/pdf")
                      )
                    }
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      disabled={mockTestFiles.length === 0 || mockTestsUploading}
                      onClick={() => {
                        const cid = effectiveCourseId;
                        if (!cid || mockTestFiles.length === 0) return;
                        void (async () => {
                          setMockTestsUploading(true);
                          let failed = 0;
                          for (const file of mockTestFiles) {
                            try {
                              await createMockTestMutation.mutateAsync({
                                course_id: cid,
                                title: file.name.replace(/\.pdf$/i, "").trim() || "Mock test",
                                mock_test_file: file,
                                uploaded_at: new Date().toISOString(),
                              });
                            } catch {
                              failed += 1;
                            }
                          }
                          setMockTestFiles([]);
                          invalidateCourseLists();
                          setMockTestsUploading(false);
                          if (failed > 0) {
                            toast.error(`${failed} mock test file(s) failed to upload.`);
                          } else {
                            toast.success("Mock test files uploaded.");
                          }
                        })();
                      }}
                    >
                      {mockTestsUploading ? (
                        <Spinner className="h-4 w-4" />
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" strokeWidth={1.5} />
                          {mockTestFiles.length > 0
                            ? `Upload ${mockTestFiles.length} file(s)`
                            : "Upload files"}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ) : null}

              {mockTestsRows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                  No mock tests yet — add PDF files above.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {mockTestsRows.map((row) => {
                    const mid = Number(row.id);
                    const mtitle = String(row.title ?? "");
                    const murl = String(row.mock_test_file_url ?? "");
                    return (
                      <div
                        key={mid}
                        className="group relative overflow-hidden rounded-lg border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
                      >
                        <div className="absolute right-2 top-2 z-10 flex gap-1 rounded-md bg-card/90 p-0.5 opacity-0 shadow-sm backdrop-blur-sm transition-opacity group-hover:opacity-100">
                          <AttachmentFileActions url={murl} label={mtitle || "mock test"} />
                          {!viewMode ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-danger hover:text-danger"
                              onClick={() =>
                                deleteMockTestMutation.mutate(mid, {
                                  onSuccess: () => invalidateCourseLists(),
                                })
                              }
                              aria-label="Delete mock test"
                            >
                              <Trash className="h-4 w-4" strokeWidth={1.5} />
                            </Button>
                          ) : null}
                        </div>
                        <div className="flex items-start gap-3 pr-14">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                            <Timer className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-foreground">{mtitle}</p>
                            <p className="mt-1 truncate text-xs text-muted-foreground" title={murl}>
                              {fileLabelFromUrl(murl) || "File attached"}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {currentStep === 5 && effectiveCourseId == null && (
            <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              Save <span className="font-medium text-foreground">Course details</span> first to manage
              mock tests.
            </div>
          )}

          {currentStep === 6 && effectiveCourseId != null && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Quiz files</h3>
                  <p className="text-sm text-muted-foreground">
                    Upload quiz or assessment files — same flow as downloadable resources.
                  </p>
                </div>
                {!viewMode ? (
                  <Button
                    type="button"
                    onClick={() => {
                      setQuizDraft({ title: "", file: null, existingFileUrl: null });
                      setQuizDrawerOpen(true);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" strokeWidth={1.5} />
                    New Quiz file
                  </Button>
                ) : null}
              </div>

              {quizRowsList.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                  No quiz files yet — click &quot;New Quiz file&quot; to upload one.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {quizRowsList.map((row) => {
                    const qid = Number(row.id);
                    const qtitle = String(row.title ?? "");
                    const qurl = String(row.quiz_file_url ?? "");
                    return (
                      <div
                        key={qid}
                        className="group relative overflow-hidden rounded-lg border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
                      >
                        <div className="absolute right-2 top-2 z-10 flex gap-1 rounded-md bg-card/90 p-0.5 opacity-0 shadow-sm backdrop-blur-sm transition-opacity group-hover:opacity-100">
                          <AttachmentFileActions url={qurl} label={qtitle || "quiz file"} />
                          {!viewMode ? (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2"
                                onClick={() => {
                                  setQuizDraft({
                                    id: qid,
                                    title: qtitle,
                                    file: null,
                                    existingFileUrl: qurl || null,
                                  });
                                  setQuizDrawerOpen(true);
                                }}
                                aria-label="Edit quiz file"
                              >
                                <EditPencil className="h-4 w-4" strokeWidth={1.5} />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-danger hover:text-danger"
                                onClick={() =>
                                  deleteQuizMutation.mutate(qid, {
                                    onSuccess: () => invalidateCourseLists(),
                                  })
                                }
                                aria-label="Delete quiz file"
                              >
                                <Trash className="h-4 w-4" strokeWidth={1.5} />
                              </Button>
                            </>
                          ) : null}
                        </div>
                        <div className="flex items-start gap-3 pr-14">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                            <Page className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-foreground">{qtitle}</p>
                            <p className="mt-1 truncate text-xs text-muted-foreground" title={qurl}>
                              {fileLabelFromUrl(qurl) || "File attached"}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <Drawer open={quizDrawerOpen} onClose={() => setQuizDrawerOpen(false)}>
                <DrawerOverlay />
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>
                      {quizDraft.id != null ? "Edit quiz file" : "New quiz file"}
                    </DrawerTitle>
                  </DrawerHeader>
                  <DrawerBody>
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="quiz-drawer-title">Title</Label>
                        <Input
                          id="quiz-drawer-title"
                          value={quizDraft.title}
                          onChange={(e) => setQuizDraft((d) => ({ ...d, title: e.target.value }))}
                          placeholder="Quiz title"
                          disabled={viewMode}
                        />
                      </div>
                      <ImageDropzone
                        accept="*/*"
                        label="File"
                        hint="Drag and drop or click to choose a quiz file"
                        value={quizDraft.file}
                        onSelect={(file) => setQuizDraft((d) => ({ ...d, file }))}
                        previewMode="square"
                        initialPreviewUrl={
                          quizDraft.file ? null : mediaUrlForPreview(quizDraft.existingFileUrl)
                        }
                        initialPreviewName={
                          quizDraft.file
                            ? null
                            : fileLabelFromUrl(quizDraft.existingFileUrl) || null
                        }
                      />
                    </div>
                  </DrawerBody>
                  <DrawerFooter>
                    <Button type="button" variant="outline" onClick={() => setQuizDrawerOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      disabled={
                        createQuizMutation.isPending ||
                        updateQuizMutation.isPending ||
                        viewMode ||
                        (!quizDraft.title.trim() && quizDraft.id == null && quizDraft.file == null)
                      }
                      onClick={() => {
                        const cid = effectiveCourseId;
                        if (!cid) return;
                        const title =
                          quizDraft.title.trim() ||
                          (quizDraft.file?.name ? quizDraft.file.name : "Untitled");
                        if (quizDraft.id != null) {
                          const body: Record<string, unknown> = { title };
                          if (quizDraft.file) body.quiz_file = quizDraft.file;
                          updateQuizMutation.mutate(
                            { id: quizDraft.id, body },
                            {
                              onSuccess: () => {
                                invalidateCourseLists();
                                setQuizDrawerOpen(false);
                                setQuizDraft({ title: "", file: null, existingFileUrl: null });
                              },
                            }
                          );
                          return;
                        }
                        if (!quizDraft.file) return;
                        createQuizMutation.mutate(
                          {
                            course_id: cid,
                            title,
                            quiz_file: quizDraft.file,
                            uploaded_at: new Date().toISOString(),
                          },
                          {
                            onSuccess: () => {
                              invalidateCourseLists();
                              setQuizDrawerOpen(false);
                              setQuizDraft({ title: "", file: null, existingFileUrl: null });
                            },
                          }
                        );
                      }}
                    >
                      {createQuizMutation.isPending || updateQuizMutation.isPending ? (
                        <Spinner className="h-4 w-4" />
                      ) : quizDraft.id != null ? (
                        "Save changes"
                      ) : (
                        "Add quiz file"
                      )}
                    </Button>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>
            </div>
          )}

          {currentStep === 6 && effectiveCourseId == null && (
            <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              Save <span className="font-medium text-foreground">Course details</span> first to manage quiz
              files.
            </div>
          )}

          {!viewMode && formState.errors.title ? (
            <p className="text-sm text-danger">{formState.errors.title.message}</p>
          ) : null}

          <div className="mt-6 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentStep((prev) => Math.max(prev - 1, 0))}
            >
              Previous
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="ghost" onClick={() => navigate("/course/courses")}>
                Cancel
              </Button>
              {currentStep < steps.length - 1 ? (
                <Button
                  key="wizard-next"
                  type="button"
                  onClick={() => void advanceStep()}
                  disabled={
                    (currentStep === 0 && !viewMode && (!mainSelected || !subSelected)) ||
                    createMutation.isPending ||
                    updateMutation.isPending
                  }
                >
                  {createMutation.isPending || updateMutation.isPending ? (
                    <Spinner className="h-4 w-4" />
                  ) : (
                    "Next"
                  )}
                </Button>
              ) : (
                <Button
                  key="wizard-save"
                  type="button"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  onClick={() => void handleSubmit(onSubmit)()}
                >
                  {createMutation.isPending || updateMutation.isPending ? (
                    <Spinner className="h-4 w-4" />
                  ) : (
                    "Save course"
                  )}
                </Button>
              )}
            </div>
          </div>
        </section>
      </form>

      {moduleModalOpen ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4"
          role="presentation"
          onClick={() => setModuleModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-module-heading"
            className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
           
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="new-module-input">New module Title</Label>
              <Input
                id="new-module-input"
                value={newModuleTitle}
                onChange={(e) => setNewModuleTitle(e.target.value)}
                placeholder="e.g. Introduction"
              />
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setModuleModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  !newModuleTitle.trim() ||
                  createFaaslMutation.isPending ||
                  effectiveCourseId == null
                }
                onClick={() => {
                  const cid = effectiveCourseId;
                  if (!cid || !newModuleTitle.trim()) return;
                  createFaaslMutation.mutate(
                    { course_id: cid, title: newModuleTitle.trim() },
                    {
                      onSuccess: (res) => {
                        const fromEnvelope = getCourseEntityDetailFromResponse(res as unknown);
                        const fallbackId =
                          res && typeof res === "object" && res !== null && "id" in res
                            ? (res as { id?: unknown }).id
                            : undefined;
                        const nid = Number(fromEnvelope?.id ?? fallbackId ?? 0);
                        if (nid) setExpandedModules((prev) => ({ ...prev, [nid]: true }));
                        setModuleModalOpen(false);
                        setNewModuleTitle("");
                        invalidateCourseLists();
                      },
                    }
                  );
                }}
              >
                {createFaaslMutation.isPending ? (
                  <Spinner className="h-4 w-4" />
                ) : (
                  "Create"
                )}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {moduleRenameDialog.open ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4"
          role="presentation"
          onClick={() => setModuleRenameDialog({ open: false, id: 0, title: "" })}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-module-heading"
            className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="rename-module-heading" className="text-lg font-semibold text-foreground">
              Rename module
            </h3>
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="rename-module-input">Title</Label>
              <Input
                id="rename-module-input"
                value={moduleRenameDialog.title}
                onChange={(e) =>
                  setModuleRenameDialog((d) => ({ ...d, title: e.target.value }))
                }
                placeholder="Module title"
              />
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModuleRenameDialog({ open: false, id: 0, title: "" })}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  !moduleRenameDialog.title.trim() ||
                  updateFaaslMutation.isPending
                }
                onClick={() => {
                  updateFaaslMutation.mutate(
                    {
                      id: moduleRenameDialog.id,
                      body: { title: moduleRenameDialog.title.trim() },
                    },
                    {
                      onSuccess: () => {
                        setModuleRenameDialog({ open: false, id: 0, title: "" });
                        invalidateCourseLists();
                      },
                    }
                  );
                }}
              >
                {updateFaaslMutation.isPending ? (
                  <Spinner className="h-4 w-4" />
                ) : (
                  "Save"
                )}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {lessonDrawerOpen ? (
      <Drawer open={lessonDrawerOpen} onClose={closeLessonDrawer}>
        <DrawerOverlay />
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>
              {lessonDraft.lessonId != null ? "Edit lesson" : "New lesson"}
            </DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lesson-drawer-title" required>
                  Title
                </FieldLabel>
                <Input
                  id="lesson-drawer-title"
                  value={lessonDraft.title}
                  onChange={(e) =>
                    setLessonDraft((d) => ({ ...d, title: e.target.value }))
                  }
                  placeholder="Lesson title"
                  disabled={viewMode}
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lesson-drawer-description">Description</FieldLabel>
                <textarea
                  id="lesson-drawer-description"
                  className={textAreaClassName}
                  rows={3}
                  value={lessonDraft.description}
                  onChange={(e) =>
                    setLessonDraft((d) => ({ ...d, description: e.target.value }))
                  }
                  placeholder="Short summary for learners"
                  disabled={viewMode}
                />
              </div>
              <ImageDropzone
                accept={LESSON_VIDEO_ACCEPT}
                mediaPreview="video"
                label="Video"
                hint="MP4, M4V, WebM, MOV, AVI, 3GP, or MKV. Uploads go directly to storage in the background."
                value={lessonDraft.videoFile}
                onSelect={(file) => {
                  if (!file) {
                    setLessonDraft((d) => ({ ...d, videoFile: null }));
                    return;
                  }
                  const invalid = validateLessonVideoFile(file);
                  if (invalid) {
                    toast.error(invalid);
                    return;
                  }
                  setLessonDraft((d) => ({ ...d, videoFile: file }));
                }}
                previewMode="wide"
                initialPreviewUrl={
                  lessonDraft.videoFile ? null : lessonDraft.existingVideoUrl
                }
                initialPreviewName={
                  lessonDraft.videoFile
                    ? null
                    : lessonDraft.existingVideoUrl
                      ? "Current video"
                      : null
                }
              />
            </div>
          </DrawerBody>
          <DrawerFooter>
            <Button type="button" variant="outline" onClick={closeLessonDrawer}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                !lessonDraft.title.trim() ||
                createLessonMutation.isPending ||
                updateLessonMutation.isPending ||
                effectiveCourseId == null ||
                viewMode
              }
              onClick={() => {
                void (async () => {
                  const cid = effectiveCourseId;
                  if (!cid || !lessonDraft.title.trim()) return;
                  const title = lessonDraft.title.trim();
                  const description = lessonDraft.description.trim();
                  const videoFile = lessonDraft.videoFile;
                  const moduleId = lessonDraft.moduleId;
                  const existingLessonId = lessonDraft.lessonId;

                  try {
                    if (existingLessonId != null) {
                      const body: Record<string, unknown> = { title };
                      if (description) body.description = description;

                      await updateLessonMutation.mutateAsync({
                        id: existingLessonId,
                        body,
                      });

                      closeLessonDrawer();

                      if (videoFile) {
                        beginLessonVideoUpload(existingLessonId, videoFile);
                      } else {
                        invalidateCourseLists();
                      }
                      return;
                    }

                    const body: Record<string, unknown> = {
                      course_id: cid,
                      course_module_id: moduleId,
                      title,
                    };
                    if (description) body.description = description;

                    const res = await createLessonMutation.mutateAsync(body);
                    const row = getCourseEntityDetailFromResponse(res as unknown);
                    const newId = Number(row?.id ?? 0);

                    closeLessonDrawer();

                    if (videoFile && newId > 0) {
                      beginLessonVideoUpload(newId, videoFile);
                    } else {
                      invalidateCourseLists();
                    }
                  } catch (e: unknown) {
                    toast.error(e instanceof Error ? e.message : "Could not save lesson");
                  }
                })();
              }}
            >
              {createLessonMutation.isPending || updateLessonMutation.isPending ? (
                <Spinner className="h-4 w-4" />
              ) : (
                "Save lesson"
              )}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      ) : null}
    </div>
  );
};

export default CourseWizardPage;
