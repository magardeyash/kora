"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import {
  Award,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  FileText,
  FolderKanban,
  HelpCircle,
  Home,
  LogOut,
  Megaphone,
  MessageSquare,
  Moon,
  MoreHorizontal,
  PlusSquare,
  RefreshCw,
  Sun,
  User as UserIcon,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { KoraWordmark } from "@/components/brand/kora-mark";
import { useOffline } from "@/hooks/use-offline";
import { cn, clearKoraClientData } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const STUDENT_GROUPS: NavGroup[] = [
  {
    label: "Study",
    items: [
      { label: "Overview", href: "/student-dashboard", icon: Home },
      { label: "Explore Courses", href: "/courses", icon: Compass },
      { label: "My Courses", href: "/student/my-courses", icon: BookOpen },
    ],
  },
  {
    label: "Practice & AI",
    items: [
      { label: "AI Tutor", href: "/ai-tutor", icon: Bot },
      { label: "AI Quizzes", href: "/quiz", icon: HelpCircle },
      { label: "Active Recall", href: "/student/revision", icon: RefreshCw },
    ],
  },
  {
    label: "Community",
    items: [
      { label: "Forum", href: "/community-forum", icon: MessageSquare },
      { label: "Announcements", href: "/announcements", icon: Megaphone },
      { label: "Achievements", href: "/student/gamification", icon: Award },
    ],
  },
];

const TEACHER_GROUPS: NavGroup[] = [
  {
    label: "Teach",
    items: [
      { label: "Overview", href: "/teacher-dashboard", icon: Home },
      { label: "Manage Courses", href: "/manage-course", icon: FolderKanban },
      { label: "Create Course", href: "/create-course", icon: PlusSquare },
    ],
  },
  {
    label: "Assess & Engage",
    items: [
      { label: "Quizzes", href: "/quiz", icon: HelpCircle },
      { label: "AI Tutor", href: "/ai-tutor", icon: Bot },
      { label: "Forum", href: "/community-forum", icon: MessageSquare },
      { label: "Announcements", href: "/announcements", icon: Megaphone },
    ],
  },
];

const STUDENT_MOBILE_TABS: NavItem[] = [
  { label: "Home", href: "/student-dashboard", icon: Home },
  { label: "Courses", href: "/courses", icon: Compass },
  { label: "Tutor", href: "/ai-tutor", icon: Bot },
  { label: "Quiz", href: "/quiz", icon: HelpCircle },
];

