"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Search, Users } from "lucide-react";
import { KoraWordmark } from "@/components/brand/kora-mark";
import { CourseBanner } from "@/components/course-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type { CourseDto } from "@/lib/types";
import { formatPrice, isFreePrice } from "@/lib/utils";

const CATEGORIES = ["All", "Systems", "Backend", "Frontend", "Python", "Databases", "General"];
const LEVELS = ["all", "beginner", "intermediate", "advanced"];

export default function CoursesCatalogPage() {
  const [courses, setCourses] = React.useState<CourseDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [q, setQ] = React.useState("");
  const [priceType, setPriceType] = React.useState("all");
  const [category, setCategory] = React.useState("All");
  const [level, setLevel] = React.useState("all");
  const [sort, setSort] = React.useState("newest");

  React.useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (priceType !== "all") params.set("priceType", priceType);
        if (category !== "All") params.set("category", category);
        if (level !== "all") params.set("level", level);
        if (sort) params.set("sort", sort);

        const data = await apiFetch<CourseDto[]>(`/api/courses/public?${params.toString()}`, {
          signal: controller.signal,
          skipAuthRedirect: true,
        });
        setCourses(data);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Failed to load courses");
        }
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, priceType, category, level, sort]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <Link href="/">
            <KoraWordmark />
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 md:px-8 space-y-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-wider text-primary">Catalog</p>
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Explore courses</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Filter by level, category, or price. Course prices are display-only in this release.
          </p>
        </div>

        {/* Filters */}
        <div className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search titles, topics, categories..."
              className="pl-9"
              aria-label="Search courses"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm md:col-span-2"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === "All" ? "All categories" : c}</option>
            ))}
          </select>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label="Filter by level"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm md:col-span-2"
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l === "all" ? "All levels" : l[0].toUpperCase() + l.slice(1)}
              </option>
            ))}
          </select>
          <select
            value={priceType}
            onChange={(e) => setPriceType(e.target.value)}
            aria-label="Filter by price"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm md:col-span-1"
          >
            <option value="all">Any</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort courses"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm md:col-span-2"
          >
            <option value="newest">Newest</option>
            <option value="popular">Most enrolled</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>

        {/* Error state */}
        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-lg border border-border bg-card">
                <Skeleton className="h-36 w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && courses.length === 0 && (
          <div className="rounded-lg border border-dashed border-border bg-card p-12 text-center space-y-2">
            <BookOpen className="mx-auto h-8 w-8 text-muted-foreground" />
            <h2 className="text-lg font-semibold">No courses found</h2>
            <p className="text-sm text-muted-foreground">
              Try adjusting your search or filter selections.
            </p>
          </div>
        )}

        {/* Grid */}
        {!loading && !error && courses.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.id}`}
                className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
              >
                <CourseBanner seed={course.id} category={course.category} />
                <div className="flex flex-1 flex-col p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary" className="capitalize">
                      {course.level}
                    </Badge>
                    {isFreePrice(course.price) ? (
                      <Badge variant="success">Free</Badge>
                    ) : (
                      <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                        {formatPrice(course.price)}
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-semibold leading-snug group-hover:text-primary transition-colors">
                    {course.title}
                  </h2>
                  <p className="line-clamp-2 flex-1 text-sm text-muted-foreground">
                    {course.description || "Structured offline-ready course."}
                  </p>
                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <span className="truncate">{course.instructor.name}</span>
                    <span className="inline-flex shrink-0 items-center gap-3 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" />
                        {course.counts.lessons}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {course.counts.enrollments}
                      </span>
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
