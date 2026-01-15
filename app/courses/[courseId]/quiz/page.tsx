"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useCourse } from "../../../../lib/data/courses";
import { saveAttempt } from "../../../../lib/data/attempts";
import type { QuizQuestion } from "../../../../lib/types";
import { useAuth } from "../../../providers";

const optionLabel = (index: number) => {
  const base = "A".codePointAt(0);
  if (base === undefined) {
    return "";
  }
  return String.fromCodePoint(base + index);
};

type AnswerState = Record<string, number | null>;

type OptionState = {
  showResult: boolean;
  isSelected: boolean;
  isCorrect: boolean;
};

const getOptionClasses = ({ showResult, isSelected, isCorrect }: OptionState) => {
  if (!showResult) {
    return "border-secondary/20 text-on-surface/80 hover:border-secondary";
  }

  if (isSelected && isCorrect) {
    return "border-secondary bg-secondary/10 text-on-surface";
  }

  if (isSelected) {
    return "border-error bg-error/10 text-on-surface";
  }

  if (isCorrect) {
    return "border-secondary/60 bg-secondary/5 text-on-surface";
  }

  return "border-secondary/20 text-on-surface/80";
};

const getScore = (questions: QuizQuestion[], answers: AnswerState) =>
  questions.reduce((total, question) => {
    const selected = answers[question.id];
    if (selected === undefined || selected === null) {
      return total;
    }
    return total + (selected === question.answerIndex ? 1 : 0);
  }, 0);

const shuffleArray = <T,>(items: T[]) => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
};

const shuffleQuestionOptions = (question: QuizQuestion): QuizQuestion => {
  const taggedOptions = question.options.map((option, index) => ({
    option,
    isCorrect: index === question.answerIndex,
  }));
  const shuffled = shuffleArray(taggedOptions);
  const newAnswerIndex = shuffled.findIndex((item) => item.isCorrect);
  return {
    ...question,
    options: shuffled.map((item) => item.option),
    answerIndex: newAnswerIndex,
  };
};

type QuizSummaryProps = {
  score: number;
  totalQuestions: number;
  onRestart: () => void;
  showLoginHint: boolean;
};

const QuizSummary = ({
  score,
  totalQuestions,
  onRestart,
  showLoginHint,
}: QuizSummaryProps) => (
  <div className="rounded-2xl border border-primary/10 bg-background p-6 text-on-surface">
    <h3 className="text-xl font-semibold">Quiz Summary</h3>
    <p className="mt-2 text-sm text-on-surface/70">
      You completed the quiz. Review your score below.
    </p>
    <div className="mt-6 grid gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-secondary/20 bg-surface p-4">
        <p className="text-xs text-on-surface/60">Score</p>
        <p className="text-2xl font-semibold text-on-surface">
          {score} / {totalQuestions}
        </p>
      </div>
      <div className="rounded-2xl border border-secondary/20 bg-surface p-4">
        <p className="text-xs text-on-surface/60">Accuracy</p>
        <p className="text-2xl font-semibold text-on-surface">
          {Math.round((score / totalQuestions) * 100)}%
        </p>
      </div>
      <div className="rounded-2xl border border-secondary/20 bg-surface p-4">
        <p className="text-xs text-on-surface/60">Questions Answered</p>
        <p className="text-2xl font-semibold text-on-surface">
          {totalQuestions}
        </p>
      </div>
    </div>
    <button
      type="button"
      className="mt-6 rounded-full bg-secondary px-5 py-2 text-sm font-semibold text-on-secondary transition-colors hover:bg-secondary-variant"
      onClick={onRestart}
    >
      Restart Quiz
    </button>
    {showLoginHint ? (
      <p className="mt-3 text-xs text-on-surface/60">
        Sign in to save your score to the dashboard.
      </p>
    ) : null}
  </div>
);

