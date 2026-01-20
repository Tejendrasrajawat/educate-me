"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { logEvent } from "firebase/analytics";
import { doc, increment, onSnapshot, setDoc } from "firebase/firestore";
import { getAnalyticsInstance, db } from "../../../lib/firebaseClient";
import { useCourse } from "../../../lib/data/courses";

type TabKey = "overview" | "quiz" | "papers";

const formatCount = (value: number) =>
  value.toLocaleString("en-IN", { maximumFractionDigits: 0 });

export default function CourseContentPage() {
  const params = useParams<{ courseId?: string }>();
  const { course, loading, error } = useCourse(params?.courseId);
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [visitCount, setVisitCount] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const courseId = params?.courseId ?? "unknown";
  const metricsRef = doc(db, "courseMetrics", courseId);
  const courseTitle = course?.title ?? "Course Content";
  const summaryText =
    course?.summary ??
    "Explore the course overview, attempt quizzes, and track progress.";
  const overviewText =
    course?.summary ??
    "Get an exam-focused overview and a guided plan to cover the syllabus.";
  const categoryLabel = "Course Content";
  const handleAttempt = async () => {
    try {
      await setDoc(metricsRef, { attempts: increment(1) }, { merge: true });
    } catch {
      // Ignore if permissions block metrics updates.
    }

    const analytics = await getAnalyticsInstance();
    if (analytics) {
      logEvent(analytics, "course_quiz_attempted", { courseId });
    }
  };
  const quizContent = (() => {
    if (loading) {
      return (
        <div className="rounded-2xl border border-primary/10 bg-surface px-4 py-3 text-sm text-on-surface/70">
          Loading content...
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-2xl border border-error/30 bg-surface px-4 py-3 text-sm text-on-surface/70">
          {error}
        </div>
      );
    }

    if (course) {
      return (
        <div className="grid gap-4">
          {course.contents.map((content) => (
            <article
              key={content.id}
              className="rounded-2xl border border-primary/10 bg-background p-4 shadow-sm"
            >
              <div className="flex flex-col gap-2">
                <h2 className="text-base font-semibold text-on-surface">
                  {content.title}
                </h2>
                <p className="text-sm text-on-surface/70">
                  {content.description}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-on-surface/60">
                  {content.quiz.questions.length} quiz questions
                </span>
                <Link
                  href={`/courses/${course.id}/quiz?content=${content.id}`}
                  onClick={handleAttempt}
                  className="rounded-full bg-secondary px-4 py-2 text-xs font-semibold text-on-secondary transition-colors hover:bg-secondary-variant"
                >
                  Start Quiz
                </Link>
              </div>
            </article>
          ))}
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-primary/10 bg-surface px-4 py-3 text-sm text-on-surface/70">
        No course content found yet.
      </div>
    );
  })();

  useEffect(() => {
    const unsubscribe = onSnapshot(metricsRef, (snapshot) => {
      const data = snapshot.data() ?? {};
      setVisitCount(typeof data.visits === "number" ? data.visits : 0);
      setAttemptCount(typeof data.attempts === "number" ? data.attempts : 0);
    });

    return () => unsubscribe();
  }, [metricsRef]);

  useEffect(() => {
    const registerVisit = async () => {
      if (globalThis.window !== undefined) {
        const visitKey = `course-visit:${courseId}`;
        if (sessionStorage.getItem(visitKey)) {
          return;
        }
        sessionStorage.setItem(visitKey, "1");
      }

      try {
        await setDoc(metricsRef, { visits: increment(1) }, { merge: true });
      } catch {
        // Ignore if permissions block metrics updates.
      }

      const analytics = await getAnalyticsInstance();
      if (analytics) {
        logEvent(analytics, "course_page_viewed", { courseId });
      }
    };

    registerVisit();
  }, [courseId, metricsRef]);

  const tabs = useMemo(
    () => [
      { id: "overview", label: "Overview" },
      { id: "quiz", label: "Quiz" },
      { id: "papers", label: "Prev. Papers" },
    ],
    [],
  );

  return (
    <div className="min-h-screen bg-background font-sans text-on-background">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-12 sm:px-12">
        <nav className="text-sm text-on-surface/60">
          <Link
            href="/"
            className="font-medium text-on-surface/70 hover:text-on-surface"
          >
            Home
          </Link>
          <span className="px-2 text-on-surface/40">›</span>
          <Link
            href="/courses"
            className="font-medium text-on-surface/70 hover:text-on-surface"
          >
            Courses
          </Link>
          <span className="px-2 text-on-surface/40">›</span>
          <span className="font-semibold text-on-surface">
            {course?.title ?? courseId}
          </span>
        </nav>

        <header className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <span className="w-fit rounded-full bg-secondary px-4 py-2 text-xs font-semibold uppercase tracking-wide text-on-secondary">
              {categoryLabel}
            </span>
            <h1 className="text-4xl font-semibold tracking-tight text-on-surface sm:text-5xl">
              {courseTitle}
            </h1>
            <p className="max-w-3xl text-lg text-on-surface/75">
              {summaryText}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-primary/10 bg-surface px-6 py-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-on-surface/60">
                Students Visited
              </p>
              <p className="mt-2 text-2xl font-semibold text-on-surface">
                {formatCount(visitCount)}
              </p>
            </div>
            <div className="rounded-2xl border border-primary/10 bg-surface px-6 py-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-on-surface/60">
                Students Attempted Quiz
              </p>
              <p className="mt-2 text-2xl font-semibold text-on-surface">
                {formatCount(attemptCount)}
              </p>
            </div>
          </div>
        </header>

        <section className="rounded-3xl bg-surface p-6 shadow-sm sm:p-10">
          <div className="flex flex-wrap gap-6 border-b border-primary/10 pb-4">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as TabKey)}
                className={`pb-2 text-sm font-semibold transition-colors ${
                  activeTab === tab.id
                    ? "border-b-2 border-primary text-primary"
                    : "text-on-surface/60 hover:text-on-surface"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="pt-6 text-sm text-on-surface/80 sm:text-base">
            {activeTab === "overview" && (
              <div className="space-y-4">
                <p>{overviewText}</p>
                <p>
                  Use the quiz tab to attempt MCQs and identify weak topics
                  early.
                </p>
              </div>
            )}

            {activeTab === "quiz" && (
              <div className="space-y-6">
                <p>
                  Attempt subject-wise quizzes to validate your preparation and
                  track your readiness.
                </p>
                {quizContent}
              </div>
            )}

            {activeTab === "papers" && (
              <div className="space-y-4">
                <p>
                  Previous year papers are being curated for this course. Check
                  back soon for downloadable PDFs and section-wise analysis.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
