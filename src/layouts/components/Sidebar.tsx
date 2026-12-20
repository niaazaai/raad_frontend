import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, LifeBuoy, Settings, CircleUser as UserCircle, Crown as UserCrown, Lock, BookOpen as OpenBook, ChevronDown as NavArrowDown, ClipboardCheck, Activity, UserCheck as UserBadgeCheck, GraduationCap, Presentation, Newspaper as Post, CircleDollarSign as DollarCircle, ChartColumn as StatsReport, BookOpenText as PageFlip, CalendarArrowDown, Coins, FilePen as PageEdit, HandCoins as HandCash, List, ClipboardList, ExternalLink as OpenNewWindow } from "lucide-react";
import { BookOpen as Learning } from "lucide-react";
import { ShieldUserIcon } from "@/components/icons/sidebar-icons";
import { useAuth } from "@/features/auth";
import { useTranslation, type TranslationKey } from "@/i18n/useTranslation";
import { useLocaleStore } from "@/store/locale/localeStore";
import { isRtlLocale } from "@/data/enums/locale";
import {
  buildCourseSidebarRows,
  COURSE_MODULE_ANY_PERMISSIONS,
} from "@/modules/Course/data/courseSidebarNav";
import type { CourseSidebarRow } from "@/modules/Course/data/courseSidebarNav";
import { COURSE_ENTITY_REGISTRY } from "@/modules/Course/data/courseRegistry";
import {
  CourseEntitySidebarIcon,
  CourseOverviewIcon,
} from "@/modules/Course/data/courseEntitySidebarIcons";
import { PendingCountBadge } from "@/modules/Course/components/PendingCountBadge";
import { useCourseOverviewStats } from "@/modules/Course/hooks/useCourseOverviewStats";
import { parseCourseOverviewStats } from "@/modules/Course/data/models";
import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import NavUser from "./NavUser";

interface NavItem {
  title: string;
  path?: string;
  icon: React.ReactNode;
  permission?: string;
  anyPermission?: string[];
  /** Spatie role name(s); e.g. activity log visible only with `root`. */
  anyRole?: string[];
  children?: NavItem[];
  skipChildPermissionFilter?: boolean;
  navKey?: string;
}

/**
 * Maps the canonical (English) nav titles — kept stable for group-expand keys —
 * to their translation keys so labels localize without breaking state logic.
 */
const NAV_TITLE_KEYS: Record<string, TranslationKey> = {
  Dashboard: "sidebar.dashboard",
  "User Management": "sidebar.userManagement",
  "Activity log": "sidebar.activityLog",
  Users: "sidebar.users",
  Roles: "sidebar.roles",
  Permissions: "sidebar.permissions",
  Settings: "sidebar.settings",
  Courses: "sidebar.courses",
  Overview: "sidebar.overview",
  Instructors: "sidebar.instructors",
  Students: "sidebar.students",
  Reports: "sidebar.reports",
  "Student report": "sidebar.studentReport",
  Finance: "sidebar.finance",
  "Finance report": "sidebar.financeReport",
  Invoices: "sidebar.invoices",
  "Upcoming dues": "sidebar.upcomingDues",
  Transactions: "sidebar.transactions",
  "Manual invoice": "sidebar.manualInvoice",
  "Manual invoices": "sidebar.manualInvoices",
  "Service income": "sidebar.manualInvoices",
  "Receive payment": "sidebar.receivePayment",
  Classes: "sidebar.classes",
  Attendance: "sidebar.attendance",
  Blogs: "sidebar.blogs",
  "My learning": "sidebar.myLearning",
  Help: "sidebar.help",
  "Main categories": "sidebar.mainCategories",
  "Sub categories": "sidebar.subCategories",
  "Student discounts": "sidebar.studentDiscounts",
  "Modules (faasl)": "sidebar.modules",
  Lessons: "sidebar.lessons",
  Assignments: "sidebar.assignments",
  "Downloadable resources": "sidebar.downloadableResources",
  "Quiz files": "sidebar.quizFiles",
  "Plans": "sidebar.subscriptionPlans",
  "Subscription": "sidebar.studentSubscriptions",
};