type QuizQuestionCardProps = {
  question: QuizQuestion;
  questionNumber: number;
  totalQuestions: number;
  selectedIndex: number | null | undefined;
  answeredCount: number;
  onSelect: (question: QuizQuestion, index: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onFinish: () => void;
  quitHref: string;
};

const QuizQuestionCard = ({
  question,
  questionNumber,
  totalQuestions,
  selectedIndex,
  answeredCount,
  onSelect,
  onNext,
  onPrevious,
  onFinish,
  quitHref,
}: QuizQuestionCardProps) => {
  const hasSelection = selectedIndex !== null && selectedIndex !== undefined;
  const isLastQuestion = questionNumber === totalQuestions;

  return (
    <div className="rounded-2xl border border-primary/10 bg-background p-6">
      <div className="flex items-center justify-between text-xs text-on-surface/60">
        <span>
          Question {questionNumber} of {totalQuestions}
        </span>
        <span>
          Answered {answeredCount} / {totalQuestions}
        </span>
      </div>
      <p className="mt-4 text-lg font-semibold text-on-surface">
        {question.question}
      </p>
      <ul className="mt-4 grid gap-3 text-sm">
        {question.options.map((option, index) => {
          const stateClasses = getOptionClasses({
            showResult: hasSelection,
            isSelected: selectedIndex === index,
            isCorrect: question.answerIndex === index,
          });

          return (
            <li key={`${question.id}-${option}`}>
              <button
                type="button"
                onClick={() => onSelect(question, index)}
                className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition ${stateClasses}`}
              >
                <span className="mt-0.5 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-on-secondary">
                  {optionLabel(index)}
                </span>
                <span>{option}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {hasSelection ? (
        <div className="mt-4 rounded-xl border border-secondary/20 bg-surface p-4 text-xs text-on-surface/80">
          Correct Answer:{" "}
          <span className="font-semibold text-primary">
            {optionLabel(question.answerIndex)}
          </span>{" "}
          · {question.explanation}
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onPrevious}
          disabled={questionNumber === 1}
          className="rounded-full border border-primary/20 px-4 py-2 text-xs font-semibold text-on-surface transition disabled:opacity-40"
        >
          Previous
        </button>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={quitHref}
            className="rounded-full border border-error/40 px-4 py-2 text-xs font-semibold text-error transition hover:bg-error/10"
          >
            Quit
          </Link>
          {isLastQuestion ? (
            <button
              type="button"
              onClick={onFinish}
              disabled={!hasSelection}
              className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition disabled:opacity-40"
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={onNext}
              disabled={!hasSelection}
              className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition disabled:opacity-40"
            >
              Next Question
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default function QuizPage() {
  const params = useParams<{ courseId?: string }>();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const courseId = params?.courseId;
  const contentId = searchParams.get("content") ?? undefined;

  const { course, loading } = useCourse(courseId);
  const contentItem =
    course?.contents.find((item) => item.id === contentId) ??
    course?.contents[0];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerState>({});
  const [showSummary, setShowSummary] = useState(false);

  const questions = contentItem?.quiz.questions ?? [];
  const shuffledQuestions = useMemo(
    () => questions.map(shuffleQuestionOptions),
    [questions],
  );
  const totalQuestions = shuffledQuestions.length;
  const currentQuestion = shuffledQuestions[currentIndex];

  const score = useMemo(
    () => getScore(shuffledQuestions, answers),
    [answers, shuffledQuestions],
  );

  const isComplete =
    totalQuestions > 0 &&
    shuffledQuestions.every((question) => answers[question.id] != null);

  const handleSelect = (question: QuizQuestion, index: number) => {
    if (answers[question.id] != null) {
      return;
    }
    setAnswers((prev) => ({
      ...prev,
      [question.id]: index,
    }));
  };

  const goToNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const goToPrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const selectedIndex = currentQuestion
    ? answers[currentQuestion.id]
    : null;

  const answeredCount = Object.keys(answers).length;

  let quizBody: React.ReactNode;

  if (loading) {
    quizBody = (
      <p className="text-sm text-on-surface/70">Loading quiz data...</p>
    );
  } else if (!contentItem) {
    quizBody = (
      <p className="text-sm text-on-surface/70">
        No content found for this course yet.
      </p>
    );
  } else if (showSummary && isComplete) {
    quizBody = (
      <QuizSummary
        score={score}
        totalQuestions={totalQuestions}
        showLoginHint={!user}
        onRestart={() => {
          setAnswers({});
          setCurrentIndex(0);
          setShowSummary(false);
        }}
      />
    );
  } else if (currentQuestion) {
    quizBody = (
      <QuizQuestionCard
        question={currentQuestion}
        questionNumber={currentIndex + 1}
        totalQuestions={totalQuestions}
        selectedIndex={selectedIndex}
        answeredCount={answeredCount}
        onSelect={handleSelect}
        onNext={goToNext}
        onPrevious={goToPrevious}
        onFinish={() => {
          if (course && contentItem && user) {
            const accuracy =
              totalQuestions === 0
                ? 0
                : Math.round((score / totalQuestions) * 100);
            const attemptId =
              typeof crypto !== "undefined" && "randomUUID" in crypto
                ? crypto.randomUUID()
                : `${Date.now()}`;
            saveAttempt(user.uid, {
              id: attemptId,
              courseId: course.id,
              courseTitle: course.title,
              contentId: contentItem.id,
              contentTitle: contentItem.title,
              score,
              totalQuestions,
              accuracy,
              completedAt: new Date().toISOString(),
            });
          }
          setShowSummary(true);
        }}
        quitHref={`/courses/${course?.id ?? ""}`}
      />
    );
  } else {
    quizBody = (
      <p className="text-sm text-on-surface/70">
        No questions are available for this content yet.
      </p>
    );
  }

  return (
    <div className="min-h-screen bg-background font-sans text-on-background">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-2 md:gap-8 px-6 pb-16 pt-8 sm:px-12">
        <header className="flex flex-col gap-3">
          <Link
            href={`/courses/${course?.id ?? ""}`}
            className="text-sm font-semibold text-primary hover:text-primary-variant"
          >
            ← Back to content
          </Link>
        </header>

        {contentItem ? (
          <section className="grid gap-6 rounded-3xl bg-surface p-2 shadow-sm md:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-on-surface">
                  {contentItem.quiz.exam} {contentItem.quiz.year}
                </h2>
                <p className="text-sm text-on-surface/70">
                  Subjects: {contentItem.quiz.subjects.join(", ")}
                </p>
              </div>
              <div className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary">
                {totalQuestions} Questions
              </div>
            </div>

            {quizBody}
          </section>
        ) : (
          quizBody
        )}
      </main>
    </div>
  );
}
