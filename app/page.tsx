export default function Home() {
  return (
    <div className="min-h-screen bg-background font-sans text-on-background">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-16 sm:px-12">
        <header className="flex flex-col gap-4">
          <span className="w-fit rounded-full bg-secondary px-4 py-2 text-sm font-semibold uppercase tracking-wide text-on-secondary">
            Government Exam Quiz
          </span>
          <h1 className="text-4xl font-semibold tracking-tight text-on-surface sm:text-5xl">
            Practice smarter for competitive exams.
          </h1>
          <p className="max-w-2xl text-lg text-on-surface/80">
            Start with these dummy quiz packs while we wire up live APIs. Each
            quiz contains four-option MCQs with instant answer keys.
          </p>
        </header>

        <section className="grid gap-6 rounded-3xl bg-surface p-6 shadow-sm sm:p-10">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-semibold text-on-surface">
              Start Practicing
            </h2>
            <p className="text-sm text-on-surface/70">
              Browse courses, pick content, and launch the quiz flow.
            </p>
          </div>
          <a
            href="/courses"
            className="flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-variant"
          >
            View Courses
          </a>
        </section>

        <section className="rounded-3xl border border-primary/10 bg-surface p-6 sm:p-10">
          <h2 className="text-2xl font-semibold text-on-surface">
            Coming Next
          </h2>
          <p className="mt-3 text-on-surface/70">
            We will replace these JSON files with API-driven question banks,
            timed tests, and performance analytics.
          </p>
        </section>
      </main>
    </div>
  );
}
