import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Check,
  ChevronsRight as FastArrowRight,
  ExternalLink as OpenNewWindow,
  Video as VideoCamera,
} from "lucide-react";
import { Button } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/features/auth";
import { RequestMethod } from "@/data/constants/methods";
import { useQueryApi } from "@/hooks";
import { useTranslation } from "@/i18n/useTranslation";
import {
  getCourseLearnFromResponse,
  useCourseLearn,
  useRecordLessonWatch,
  type CourseLearnLesson,
  type CourseLearnModule,
} from "@/hooks/useStudentLearning";
import type { ApiResponse } from "@/types/api";
import LessonVideoPlayer from "@/modules/Course/features/CourseViewPage/LessonVideoPlayer";
import {
  useLessonPlayback,
  type LessonPlaybackPayload,
} from "@/modules/Course/features/CourseViewPage/useLessonPlayback";
import { cn } from "@/lib/utils";
import { enrollmentProfileComplete } from "@/lib/studentEnrollmentProfile";
import LearnLessonTabs from "./LearnLessonTabs";
import UnitOrderModal from "./UnitOrderModal";

const AUTO_ADVANCE_DELAY = 5;
const THEATER_STORAGE_KEY = "raad-lms-player-theater";
const THEATER_MOTION_MS = 340;
const THEATER_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function clearTheaterMotion(node: HTMLElement) {
  node.style.transition = "";
  node.style.width = "";
  node.style.height = "";
  node.style.minWidth = "";
  node.style.minHeight = "";
  node.style.maxHeight = "";
  node.style.transform = "";
  node.style.transformOrigin = "";
  node.style.zIndex = "";
  node.style.position = "";
  node.style.overflow = "";
  node.style.borderRadius = "";
  node.style.borderWidth = "";
  if (node.dataset.theaterStage !== "true") return;
  const media = node.firstElementChild;
  if (!(media instanceof HTMLElement)) return;
  media.style.position = "";
  media.style.inset = "";
  media.style.width = "";
  media.style.height = "";
  media.style.aspectRatio = "";
}
const BLOCKED_SHIFT_KEYS = ["KeyI", "KeyJ", "KeyC", "KeyK"];
const BLOCKED_MOD_KEYS = ["KeyU", "KeyS", "KeyP"];

function isBlockedShortcut(event: KeyboardEvent): boolean {
  if (event.key === "F12") return true;
  const mod = event.ctrlKey || event.metaKey;
  if (!mod) return false;
  if ((event.shiftKey || event.altKey) && [...BLOCKED_SHIFT_KEYS, "KeyU"].includes(event.code)) return true;
  return !event.shiftKey && !event.altKey && BLOCKED_MOD_KEYS.includes(event.code);
}

function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return null;
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

interface StudentSelfProfile {
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  email: string | null;
  student_code?: string | null;
}

function plainText(value: string | null | undefined): string {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function PlaylistLesson({
  lesson,
  isActive,
  thumbnailUrl,
  onSelect,
}: {
  lesson: CourseLearnLesson;
  isActive: boolean;
  thumbnailUrl: string | null | undefined;
  onSelect: (lessonId: number) => void;
}) {
  const isReady = lesson.video_status === "ready" || lesson.video_status === "active";
  const duration = formatDuration(lesson.video_duration);
  const description = plainText(lesson.description);
  const poster = lesson.thumbnail_url || thumbnailUrl;
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(lesson.id)}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors",
          isActive ? "bg-primary/10" : "hover:bg-muted",
        )}
      >
        <span className="relative h-14 w-[5.5rem] shrink-0 overflow-hidden rounded-md bg-muted">
          {poster ? (
            <img src={poster} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-muted-foreground">
              <VideoCamera className="h-5 w-5" />
            </span>
          )}
          {duration ? (
            <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 py-0.5 text-[10px] font-medium tabular-nums text-white">
              {duration}
            </span>
          ) : null}
          {lesson.watched ? (
            <span className="absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check className="h-3 w-3" />
            </span>
          ) : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block line-clamp-2 text-sm font-medium leading-snug", isActive && "text-primary")}>
            {lesson.title}
          </span>
          {description ? (
            <span className="mt-0.5 block line-clamp-2 text-xs leading-snug text-muted-foreground">
              {description}
            </span>
          ) : !isReady ? (
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {lesson.video_status === "processing" ? "Processing" : "Unavailable"}
            </span>
          ) : null}
        </span>
      </button>
    </li>
  );
}

const CoursePlayerPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const { courseId } = useParams<{ courseId: string }>();
  const id = courseId ? Number(courseId) : NaN;
  const validId = !Number.isNaN(id) ? id : null;
  const [searchParams] = useSearchParams();
  const requestedLessonId = Number(searchParams.get("lesson"));
  const requestedTime = Math.max(0, Math.floor(Number(searchParams.get("t")) || 0));
  const isStudent = user?.type === "student";
  const profileQuery = useQueryApi<StudentSelfProfile | null>({
    queryKey: ["me", "student-profile", user?.id ?? null],
    url: "/me/student-profile",
    method: RequestMethod.GET,
    options: { enabled: Boolean(isStudent && user?.id) },
  });
  const studentProfile = profileQuery.data?.data ?? null;
  const profileReady = !isStudent || enrollmentProfileComplete(studentProfile, user?.email);

  useEffect(() => {
    if (!isStudent || !profileQuery.isFetched || profileQuery.isLoading) return;
    if (!profileReady) navigate("/settings", { replace: true });
  }, [isStudent, profileQuery.isFetched, profileQuery.isLoading, profileReady, navigate]);

  const learnQuery = useCourseLearn(validId, { enabled: validId != null && profileReady });
  const payload = useMemo(() => getCourseLearnFromResponse(learnQuery.data), [learnQuery.data]);
  const watermarkLabel = useMemo(() => {
    if (!user) return undefined;
    const fullName = [studentProfile?.first_name, studentProfile?.last_name]
      .filter((part) => part && part.trim())
      .join(" ")
      .trim();
    const displayName = fullName || user.name || "Student";
    const studentId =
      studentProfile?.student_code ||
      (payload?.student_code ? String(payload.student_code) : "") ||
      String(user.id);
    return `${displayName} · ${studentId}`;
  }, [payload?.student_code, studentProfile, user]);
  const recordWatch = useRecordLessonWatch();

  const lessons = useMemo(() => payload?.lessons ?? [], [payload]);
  const modules = useMemo(() => payload?.modules ?? [], [payload]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [openModuleId, setOpenModuleId] = useState<number | null>(null);
  const [watchSession, setWatchSession] = useState("");
  const [autoAdvanceCountdown, setAutoAdvanceCountdown] = useState<number | null>(null);
  const [unitPrompt, setUnitPrompt] = useState<{
    blockingId: number;
    targetId: number;
    lessonId: number | null;
  } | null>(null);
  const [dismissedUnitIds, setDismissedUnitIds] = useState<number[]>([]);
  const [theaterMode, setTheaterMode] = useState(() => {
    try {
      return window.localStorage.getItem(THEATER_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef(0);
  const didInitModule = useRef(false);
  const didApplyResume = useRef(false);
  const reportedSessions = useRef<Set<string>>(new Set());

  useEffect(() => {
    didInitModule.current = false;
    didApplyResume.current = false;
    setOpenModuleId(null);
    setSelectedId(null);
    setUnitPrompt(null);
    setDismissedUnitIds([]);
  }, [validId]);

  useEffect(() => {
    if (lessons.length === 0) return;
    setSelectedId((prev) => {
      if (prev != null && lessons.some((lesson) => lesson.id === prev)) return prev;
      if (!didApplyResume.current && Number.isFinite(requestedLessonId)) {
        const match = lessons.find((lesson) => lesson.id === requestedLessonId);
        if (match) {
          didApplyResume.current = true;
          return match.id;
        }
      }
      didApplyResume.current = true;
      return lessons[0]?.id ?? null;
    });
  }, [lessons, requestedLessonId]);

  useEffect(() => {
    if (didInitModule.current || modules.length === 0 || selectedId == null) return;
    const lesson = lessons.find((item) => item.id === selectedId);
    setOpenModuleId(lesson?.course_module_id ?? modules[0]?.id ?? null);
    didInitModule.current = true;
  }, [modules, lessons, selectedId]);

  useEffect(() => {
    if (selectedId == null) return;
    setWatchSession(crypto.randomUUID());
  }, [selectedId]);

  const selectedLesson: CourseLearnLesson | null = useMemo(
    () => lessons.find((lesson) => lesson.id === selectedId) ?? null,
    [lessons, selectedId],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isBlockedShortcut(event)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const block = (event: Event) => event.preventDefault();
    document.addEventListener("keydown", onKey, { capture: true });
    document.addEventListener("contextmenu", block, { capture: true });
    document.addEventListener("copy", block, { capture: true });
    document.addEventListener("cut", block, { capture: true });
    document.addEventListener("dragstart", block, { capture: true });
    return () => {
      document.removeEventListener("keydown", onKey, { capture: true });
      document.removeEventListener("contextmenu", block, { capture: true });
      document.removeEventListener("copy", block, { capture: true });
      document.removeEventListener("cut", block, { capture: true });
      document.removeEventListener("dragstart", block, { capture: true });
    };
  }, []);

  const unitLessons = useCallback(
    (moduleId: number) => lessons.filter((lesson) => lesson.course_module_id === moduleId),
    [lessons],
  );

  const blockingUnitFor = useCallback(
    (moduleId: number | null): CourseLearnModule | null => {
      if (moduleId == null || dismissedUnitIds.includes(moduleId)) return null;
      const targetIndex = modules.findIndex((module) => module.id === moduleId);
      // Nearest unfinished chapter before this one — never jump back to chapter 1
      // while a later chapter is still incomplete.
      for (let index = targetIndex - 1; index >= 0; index -= 1) {
        const earlier = modules[index];
        if (earlier && unitLessons(earlier.id).some((lesson) => !lesson.watched)) return earlier;
      }
      return null;
    },
    [modules, unitLessons, dismissedUnitIds],
  );

  const chapterLabel = useCallback(
    (moduleId: number | null) => {
      const index = modules.findIndex((module) => module.id === moduleId);
      const number = index >= 0 ? index + 1 : 1;
      const numbered = t("coursePlayer.chapterLabel").replace("{n}", String(number));
      const title = index >= 0 ? modules[index]?.title?.trim() : "";
      if (!title) return numbered;
      const lowered = title.toLowerCase();
      if (lowered.includes("chapter") || lowered.includes("فصل") || title.includes(String(number))) {
        return title;
      }
      return `${numbered}: ${title}`;
    },
    [modules, t],
  );

  const requestOpenModule = useCallback(
    (moduleId: number | null) => {
      const blocking = blockingUnitFor(moduleId);
      if (blocking && moduleId != null) {
        setUnitPrompt({ blockingId: blocking.id, targetId: moduleId, lessonId: null });
        return;
      }
      setOpenModuleId(moduleId);
    },
    [blockingUnitFor],
  );

  const currentIndex = useMemo(
    () => lessons.findIndex((lesson) => lesson.id === selectedId),
    [lessons, selectedId],
  );

  const nextLesson = currentIndex >= 0 && currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;
  const prevLesson = currentIndex > 0 ? lessons[currentIndex - 1] : null;

  const openLesson = useCallback((lessonId: number) => {
    const lesson = lessons.find((item) => item.id === lessonId);
    if (lesson) setOpenModuleId(lesson.course_module_id);
    setSelectedId(lessonId);
    if (lessonId === selectedId) setWatchSession(crypto.randomUUID());
    if (autoAdvanceTimerRef.current) clearInterval(autoAdvanceTimerRef.current);
    setAutoAdvanceCountdown(null);
  }, [lessons, selectedId]);

  const goToLesson = useCallback(
    (lessonId: number) => {
      const lesson = lessons.find((item) => item.id === lessonId);
      const blocking = lesson ? blockingUnitFor(lesson.course_module_id) : null;
      if (lesson && blocking) {
        if (autoAdvanceTimerRef.current) clearInterval(autoAdvanceTimerRef.current);
        setAutoAdvanceCountdown(null);
        setUnitPrompt({ blockingId: blocking.id, targetId: lesson.course_module_id, lessonId });
        return;
      }
      openLesson(lessonId);
    },
    [lessons, blockingUnitFor, openLesson],
  );

  const cancelAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current) clearInterval(autoAdvanceTimerRef.current);
    setAutoAdvanceCountdown(null);
  }, []);

  const handleLessonEnded = useCallback(() => {
    if (!nextLesson) return;
    countdownRef.current = AUTO_ADVANCE_DELAY;
    setAutoAdvanceCountdown(AUTO_ADVANCE_DELAY);
    const upcoming = nextLesson;
    autoAdvanceTimerRef.current = setInterval(() => {
      countdownRef.current -= 1;
      setAutoAdvanceCountdown(countdownRef.current);
      if (countdownRef.current <= 0) {
        if (autoAdvanceTimerRef.current) clearInterval(autoAdvanceTimerRef.current);
        setAutoAdvanceCountdown(null);
        goToLesson(upcoming.id);
      }
    }, 1000);
  }, [nextLesson, goToLesson]);

  const handleEngaged = useCallback(() => {
    if (selectedId == null || watchSession === "") return;
    const key = `${selectedId}:${watchSession}`;
    if (reportedSessions.current.has(key)) return;
    reportedSessions.current.add(key);
    recordWatch.mutate({ lesson_id: selectedId, session_id: watchSession });
  }, [recordWatch, selectedId, watchSession]);

  const handleProgress = useCallback((seconds: number) => {
    if (selectedId == null || watchSession === "") return;
    recordWatch.mutate({
      lesson_id: selectedId,
      session_id: watchSession,
      position_seconds: Math.max(0, Math.floor(seconds)),
    });
  }, [recordWatch, selectedId, watchSession]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) clearInterval(autoAdvanceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(THEATER_STORAGE_KEY, theaterMode ? "1" : "0");
    } catch {
      // Preference is optional when storage is blocked.
    }
  }, [theaterMode]);

  const headerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const lessonRef = useRef<HTMLDivElement>(null);
  const playlistRef = useRef<HTMLElement>(null);
  const theaterFrames = useRef<Map<HTMLElement, DOMRect> | null>(null);
  const theaterTimers = useRef<number[]>([]);
  const theaterRafs = useRef<number[]>([]);

  const toggleTheater = useCallback(() => {
    if (!prefersReducedMotion()) {
      theaterTimers.current.forEach((timer) => window.clearTimeout(timer));
      theaterTimers.current = [];
      theaterRafs.current.forEach((id) => window.cancelAnimationFrame(id));
      theaterRafs.current = [];
      const nodes = [headerRef.current, stageRef.current, lessonRef.current, playlistRef.current].filter(
        (node): node is HTMLElement => node != null,
      );
      const frames = new Map(nodes.map((node) => [node, node.getBoundingClientRect()]));
      nodes.forEach(clearTheaterMotion);
      theaterFrames.current = frames;
    }
    setTheaterMode((current) => !current);
  }, []);

  useLayoutEffect(() => {
    const frames = theaterFrames.current;
    theaterFrames.current = null;
    if (!frames || prefersReducedMotion()) return;

    const cleanups: Array<() => void> = [];
    frames.forEach((from, node) => {
      const to = node.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(from.width - to.width) < 0.5 && Math.abs(from.height - to.height) < 0.5) {
        return;
      }

      const shapeStage =
        window.matchMedia("(min-width: 1024px)").matches && node.dataset.theaterStage === "true";
      const entering = theaterMode && shapeStage;
      const leaving = !theaterMode && shapeStage;
      node.style.transition = "none";
      node.style.transformOrigin = "top left";
      node.style.minWidth = "0";
      node.style.minHeight = "0";
      node.style.maxHeight = "none";
      node.style.overflow = "hidden";
      node.style.width = `${from.width}px`;
      node.style.height = `${from.height}px`;
      node.style.transform = `translate(${dx}px, ${dy}px)`;
      if (node.dataset.theaterStage === "true") {
        node.style.position = "relative";
        node.style.zIndex = "2";
        if (entering || leaving) {
          node.style.borderRadius = entering ? "0.75rem" : "0px";
          node.style.borderWidth = entering ? "2px" : "0px";
        }
        const media = node.firstElementChild;
        if (media instanceof HTMLElement) {
          media.style.position = "absolute";
          media.style.inset = "0";
          media.style.width = "100%";
          media.style.height = "100%";
          media.style.aspectRatio = "auto";
        }
      } else if (node === playlistRef.current) {
        node.style.position = "relative";
        node.style.zIndex = "1";
      }

      const motion = `${THEATER_MOTION_MS}ms ${THEATER_EASE}`;
      const start = () => {
        node.style.transition = `width ${motion}, height ${motion}, transform ${motion}, border-radius ${motion}, border-width ${motion}`;
        node.style.width = `${to.width}px`;
        node.style.height = `${to.height}px`;
        node.style.transform = "translate(0px, 0px)";
        if (entering || leaving) {
          node.style.borderRadius = entering ? "0px" : "0.75rem";
          node.style.borderWidth = entering ? "0px" : "2px";
        }
      };
      const raf = window.requestAnimationFrame(() => {
        void node.offsetWidth;
        start();
      });
      theaterRafs.current.push(raf);
      cleanups.push(() => window.cancelAnimationFrame(raf));

      const timer = window.setTimeout(() => clearTheaterMotion(node), THEATER_MOTION_MS + 40);
      theaterTimers.current.push(timer);
      cleanups.push(() => window.clearTimeout(timer));
    });

    return () => {
      cleanups.forEach((cancel) => cancel());
    };
  }, [theaterMode]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase() ?? "";
      if (event.defaultPrevented) return;
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) return;
      const insidePlayer = target?.closest("[data-lesson-player]");
      if (event.key === "n" || event.key === "N") {
        if (nextLesson) goToLesson(nextLesson.id);
      } else if (event.key === "p" || event.key === "P") {
        if (prevLesson) goToLesson(prevLesson.id);
      } else if (
        (event.key === "t" || event.key === "T") &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.shiftKey &&
        !unitPrompt &&
        !insidePlayer
      ) {
        event.preventDefault();
        toggleTheater();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [nextLesson, prevLesson, goToLesson, unitPrompt, toggleTheater]);

  const canPlay =
    selectedLesson != null &&
    (selectedLesson.video_status === "ready" || selectedLesson.video_status === "active");

  const playbackQuery = useLessonPlayback(selectedId, Boolean(canPlay && selectedId != null && profileReady));
  const playbackEnvelope = playbackQuery.data as ApiResponse<LessonPlaybackPayload> | undefined;
  const playbackPayload = playbackEnvelope?.data;
  const src =
    playbackPayload && typeof playbackPayload.src === "string" && playbackPayload.src.length > 0
      ? playbackPayload.src
      : "";
  const pType = playbackPayload?.type === "hls" ? "hls" : "progressive";

  const loading = validId == null || learnQuery.isLoading || (isStudent && (profileQuery.isLoading || !profileReady));
  const forbidden =
    learnQuery.isError &&
    learnQuery.error instanceof Error &&
    /enrolled|Forbidden|403/i.test(learnQuery.error.message);

  if (validId == null) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-sm text-muted-foreground">Invalid course.</p>
        <Button type="button" variant="outline" onClick={() => navigate("/student")}>
          My learning
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-6">
        <Spinner className="h-10 w-10 text-primary" />
      </div>
    );
  }

  if (forbidden || learnQuery.isError || !payload) {
    return (
      <div className="mx-auto max-w-lg space-y-4 p-6">
        <p className="text-sm text-muted-foreground">
          {forbidden
            ? "You don't have access to this course. Your subscription may have ended, or you are not enrolled."
            : "Could not load this course."}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" asChild>
            <Link to={`/course/courses/${validId}/view`}>View course details</Link>
          </Button>
          <Button type="button" onClick={() => navigate("/student")}>
            My learning
          </Button>
        </div>
      </div>
    );
  }

  const course = payload.course;
  const moduleMap = new Map<number, CourseLearnModule>(modules.map((module) => [module.id, module]));
  const groupedLessons: { module: CourseLearnModule | null; lessons: CourseLearnLesson[] }[] = [];
  for (const lesson of lessons) {
    const mod = moduleMap.get(lesson.course_module_id) ?? null;
    const modKey = mod?.id ?? -1;
    let group = groupedLessons.find((item) => (item.module?.id ?? -1) === modKey);
    if (!group) {
      group = { module: mod, lessons: [] };
      groupedLessons.push(group);
    }
    group.lessons.push(lesson);
  }

  const openModule = modules.find((module) => module.id === openModuleId) ?? null;
  const chapterFiles = (payload.chapter_files ?? []).filter(
    (file) => openModuleId != null && file.course_module_id === openModuleId,
  );
  const resources = payload.downloadable_resources ?? [];
  const mockTests = payload.mock_tests ?? [];
  const quizFiles = payload.quiz_files ?? [];
  const chapterTitle = openModule?.title?.trim() || t("coursePlayer.chapterFallback");
  const startBlockingUnit = () => {
    if (!unitPrompt) return;
    const blockingLessons = unitLessons(unitPrompt.blockingId);
    const target = blockingLessons.find((lesson) => !lesson.watched) ?? blockingLessons[0];
    setUnitPrompt(null);
    if (target) openLesson(target.id);
    else setOpenModuleId(unitPrompt.blockingId);
  };

  const continueToTargetUnit = () => {
    if (!unitPrompt) return;
    setDismissedUnitIds((prev) => [...prev, unitPrompt.targetId]);
    if (unitPrompt.lessonId != null) openLesson(unitPrompt.lessonId);
    else setOpenModuleId(unitPrompt.targetId);
    setUnitPrompt(null);
  };

  const lessonBody = (
    <>
      {autoAdvanceCountdown !== null && nextLesson ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
          <div className="flex items-center gap-2">
            <FastArrowRight className="h-4 w-4 shrink-0 text-primary" />
            <p className="text-sm">
              <span className="font-medium">Up next:</span>{" "}
              <span className="text-muted-foreground">{nextLesson.title}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-sm tabular-nums text-muted-foreground">{autoAdvanceCountdown}s</span>
            <Button type="button" size="sm" onClick={() => goToLesson(nextLesson.id)}>
              Play now
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={cancelAutoAdvance}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      <LearnLessonTabs
        lesson={selectedLesson}
        chapterTitle={chapterTitle}
        chapterFiles={chapterFiles}
        resources={resources}
        mockTests={mockTests}
        quizFiles={quizFiles}
      />
    </>
  );

  const playerFrameClass = theaterMode
    ? "aspect-video lg:max-h-[calc(100svh-10.5rem)]"
    : "aspect-video";

  return (
    <div
      className={cn(
        "select-none py-6 print:hidden",
        theaterMode ? "w-full max-w-none" : "mx-auto max-w-7xl px-4 md:px-6",
      )}
      onContextMenu={(event) => event.preventDefault()}
    >
      <UnitOrderModal
        open={unitPrompt != null}
        firstUnitLabel={chapterLabel(unitPrompt?.blockingId ?? null)}
        targetUnitLabel={chapterLabel(unitPrompt?.targetId ?? null)}
        onStartFirst={startBlockingUnit}
        onContinue={continueToTargetUnit}
        onClose={() => setUnitPrompt(null)}
      />
      <div
        ref={headerRef}
        className={cn("mb-5 flex items-center justify-between gap-4", theaterMode && "px-4 md:px-6")}
      >
        <h1 className="min-w-0 break-words text-xl font-semibold tracking-tight md:text-2xl">{course.title}</h1>
        <Button type="button" variant="outline" size="sm" className="shrink-0 gap-2" asChild>
          <Link to={`/course/courses/${validId}/view`}>
            <OpenNewWindow className="h-4 w-4" />
            View course details
          </Link>
        </Button>
      </div>

      <div
        className={cn(
          "grid gap-x-6 gap-y-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start",
          theaterMode && "px-4 md:px-6",
        )}
      >
        <div className={cn("min-w-0", theaterMode && "lg:col-span-2")}>
          <div className={cn(theaterMode && "lg:-mx-10")}>
            <div
              ref={stageRef}
              data-theater-stage="true"
              className={cn(
                "overflow-hidden rounded-xl border-2 border-neutral-900 bg-black dark:border-transparent",
                theaterMode && "lg:rounded-none lg:border-0",
              )}
            >
              {playbackQuery.isLoading ? (
                <div className={cn("flex items-center justify-center bg-black", playerFrameClass)}>
                  <Spinner className="h-10 w-10 text-primary" />
                </div>
              ) : src ? (
                <LessonVideoPlayer
                  key={String(selectedId)}
                  className="rounded-none"
                  src={src}
                  playbackType={pType}
                  playerToken={playbackPayload?.session ?? undefined}
                  watermarkText={watermarkLabel ?? "Raad - dedicated home of ACCA and CIA in Afghanistan"}
                  onEnded={handleLessonEnded}
                  onEngaged={handleEngaged}
                  onProgress={handleProgress}
                  startAt={selectedId === requestedLessonId ? requestedTime : 0}
                  onPrevious={() => prevLesson && goToLesson(prevLesson.id)}
                  onNext={() => nextLesson && goToLesson(nextLesson.id)}
                  hasPrevious={prevLesson != null}
                  hasNext={nextLesson != null}
                  theaterMode={theaterMode}
                  onToggleTheater={toggleTheater}
                />
              ) : (
                <div
                  className={cn(
                    "flex flex-col items-center justify-center gap-3 bg-black px-4 text-center",
                    playerFrameClass,
                  )}
                >
                  <VideoCamera className="h-10 w-10 text-white/20" />
                  <p className="text-sm text-white/50">
                    {selectedLesson ? "Video is not available for this lesson yet." : "Select a lesson to start."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          ref={lessonRef}
          className={cn("min-w-0 space-y-5", !theaterMode && "lg:col-start-1 lg:row-start-2")}
        >
          {lessonBody}
        </div>

        <aside
          ref={playlistRef}
          className={cn(
            "space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto",
            !theaterMode && "lg:col-start-2 lg:row-span-2 lg:row-start-1",
          )}
        >
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {groupedLessons
              .filter((group) => group.module == null)
              .map((group, groupIndex) => (
                <ul key={`ungrouped-${groupIndex}`} className="space-y-1 border-b border-border px-2 py-2">
                  {group.lessons.map((lesson) => (
                    <PlaylistLesson
                      key={lesson.id}
                      lesson={lesson}
                      isActive={lesson.id === selectedId}
                      thumbnailUrl={course.thumbnail_url}
                      onSelect={goToLesson}
                    />
                  ))}
                </ul>
              ))}
            <Accordion
              className="w-full"
              value={openModuleId != null ? [String(openModuleId)] : []}
              onValueChange={(next) => {
                const raw = next[0];
                requestOpenModule(raw == null || raw === "" ? null : Number(raw));
              }}
            >
              {groupedLessons
                .filter((group) => group.module != null)
                .map((group) => (
                  <AccordionItem key={group.module!.id} value={String(group.module!.id)}>
                    <AccordionTrigger className="px-3">
                      <span className="truncate">{group.module!.title}</span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <ul className="space-y-1">
                        {group.lessons.map((lesson) => (
                          <PlaylistLesson
                            key={lesson.id}
                            lesson={lesson}
                            isActive={lesson.id === selectedId}
                            thumbnailUrl={course.thumbnail_url}
                            onSelect={goToLesson}
                          />
                        ))}
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                ))}
            </Accordion>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CoursePlayerPage;
