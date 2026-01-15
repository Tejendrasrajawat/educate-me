"use client";
import Link from "next/link";
import { useCourses } from "../../lib/data/courses";

export default function CoursesPage() {
  const { courses, loading, error } = useCourses();

  return (
    <div className="min-h-screen bg-background font-sans text-on-background">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-16 sm:px-12">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-wide text-secondary">
            Courses
          </p>
          <h1 className="text-3xl font-semibold text-on-surface sm:text-4xl">
            Choose a government exam course.
          </h1>
          <p className="max-w-2xl text-sm text-on-surface/70">
            Each course has curated content with a quiz you can start instantly.
          </p>
        </header>

        <section className="grid gap-6 sm:grid-cols-2">
          {loading ? (
            <div className="rounded-3xl border border-primary/10 bg-surface p-6 text-sm text-on-surface/70">
              Loading courses...
            </div>
          ) : error ? (
            <div className="rounded-3xl border border-error/30 bg-surface p-6 text-sm text-on-surface/70">
              {error}
            </div>
          ) : courses.length === 0 ? (
            <div className="rounded-3xl border border-primary/10 bg-surface p-6 text-sm text-on-surface/70">
              No courses found yet. Seed data from the Dashboard tab.
            </div>
          ) : (
            courses.map((course) => (
              <article
                key={course.id}
                className="rounded-3xl border border-primary/10 bg-surface p-6 shadow-sm"
              >
                <h2 className="text-xl font-semibold text-on-surface">
                  {course.title}
                </h2>
                <p className="mt-2 text-sm text-on-surface/70">
                  {course.summary}
                </p>
                <div className="mt-6 flex items-center justify-between">
                  <span className="text-xs text-on-surface/60">
                    {course.contents.length} content module
                    {course.contents.length === 1 ? "" : "s"}
                  </span>
                  <Link
                    href={`/courses/${course.id}`}
                    className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-colors hover:bg-primary-variant"
                  >
                    View Content
                  </Link>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