function linkIsActive(pathname: string, itemPath: string): boolean {
  if (itemPath === "/student") {
    return pathname === "/student" || pathname.startsWith("/learn/course");
  }
  if (itemPath === "/course") {
    return pathname === "/course";
  }
  if (itemPath === "/instructors") {
    return pathname === "/instructors";
  }
  if (itemPath === "/classes") {
    return (
      (pathname === "/classes" || pathname.startsWith("/classes/")) &&
      !pathname.includes("/attendance")
    );
  }
  if (itemPath === "/attendance") {
    return pathname === "/attendance" || pathname.includes("/attendance");
  }
  if (itemPath === "/students") {
    return pathname === "/students";
  }
  if (itemPath === "/finance") {
    return pathname === "/finance";
  }
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

function courseRowsToNavItems(rows: CourseSidebarRow[]): NavItem[] {
  return rows.map((row, index) => {
    if (row.kind === "overview") {
      return {
        navKey: "course-overview",
        title: "Overview",
        path: "/course",
        icon: <CourseOverviewIcon />,
        anyPermission: COURSE_MODULE_ANY_PERMISSIONS,
      };
    }
    const cfg = COURSE_ENTITY_REGISTRY[row.slug];
    const path = row.slug === "courses" ? "/course/courses" : `/course/${row.slug}`;
    const sidebarTitle =
      row.slug === "subscription-plans"
        ? "Plans"
        : row.slug === "student-subscriptions"
          ? "Subscription"
          : cfg.title;
    return {
      navKey: `course-entity-${row.slug}-${index}`,
      title: sidebarTitle,
      path,
      icon: <CourseEntitySidebarIcon slug={row.slug} />,
      permission: cfg.permission,
    };
  });
}

const iconLg = "h-[18px] w-[18px] shrink-0 stroke-2";
const iconSm = "h-4 w-4 shrink-0 stroke-2";

const baseNavItems: NavItem[] = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: <LayoutDashboard className={iconLg} />,
  },
  {
    title: "User Management",
    icon: <ShieldUserIcon className={iconLg} />,
    children: [
      {
        title: "Activity log",
        path: "/activity-log",
        icon: <Activity className={iconSm} />,
        anyRole: ["root"],
      },
      {
        title: "Users",
        path: "/users",
        icon: <UserCircle className={iconSm} />,
        permission: "users.read",
      },
      {
        title: "Roles",
        path: "/roles",
        icon: <UserCrown className={iconSm} />,
        permission: "roles.read",
      },
      {
        title: "Permissions",
        path: "/permissions",
        icon: <Lock className={iconSm} />,
        permission: "permissions.read",
      },
    ],
  },
  {
    title: "Settings",
    path: "/settings",
    icon: <Settings className={iconLg} />,
  },
];

