import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Compass,
  Download,
  GraduationCap,
  Layers,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { KoraWordmark } from "@/components/brand/kora-mark";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const MANIFESTO = [
  {
    index: "01",
    title: "Built for low bandwidth",
    body: "Lessons, notes, and quizzes cache locally so a dropped connection never breaks your study flow.",
  },
  {
    index: "02",
    title: "Server-verified mastery",
    body: "Quiz grading, XP, streaks, and enrollment completion run inside atomic backend transactions.",
  },
  {
    index: "03",
    title: "Quiet, readable focus",
    body: "Blueprint paper contrast, crisp typography, and hairline borders designed for long sessions on any screen.",
  },
];

const FEATURES = [
  {
    icon: Download,
    title: "Offline course vault",
    body: "Download entire courses with lessons and quizzes into IndexedDB for reliable study on commutes or rural networks.",
  },
  {
    icon: Bot,
    title: "Guided AI Tutor",
    body: "Switch between general, concept, practice, and debate modes backed by a resilient server-side fallback chain.",
  },
  {
    icon: RefreshCw,
    title: "Active recall practice",
    body: "Explain concepts in your own words and get structured feedback on missing ideas with real composing time.",
  },
  {
    icon: ShieldCheck,
    title: "Server-graded quizzes",
    body: "Manual and AI-generated quizzes persist real questions and grade every attempt strictly on the server.",
  },
  {
    icon: MessageSquare,
    title: "Nested peer forum",
    body: "Course-linked discussions with threaded replies, persistent likes, and offline draft queuing.",
  },
  {
    icon: Layers,
    title: "Instructor studio",
    body: "Author draft and published courses, organize lessons, duplicate blueprints, and review real learner analytics.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <Link href="/">
            <KoraWordmark />
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <Link href="/courses" className="hover:text-foreground transition-colors">
              Explore Courses
            </Link>
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#roles" className="hover:text-foreground transition-colors">
              For Learners & Teachers
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/signup">
                Get started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Asymmetric Hero */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="outline" className="font-mono text-[11px] uppercase tracking-wider">
              Offline-first learning platform
            </Badge>
            <h1 className="font-display text-5xl leading-[1.06] tracking-tight sm:text-6xl lg:text-7xl">
              Built for low bandwidth.{" "}
              <span className="text-primary">Designed for deep focus.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Fast, offline-first courses with an AI tutor, active recall, and peer
              discussions — built to work smoothly on real networks everywhere.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Start learning free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/courses">
                  <Compass className="h-4 w-4" />
                  Browse catalog
                </Link>
              </Button>
            </div>
          </div>

          {/* Interactive Bento Preview */}
          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-card p-4">
              <div className="col-span-2 rounded-lg border border-border bg-background p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono uppercase tracking-wider">Study Session</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-success">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    Synced
                  </span>
                </div>
                <p className="mt-2 text-lg font-semibold">Distributed Systems Basics</p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div className="h-full w-3/4 rounded-full bg-primary" />
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-xs tabular-nums text-muted-foreground">
                  <span>6 of 8 lessons</span>
                  <span className="text-foreground">75%</span>
                </div>
              </div>
              <div className="rounded-lg border border-border bg-background p-3.5">
                <Sparkles className="h-4 w-4 text-accent" />
                <p className="mt-2 font-mono text-xl font-semibold tabular-nums">1,240</p>
                <p className="text-xs text-muted-foreground">XP earned</p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3.5">
                <BookOpen className="h-4 w-4 text-primary" />
                <p className="mt-2 font-mono text-xl font-semibold tabular-nums">7 days</p>
                <p className="text-xs text-muted-foreground">Active streak</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Column Manifesto Strip */}
      <section className="border-y border-border bg-card/60">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-3 md:px-8">
          {MANIFESTO.map((item) => (
            <div key={item.index} className="space-y-2">
              <p className="font-mono text-xs font-semibold tabular-nums text-accent">
                {item.index}
              </p>
              <h2 className="text-lg font-semibold tracking-tight">{item.title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Six-Card Feature Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-20">
        <div className="mb-10 max-w-2xl space-y-2">
          <p className="font-mono text-xs uppercase tracking-wider text-primary">Architecture</p>
          <h2 className="font-display text-4xl tracking-tight">Everything a learner needs, nothing bloated</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="group rounded-lg border border-border bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Learner / Teacher Role Split */}
      <section id="roles" className="mx-auto max-w-6xl px-4 pb-16 md:px-8 md:pb-24">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-8">
            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h3 className="font-display text-3xl tracking-tight">For Learners</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Enroll in published courses, track study time automatically, download lessons
                for offline reading, and sharpen recall with quizzes and an AI tutor.
              </p>
            </div>
            <div className="mt-6">
              <Button asChild>
                <Link href="/signup">Join as a learner</Link>
              </Button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-8">
            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent/15 text-accent">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="font-display text-3xl tracking-tight">For Teachers</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Build structured courses with text, video, and links, publish announcements,
                host discussions, and monitor real completion analytics per lesson.
              </p>
            </div>
            <div className="mt-6">
              <Button variant="outline" asChild>
                <Link href="/signup">Start teaching</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Dark CTA Band */}
      <section className="bg-foreground text-background">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 md:flex-row md:items-center md:px-8">
          <div className="space-y-2">
            <h2 className="font-display text-4xl tracking-tight">Ready for deeper study?</h2>
            <p className="text-sm text-background/75">
              Create your free account and choose your role during onboarding.
            </p>
          </div>
          <Button
            size="lg"
            className="bg-background text-foreground hover:bg-background/90"
            asChild
          >
            <Link href="/signup">
              Create account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer (working links only) */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center md:px-8">
          <KoraWordmark compact={false} />
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/courses" className="hover:text-foreground">
              Courses
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-foreground">
              Sign up
            </Link>
          </div>
          <p className="font-mono text-xs">© {new Date().getFullYear()} Kora</p>
        </div>
      </footer>
    </div>
  );
}
