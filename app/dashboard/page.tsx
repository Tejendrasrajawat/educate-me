"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getQuizResults, QuizResult } from "../../lib/quizResults";

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function DashboardPage() {
  const [results, setResults] = useState<QuizResult[]>([]);

  useEffect(() => {
    setResults(getQuizResults());
  }, []);

  const summary = useMemo(() => {
    if (results.length === 0) {
      return { attempts: 0, averageAccuracy: 0, totalCorrect: 0 };
    }

    const totalCorrect = results.reduce((sum, result) => sum + result.score, 0);
    const totalQuestions = results.reduce(
      (sum, result) => sum + result.totalQuestions,
      0,
    );
    const averageAccuracy =
      totalQuestions === 0
        ? 0
        : Math.round((totalCorrect / totalQuestions) * 100);

    return {
      attempts: results.length,
      averageAccuracy,
      totalCorrect,
    };
  }, [results]);

  return (
    <div className="min-h-screen bg-background font-sans text-on-background">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-16 sm:px-12">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-wide text-secondary">
            Dashboard
          </p>
          <h1 className="text-3xl font-semibold text-on-surface sm:text-4xl">
            Your quiz performance overview.
          </h1>
          <p className="max-w-2xl text-sm text-on-surface/70">
            Results are stored locally in your browser for now and will be
            synced via API later.
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-3xl border border-primary/10 bg-surface p-5">
            <p className="text-xs text-on-surface/60">Total Attempts</p>
            <p className="mt-2 text-2xl font-semibold text-on-surface">
              {summary.attempts}
            </p>
          </div>
          <div className="rounded-3xl border border-primary/10 bg-surface p-5">
            <p className="text-xs text-on-surface/60">Average Accuracy</p>
            <p className="mt-2 text-2xl font-semibold text-on-surface">
              {summary.averageAccuracy}%
            </p>
          </div>
          <div className="rounded-3xl border border-primary/10 bg-surface p-5">
            <p className="text-xs text-on-surface/60">Correct Answers</p>
            <p className="mt-2 text-2xl font-semibold text-on-surface">
              {summary.totalCorrect}
            </p>
          </div>
        </section>

        <section className="rounded-3xl border border-primary/10 bg-surface p-6 shadow-sm sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-on-surface">
              Recent Quiz Results
            </h2>
            <Link
              href="/courses"
              className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-colors hover:bg-primary-variant"
            >
              Start New Quiz
            </Link>
          </div>

          {results.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-primary/10 bg-background p-6 text-sm text-on-surface/70">
              No quiz attempts saved yet. Start a course to see your results
              here.
            </div>
          ) : (
            <div className="mt-6 grid gap-4">
              {results.map((result) => (
                <div
                  key={result.id}
                  className="rounded-2xl border border-primary/10 bg-background p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-on-surface">
                        {result.courseTitle} · {result.contentTitle}
                      </p>
                      <p className="text-xs text-on-surface/60">
                        Completed {formatDate(result.completedAt)}
                      </p>
                    </div>
                    <div className="rounded-full bg-secondary px-4 py-2 text-xs font-semibold text-on-secondary">
                      {result.score}/{result.totalQuestions} · {result.accuracy}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