const Sidebar = () => {
  const { hasPermission, hasAnyPermission, hasAnyRole, user } = useAuth();
  const canSeePendingSubscriptions = hasPermission(
    COURSE_ENTITY_REGISTRY["student-subscriptions"].permission
  );
  const { data: overviewStats } = useCourseOverviewStats(canSeePendingSubscriptions);
  const pendingSubscriptionCount =
    parseCourseOverviewStats(overviewStats?.data).pending_subscriptions_count ?? 0;
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const location = useLocation();
  const { setOpenMobile } = useSidebar();
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const side = isRtlLocale(locale) ? "right" : "left";

  const displayTitle = (title: string): string =>
    NAV_TITLE_KEYS[title] ? t(NAV_TITLE_KEYS[title]) : title;

  const courseNavChildren = useMemo(
    () => courseRowsToNavItems(buildCourseSidebarRows(hasPermission)),
    [hasPermission]
  );

  const navItems: NavItem[] = useMemo(
    () => [
      ...(user?.type === "student" ? [] : [baseNavItems[0]]),
      ...(user?.type === "student"
        ? [
            {
              title: "My learning",
              path: "/student",
              icon: <Learning className={iconLg} />,
            },
            {
              title: "Help",
              path: "/student/help",
              icon: <LifeBuoy className={iconLg} />,
            },
          ]
        : []),
      {
        title: "Courses",
        icon: <OpenBook className={iconLg} />,
        anyPermission: COURSE_MODULE_ANY_PERMISSIONS,
        children: courseNavChildren,
        skipChildPermissionFilter: true,
      },
      {
        title: "Classes",
        path: "/classes",
        icon: <Presentation className={iconLg} />,
        permission: COURSE_ENTITY_REGISTRY["lms-classes"].permission,
      },
      {
        title: "Attendance",
        path: "/attendance",
        icon: <ClipboardCheck className={iconLg} />,
        anyPermission: ["attendance.read", "attendance.classes.read"],
      },
      {
        title: "Instructors",
        path: "/instructors",
        icon: <UserBadgeCheck className={iconLg} />,
        permission: COURSE_ENTITY_REGISTRY.instructors.permission,
      },
      {
        title: "Students",
        path: "/students",
        icon: <GraduationCap className={iconLg} />,
        permission: COURSE_ENTITY_REGISTRY["lms-class-students"].permission,
      },
      {
        title: "Reports",
        icon: <ClipboardList className={iconLg} />,
        permission: "reports.students.read",
        children: [
          {
            title: "Student report",
            path: "/reports/students",
            icon: <GraduationCap className={iconSm} />,
            permission: "reports.students.read",
          },
        ],
      },
      {
        title: "Finance",
        icon: <DollarCircle className={iconLg} />,
        anyPermission: [
          "finance.read",
          "finance.payments.receive",
          "finance.invoices.read",
          "finance.dues.read",
          "finance.service_income.read",
          "finance.manual_invoices.create",
        ],
        children: [
          {
            title: "Finance report",
            path: "/finance",
            icon: <StatsReport className={iconSm} />,
            permission: "finance.read",
          },
          {
            title: "Invoices",
            path: "/finance/invoices",
            icon: <PageFlip className={iconSm} />,
            permission: "finance.invoices.read",
          },
          {
            title: "Upcoming dues",
            path: "/finance/upcoming-dues",
            icon: <CalendarArrowDown className={iconSm} />,
            permission: "finance.dues.read",
          },
          {
            title: "Transactions",
            path: "/finance/transactions",
            icon: <List className={iconSm} />,
            permission: "finance.read",
          },
          {
            title: "Service income",
            path: "/finance/service-income",
            icon: <Coins className={iconSm} />,
            permission: "finance.service_income.read",
          },
          {
            title: "Manual invoice",
            path: "/finance/manual-invoice",
            icon: <PageEdit className={iconSm} />,
            anyPermission: ["finance.manual_invoices.create", "finance.service_income.create"],
          },
          {
            title: "Receive payment",
            path: "/finance/receive-payment",
            icon: <HandCash className={iconSm} />,
            permission: "finance.payments.receive",
          },
        ],
      },
      {
        title: "Blogs",
        path: "/blogs",
        icon: <Post className={iconLg} />,
        permission: "blogs.read",
      },
      ...baseNavItems.slice(1),
    ],
    [courseNavChildren, user?.type]
  );

  const isChildActive = (children?: NavItem[]) => {
    if (!children) return false;
    return children.some((child) => child.path && linkIsActive(location.pathname, child.path));
  };

  const toggleGroup = (title: string) => {
    setExpandedGroups((prev) =>
      prev.includes(title) ? prev.filter((g) => g !== title) : [...prev, title]
    );
  };

  const filterByPermission = (items: NavItem[]): NavItem[] => {
    return items
      .map((item) => {
        if (item.skipChildPermissionFilter && item.children) {
          if (item.anyPermission?.length && !hasAnyPermission(item.anyPermission)) {
            return null;
          }
          if (item.permission && !hasPermission(item.permission)) {
            return null;
          }
          if (item.children.length === 0) {
            return null;
          }
          return item;
        }
        if (item.children) {
          const filteredChildren = filterByPermission(item.children);
          if (filteredChildren.length === 0) return null;
          return { ...item, children: filteredChildren };
        }
        if (item.anyPermission?.length) {
          if (!hasAnyPermission(item.anyPermission)) return null;
        } else if (item.permission && !hasPermission(item.permission)) {
          return null;
        }
        if (item.anyRole?.length && !hasAnyRole(item.anyRole)) {
          return null;
        }
        return item;
      })
      .filter(Boolean) as NavItem[];
  };

  const visibleNavItems = filterByPermission(navItems);

  // Keep groups with an active child expanded when the route changes.
  useEffect(() => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      for (const item of visibleNavItems) {
        if (item.children && isChildActive(item.children)) {
          next.add(item.title);
        }
      }
      return Array.from(next);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to path / permission set changes
  }, [location.pathname, visibleNavItems.length]);

  const closeMobile = () => setOpenMobile(false);

  const renderLeaf = (item: NavItem, asSub = false) => {
    const label = displayTitle(item.title);
    const isActive = item.path ? linkIsActive(location.pathname, item.path) : false;

    if (asSub) {
      return (
        <SidebarMenuSubItem key={item.navKey ?? item.path}>
          <SidebarMenuSubButton asChild isActive={isActive} size="sm">
            <NavLink to={item.path!} onClick={closeMobile}>
              {item.icon}
              <span className="min-w-0 flex-1 truncate">{label}</span>
              {item.path === "/course/student-subscriptions" ? (
                <PendingCountBadge count={pendingSubscriptionCount} className="ms-auto" />
              ) : null}
            </NavLink>
          </SidebarMenuSubButton>
        </SidebarMenuSubItem>
      );
    }

    return (
      <SidebarMenuItem key={item.navKey ?? item.path}>
        <SidebarMenuButton asChild isActive={isActive} tooltip={label}>
          <NavLink to={item.path!} onClick={closeMobile}>
            {item.icon}
            <span className="min-w-0 flex-1 truncate">{label}</span>
            {item.path === "/course/student-subscriptions" ? (
              <PendingCountBadge
                count={pendingSubscriptionCount}
                className="ms-auto group-data-[collapsible=icon]:hidden"
              />
            ) : null}
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  const renderNavItem = (item: NavItem) => {
    if (item.children) {
      const isExpanded = expandedGroups.includes(item.title);
      const hasActiveChild = isChildActive(item.children);
      const label = displayTitle(item.title);

      return (
        <SidebarMenuItem key={item.title}>
          <SidebarMenuButton
            type="button"
            tooltip={label}
            onClick={() => toggleGroup(item.title)}
            className={
              hasActiveChild
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : undefined
            }
          >
            {item.icon}
            <span className="min-w-0 flex-1 truncate">{label}</span>
            {item.title === "Courses" && !isExpanded ? (
              <PendingCountBadge
                count={pendingSubscriptionCount}
                className="ms-auto group-data-[collapsible=icon]:hidden"
              />
            ) : null}
            <NavArrowDown
              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                item.title === "Courses" && !isExpanded && pendingSubscriptionCount > 0
                  ? ""
                  : "ms-auto"
              } ${isExpanded ? "rotate-180" : ""}`}
            />
          </SidebarMenuButton>
          {isExpanded ? (
            <SidebarMenuSub>{item.children.map((child) => renderLeaf(child, true))}</SidebarMenuSub>
          ) : null}
        </SidebarMenuItem>
      );
    }

    return renderLeaf(item);
  };

  return (
    <SidebarRoot side={side} collapsible="icon" variant="inset">
      <SidebarHeader className="">
        <NavLink
          to={user?.type === "student" ? "/student" : "/dashboard"}
          onClick={closeMobile}
          title={t("sidebar.productName")}
          className="flex items-center justify-center rounded-md px-1 py-1.5 outline-none ring-sidebar-ring hover:bg-sidebar-accent focus-visible:ring-2 group-data-[collapsible=icon]:p-0"
        >
          <img
            src="/logo.svg"
            alt={t("sidebar.productName")}
            data-sidebar-logo="expanded"
            className="h-10 w-full max-w-full object-contain object-center group-data-[collapsible=icon]:hidden"
          />
          <img
            src="/favicon/R.png"
            alt={t("sidebar.productName")}
            data-sidebar-logo="collapsed"
            className="hidden size-8 object-contain group-data-[collapsible=icon]:block"
          />
        </NavLink>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>{visibleNavItems.map((item) => renderNavItem(item))}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Raad website">
              <a href="/" onClick={closeMobile} className="text-muted-foreground">
                <OpenNewWindow className={iconLg} />
                <span>Raad website</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </SidebarRoot>
  );
};

export default Sidebar;
