"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCourse } from "../../../lib/data/courses";

export default function CourseContentPage() {
  const params = useParams<{ courseId?: string }>();
  const { course, loading, error } = useCourse(params?.courseId);

  return (
    <div className="min-h-screen bg-background font-sans text-on-background">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-16 sm:px-12">
        <header className="flex flex-col gap-3">
          <Link
            href="/courses"
            className="text-sm font-semibold text-primary hover:text-primary-variant"
          >
            ← Back to courses
          </Link>
          <h1 className="text-3xl font-semibold text-on-surface sm:text-4xl">
            {course?.title ? `${course.title} Content` : "Course Content"}
          </h1>
          <p className="max-w-2xl text-sm text-on-surface/70">
            {course?.summary ?? "Explore available quiz content."}
          </p>
        </header>

        <section className="grid gap-6">
          {loading ? (
            <div className="rounded-3xl border border-primary/10 bg-surface p-6 text-sm text-on-surface/70">
              Loading content...
            </div>
          ) : error ? (
            <div className="rounded-3xl border border-error/30 bg-surface p-6 text-sm text-on-surface/70">
              {error}
            </div>
          ) : course ? (
            course.contents.map((content) => (
              <article
                key={content.id}
                className="rounded-3xl border border-primary/10 bg-surface p-6 shadow-sm"
              >
                <div className="flex flex-col gap-2">
                  <h2 className="text-xl font-semibold text-on-surface">
                    {content.title}
                  </h2>
                  <p className="text-sm text-on-surface/70">
                    {content.description}
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between">
                  <span className="text-xs text-on-surface/60">
                    {content.quiz.questions.length} quiz questions
                  </span>
                  <Link
                    href={`/courses/${course.id}/quiz?content=${content.id}`}
                    className="rounded-full bg-secondary px-4 py-2 text-xs font-semibold text-on-secondary transition-colors hover:bg-secondary-variant"
                  >
                    Start Quiz
                  </Link>
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-3xl border border-primary/10 bg-surface p-6 text-sm text-on-surface/70">
              No course content found yet.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