const TEACHER_MOBILE_TABS: NavItem[] = [
  { label: "Home", href: "/teacher-dashboard", icon: Home },
  { label: "Courses", href: "/manage-course", icon: FolderKanban },
  { label: "Create", href: "/create-course", icon: PlusSquare },
  { label: "Forum", href: "/community-forum", icon: MessageSquare },
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function subscribeHydration() {
  return () => {};
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const [collapsed, setCollapsed] = React.useState(false);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [installPrompt, setInstallPrompt] = React.useState<BeforeInstallPromptEvent | null>(null);
  const { isOnline, syncStatus, pendingCount, triggerSync } = useOffline();
  const mounted = React.useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  React.useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  React.useEffect(() => {
    const saved = window.localStorage.getItem("kora_sidebar_collapsed");
    if (saved === "1") {
      queueMicrotask(() => setCollapsed(true));
    }
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem("kora_sidebar_collapsed", next ? "1" : "0");
      return next;
    });
  };

  const isTeacher = session?.user?.role === "TEACHER";
  const groups = isTeacher ? TEACHER_GROUPS : STUDENT_GROUPS;
  const mobileTabs = isTeacher ? TEACHER_MOBILE_TABS : STUDENT_MOBILE_TABS;
  const profileHref = isTeacher ? "/teacher/profile" : "/student/profile";

  const handleSignOut = async () => {
    clearKoraClientData();
    await signOut({ callbackUrl: "/login" });
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Collapsible Rail Sidebar */}
      <aside
        className={cn(
          "hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 z-30 border-r border-sidebar-border bg-sidebar transition-[width] duration-200",
          collapsed ? "md:w-[72px]" : "md:w-[240px]"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          <Link href={isTeacher ? "/teacher-dashboard" : "/student-dashboard"} className="flex items-center overflow-hidden">
            <KoraWordmark compact={collapsed} />
          </Link>
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-sidebar-border text-muted-foreground hover:bg-sidebar-accent hover:text-foreground cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-hide px-3 py-4 space-y-6">
          {groups.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-foreground",
                        collapsed && "justify-center px-0"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-sidebar-border p-3 space-y-2">
          <div
            className={cn(
              "flex items-center justify-between gap-2 rounded-md border border-sidebar-border bg-card px-2.5 py-1.5 text-xs",
              collapsed && "justify-center px-0"
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5 text-success shrink-0" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-warning shrink-0" />
              )}
              {!collapsed && (
                <span className="font-mono tabular-nums text-muted-foreground truncate">
                  {syncStatus === "syncing"
                    ? "Syncing..."
                    : isOnline
                      ? pendingCount > 0
                        ? `${pendingCount} pending`
                        : "Online"
                      : pendingCount > 0
                        ? `Offline · ${pendingCount}`
                        : "Offline"}
                </span>
              )}
            </div>
            {!collapsed && pendingCount > 0 && isOnline && (
              <button
                type="button"
                onClick={() => void triggerSync()}
                title="Sync pending changes"
                aria-label="Sync pending changes"
                className="text-primary hover:text-primary/80 cursor-pointer shrink-0"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", syncStatus === "syncing" && "animate-spin")} />
              </button>
            )}
          </div>

          {installPrompt && !collapsed && (
            <Button variant="outline" size="sm" className="w-full justify-start gap-2 h-8 text-xs" onClick={handleInstall}>
              <Download className="h-3.5 w-3.5" />
              Install Kora
            </Button>
          )}

          <div className={cn("flex items-center gap-1", collapsed ? "flex-col" : "justify-between")}>
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground cursor-pointer"
            >
              {mounted && theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <Link
              href={profileHref}
              title="Profile"
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
            >
              <UserIcon className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          {!collapsed && session?.user && (
            <div className="px-1 pt-1">
              <p className="truncate text-xs font-medium text-foreground">{session.user.name}</p>
              <p className="truncate text-[11px] font-mono text-muted-foreground">{session.user.role}</p>
            </div>
          )}
        </div>
      </aside>

      {/* Main content area */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 transition-[padding] duration-200",
          collapsed ? "md:pl-[72px]" : "md:pl-[240px]"
        )}
      >
        {/* Mobile sticky top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-xs md:hidden">
          <Link href={isTeacher ? "/teacher-dashboard" : "/student-dashboard"}>
            <KoraWordmark />
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[11px] font-mono text-muted-foreground">
              {isOnline ? <Wifi className="h-3 w-3 text-success" /> : <WifiOff className="h-3 w-3 text-warning" />}
              {syncStatus === "syncing"
                ? "Sync"
                : pendingCount > 0
                  ? `${isOnline ? "On" : "Off"}·${pendingCount}`
                  : isOnline
                    ? "On"
                    : "Off"}
            </span>
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle theme"
              className="touch-target flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
            >
              {mounted && theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-border bg-card/95 backdrop-blur-xs mobile-safe-area md:hidden">
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "touch-target flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="touch-target flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
        >
          <MoreHorizontal className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More sheet */}
      {moreOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end bg-background/80 backdrop-blur-xs md:hidden">
          <div className="rounded-t-xl border-t border-border bg-card p-5 mobile-safe-area space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Navigation</span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="touch-target flex items-center justify-center rounded-md hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {groups.flatMap((g) => g.items).map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2 rounded-md border border-border px-3 py-2.5 text-sm font-medium hover:bg-muted"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
              <Link
                href={profileHref}
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-2 rounded-md border border-border px-3 py-2.5 text-sm font-medium hover:bg-muted"
              >
                <FileText className="h-4 w-4 text-primary" />
                <span>Profile</span>
              </Link>
            </div>
            <Button variant="outline" className="w-full" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
