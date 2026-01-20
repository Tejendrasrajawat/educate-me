"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchCourses } from "../../lib/data/courses";
import { deleteCourse, upsertCourse } from "../../lib/data/admin";
import type { Course, CourseContent, QuizData, QuizQuestion } from "../../lib/types";
import { useAuth } from "../providers";
import { isAdminEmail } from "../../lib/adminConfig";

type CourseForm = {
  id: string;
  title: string;
  summary: string;
};

type QuestionOptionForm = {
  id: string;
  value: string;
};

type QuestionForm = Omit<QuizQuestion, "options"> & {
  tempId: string;
  options: QuestionOptionForm[];
};

type ContentForm = {
  id: string;
  title: string;
  description: string;
  exam: string;
  year: string;
  subjectsText: string;
  questions: QuestionForm[];
};

type ParsedQuestion = {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/(^-+)|(-+$)/g, "");

const createTempId = () =>
  globalThis.crypto !== undefined && "randomUUID" in globalThis.crypto
    ? globalThis.crypto.randomUUID()
    : `temp-${Date.now()}`;

const createEmptyQuestion = (): QuestionForm => ({
  tempId: createTempId(),
  id: "",
  question: "",
  options: Array.from({ length: 4 }, () => ({
    id: createTempId(),
    value: "",
  })),
  answerIndex: 0,
  explanation: "",
});

const serializeQuestionsJson = (questions: QuestionForm[]) =>
  JSON.stringify(
    questions.map((question) => ({
      question: question.question,
      options: question.options.map((option) => option.value),
      answerIndex: question.answerIndex,
      explanation: question.explanation,
    })),
    null,
    2,
  );

const buildQuestionForm = (parsed: ParsedQuestion): QuestionForm => ({
  tempId: createTempId(),
  id: "",
  question: parsed.question,
  options: parsed.options.map((value) => ({
    id: createTempId(),
    value,
  })),
  answerIndex: parsed.answerIndex,
  explanation: parsed.explanation,
});

const normalizeAnswerIndex = (value: string) => {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) {
    return null;
  }
  const letterMap: Record<string, number> = {
    A: 0,
    B: 1,
    C: 2,
    D: 3,
  };
  if (trimmed in letterMap) {
    return letterMap[trimmed];
  }
  const numeric = Number.parseInt(trimmed, 10);
  if (!Number.isNaN(numeric)) {
    if (numeric >= 1 && numeric <= 4) {
      return numeric - 1;
    }
    if (numeric >= 0 && numeric <= 3) {
      return numeric;
    }
  }
  return null;
};

const parseBulkQuestions = (input: string) => {
  const trimmed = input.trim();
  if (!trimmed) {
    return { parsed: [], errors: [] };
  }
  if (!trimmed.startsWith("[") && !trimmed.startsWith("{")) {
    return { parsed: [], errors: ["Only JSON format is supported."] };
  }
  try {
    const data = JSON.parse(trimmed);
    const items = Array.isArray(data) ? data : [data];
    const parsed: ParsedQuestion[] = [];
    const errors: string[] = [];
    items.forEach((item, index) => {
      const options = Array.isArray(item.options) ? item.options : [];
      const answerIndex = normalizeAnswerIndex(
        item.answerIndex?.toString?.() ?? "",
      );
      if (!item.question || options.length !== 4 || answerIndex === null) {
        errors.push(`JSON item ${index + 1} is invalid.`);
        return;
      }
      parsed.push({
        question: String(item.question).trim(),
        options: options.map((option: unknown) => String(option).trim()),
        answerIndex,
        explanation: String(item.explanation ?? "").trim(),
      });
    });
    return { parsed, errors };
  } catch (error) {
    return {
      parsed: [],
      errors: [
        error instanceof Error ? error.message : "Invalid JSON format.",
      ],
    };
  }
};

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [questionsJson, setQuestionsJson] = useState("");
  const [questionsJsonDirty, setQuestionsJsonDirty] = useState(false);
  const [courseForm, setCourseForm] = useState<CourseForm>({
    id: "",
    title: "",
    summary: "",
  });
  const [contentForm, setContentForm] = useState<ContentForm>({
    id: "",
    title: "",
    description: "",
    exam: "",
    year: "",
    subjectsText: "",
    questions: [createEmptyQuestion()],
  });

  const selectedCourse = useMemo(
    () => courses.find((course) => course.id === selectedCourseId) ?? null,
    [courses, selectedCourseId],
  );

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchCourses();
        setCourses(data);
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Failed to load.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedCourse) {
      setCourseForm({ id: "", title: "", summary: "" });
      setContentForm({
        id: "",
        title: "",
        description: "",
        exam: "",
        year: "",
        subjectsText: "",
        questions: [createEmptyQuestion()],
      });
      setQuestionsJsonDirty(false);
      setQuestionsJson("");
      return;
    }
    setCourseForm({
      id: selectedCourse.id,
      title: selectedCourse.title,
      summary: selectedCourse.summary,
    });
  }, [selectedCourse]);

  useEffect(() => {
    if (!questionsJsonDirty) {
      setQuestionsJson(serializeQuestionsJson(contentForm.questions));
    }
  }, [contentForm.questions, questionsJsonDirty]);

  const reloadCourses = async (selectId?: string) => {
    const data = await fetchCourses();
    setCourses(data);
    if (selectId) {
      setSelectedCourseId(selectId);
    }
  };

  const handleSaveCourse = async () => {
    const id = courseForm.id.trim() || slugify(courseForm.title);
    if (!id || !courseForm.title.trim()) {
      setStatus("Course title is required.");
      return;
    }
    const existing = courses.find((course) => course.id === id);
    const nextCourse: Course = {
      id,
      title: courseForm.title.trim(),
      summary: courseForm.summary.trim(),
      contents: existing?.contents ?? [],
    };
    await upsertCourse(nextCourse);
    setStatus("Course saved.");
    await reloadCourses(id);
  };

  const handleDeleteCourse = async () => {
    if (!selectedCourse) {
      return;
    }
    const confirmed = globalThis.confirm?.(
      `Delete ${selectedCourse.title}? This cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }
    await deleteCourse(selectedCourse.id);
    setStatus("Course deleted.");
    setSelectedCourseId("");
    await reloadCourses();
  };

  const handleSaveContent = async () => {
    if (!selectedCourse) {
      setStatus("Select a course first.");
      return;
    }
    const contentId =
      contentForm.id.trim() || slugify(contentForm.title.trim());
    if (!contentId || !contentForm.title.trim()) {
      setStatus("Content title is required.");
      return;
    }
    if (!contentForm.exam.trim()) {
      setStatus("Quiz exam name is required.");
      return;
    }
    const parsedYear = Number.parseInt(contentForm.year, 10);
    if (!Number.isFinite(parsedYear)) {
      setStatus("Quiz year must be a number.");
      return;
    }
    if (contentForm.questions.length === 0) {
      setStatus("Add at least one question.");
      return;
    }
    const sanitizedQuestions = contentForm.questions.map((question, index) => {
      const options = question.options.map((option) => option.value.trim());
      if (options.some((option) => option.length === 0)) {
        throw new Error(`Question ${index + 1} has empty options.`);
      }
      if (!question.question.trim()) {
        throw new Error(`Question ${index + 1} text is required.`);
      }
      const questionId = question.id.trim() || slugify(question.question);
      const { tempId, ...rest } = question;
      return {
        ...rest,
        id: questionId,
        question: question.question.trim(),
        options,
        explanation: question.explanation.trim(),
      };
    });
    let quiz: QuizData;
    try {
      quiz = {
        exam: contentForm.exam.trim(),
        year: parsedYear,
        subjects: contentForm.subjectsText
          .split(",")
          .map((subject) => subject.trim())
          .filter(Boolean),
        questions: sanitizedQuestions,
      };
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Quiz data is invalid.",
      );
      return;
    }
    const nextContent: CourseContent = {
      id: contentId,
      title: contentForm.title.trim(),
      description: contentForm.description.trim(),
      quiz,
    };
    const contents = selectedCourse.contents.filter(
      (content) => content.id !== contentId,
    );
    const nextCourse: Course = {
      ...selectedCourse,
      contents: [...contents, nextContent],
    };
    await upsertCourse(nextCourse);
    setStatus("Content saved.");
    setContentForm({
      id: "",
      title: "",
      description: "",
      exam: "",
      year: "",
      subjectsText: "",
      questions: [createEmptyQuestion()],
    });
    await reloadCourses(selectedCourse.id);
  };

  const handleEditContent = (content: CourseContent) => {
    setContentForm({
      id: content.id,
      title: content.title,
      description: content.description,
      exam: content.quiz.exam,
      year: String(content.quiz.year),
      subjectsText: content.quiz.subjects.join(", "),
      questions: content.quiz.questions.map((question) => ({
        ...question,
        tempId: createTempId(),
        options: (question.options.length === 4
          ? question.options
          : [...question.options, "", "", "", ""].slice(0, 4)
        ).map((option) => ({
          id: createTempId(),
          value: option,
        })),
      })),
    });
  };

  const handleDeleteContent = async (contentId: string) => {
    if (!selectedCourse) {
      return;
    }
    const confirmed = globalThis.confirm?.("Delete this content item?");
    if (!confirmed) {
      return;
    }
    const nextCourse: Course = {
      ...selectedCourse,
      contents: selectedCourse.contents.filter(
        (content) => content.id !== contentId,
      ),
    };
    await upsertCourse(nextCourse);
    setStatus("Content deleted.");
    await reloadCourses(selectedCourse.id);
  };

  const handleApplyQuestionsJson = () => {
    const { parsed, errors } = parseBulkQuestions(questionsJson);
    if (errors.length > 0) {
      setStatus(errors[0]);
      return;
    }
    const nextQuestions = parsed.map((question) => buildQuestionForm(question));
    setContentForm((prev) => ({
      ...prev,
      questions: nextQuestions,
    }));
    setQuestionsJsonDirty(false);
    setStatus(`Updated ${nextQuestions.length} questions from JSON.`);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background font-sans text-on-background">
        <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-16 sm:px-12">
          <p className="text-sm text-on-surface/70">Checking access...</p>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background font-sans text-on-background">
        <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-16 sm:px-12">
          <h1 className="text-2xl font-semibold text-on-surface">
            Sign in to access the admin portal.
          </h1>
        </main>
      </div>
    );
  }

  if (!isAdminEmail(user.email)) {
    return (
      <div className="min-h-screen bg-background font-sans text-on-background">
        <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-16 sm:px-12">
          <h1 className="text-2xl font-semibold text-on-surface">
            You do not have admin access.
          </h1>
          <p className="text-sm text-on-surface/70">
            Contact the administrator if you need access.
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-sans text-on-background">
      <main className="mx-auto flex w-full max-w-none flex-col gap-8 px-6 py-16 sm:px-12">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-wide text-secondary">
            Admin Portal
          </p>
          <h1 className="text-3xl font-semibold text-on-surface sm:text-4xl">
            Manage courses, content, and quizzes.
          </h1>
        </header>

        <section className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="rounded-3xl border border-primary/10 bg-surface p-6 shadow-sm lg:sticky lg:top-28 lg:h-fit">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-on-surface">
                Courses
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedCourseId("");
                  setCourseForm({ id: "", title: "", summary: "" });
                  setContentForm({
                    id: "",
                    title: "",
                    description: "",
                    exam: "",
                    year: "",
                    subjectsText: "",
                    questions: [createEmptyQuestion()],
                  });
                }}
                className="rounded-full border border-primary/20 px-3 py-1 text-xs font-semibold text-on-surface"
              >
                New
              </button>
            </div>

            {loading ? (
              <p className="mt-4 text-sm text-on-surface/70">
                Loading courses...
              </p>
            ) : (
              <div className="mt-4 grid gap-2">
                {courses.map((course) => (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setSelectedCourseId(course.id)}
                    className={`rounded-2xl border px-4 py-3 text-left text-sm transition ${
                      selectedCourseId === course.id
                        ? "border-primary bg-primary/10 text-on-surface"
                        : "border-primary/10 bg-background text-on-surface/80"
                    }`}
                  >
                    <p className="font-semibold text-on-surface">
                      {course.title}
                    </p>
                    <p className="text-xs text-on-surface/60">{course.id}</p>
                  </button>
                ))}
              </div>
            )}
          </aside>

          <div className="grid gap-6">
            <div className="rounded-3xl border border-primary/10 bg-surface p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-on-surface">
                Course Details
              </h2>
              <div className="mt-4 grid gap-4">
                <label
                  htmlFor="course-id"
                  className="text-xs font-semibold text-on-surface"
                >
                  Course ID
                </label>
                <input
                  id="course-id"
                  type="text"
                  value={courseForm.id}
                  onChange={(event) =>
                    setCourseForm((prev) => ({
                      ...prev,
                      id: event.target.value,
                    }))
                  }
                  placeholder="ssc-cgl"
                  className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <label
                  htmlFor="course-title"
                  className="text-xs font-semibold text-on-surface"
                >
                  Title
                </label>
                <input
                  id="course-title"
                  type="text"
                  value={courseForm.title}
                  onChange={(event) =>
                    setCourseForm((prev) => ({
                      ...prev,
                      title: event.target.value,
                    }))
                  }
                  placeholder="SSC CGL"
                  className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <label
                  htmlFor="course-summary"
                  className="text-xs font-semibold text-on-surface"
                >
                  Summary
                </label>
                <textarea
                  id="course-summary"
                  value={courseForm.summary}
                  onChange={(event) =>
                    setCourseForm((prev) => ({
                      ...prev,
                      summary: event.target.value,
                    }))
                  }
                  placeholder="Short description of the course."
                  className="min-h-[80px] rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleSaveCourse}
                    className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition"
                  >
                    Save Course
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteCourse}
                    disabled={!selectedCourse}
                    className="rounded-full border border-error/40 px-4 py-2 text-xs font-semibold text-error transition disabled:opacity-40"
                  >
                    Delete Course
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-primary/10 bg-surface p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-on-surface">
                  Content & Quiz
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setContentForm({
                      id: "",
                      title: "",
                      description: "",
                      exam: "",
                      year: "",
                      subjectsText: "",
                      questions: [createEmptyQuestion()],
                    })
                  }
                  className="rounded-full border border-primary/20 px-3 py-1 text-xs font-semibold text-on-surface"
                >
                  New Content
                </button>
              </div>

              <div className="mt-4 grid gap-4">
                <label
                  htmlFor="content-id"
                  className="text-xs font-semibold text-on-surface"
                >
                  Content ID
                </label>
                <input
                  id="content-id"
                  type="text"
                  value={contentForm.id}
                  onChange={(event) =>
                    setContentForm((prev) => ({
                      ...prev,
                      id: event.target.value,
                    }))
                  }
                  placeholder="practice-set-1"
                  className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <label
                  htmlFor="content-title"
                  className="text-xs font-semibold text-on-surface"
                >
                  Content Title
                </label>
                <input
                  id="content-title"
                  type="text"
                  value={contentForm.title}
                  onChange={(event) =>
                    setContentForm((prev) => ({
                      ...prev,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Practice Set 1"
                  className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <label
                  htmlFor="content-description"
                  className="text-xs font-semibold text-on-surface"
                >
                  Description
                </label>
                <textarea
                  id="content-description"
                  value={contentForm.description}
                  onChange={(event) =>
                    setContentForm((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Short description of the content."
                  className="min-h-[80px] rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <label
                  htmlFor="quiz-exam"
                  className="text-xs font-semibold text-on-surface"
                >
                  Quiz Exam Name
                </label>
                <input
                  id="quiz-exam"
                  type="text"
                  value={contentForm.exam}
                  onChange={(event) =>
                    setContentForm((prev) => ({
                      ...prev,
                      exam: event.target.value,
                    }))
                  }
                  placeholder="SSC CGL"
                  className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <label
                  htmlFor="quiz-year"
                  className="text-xs font-semibold text-on-surface"
                >
                  Quiz Year
                </label>
                <input
                  id="quiz-year"
                  type="number"
                  value={contentForm.year}
                  onChange={(event) =>
                    setContentForm((prev) => ({
                      ...prev,
                      year: event.target.value,
                    }))
                  }
                  placeholder="2024"
                  className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <label
                  htmlFor="quiz-subjects"
                  className="text-xs font-semibold text-on-surface"
                >
                  Subjects (comma separated)
                </label>
                <input
                  id="quiz-subjects"
                  type="text"
                  value={contentForm.subjectsText}
                  onChange={(event) =>
                    setContentForm((prev) => ({
                      ...prev,
                      subjectsText: event.target.value,
                    }))
                  }
                  placeholder="Quantitative, Reasoning, General Awareness"
                  className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                />

                <div className="mt-2 grid gap-2">
                  <p className="text-xs font-semibold text-on-surface">
                    Questions JSON
                  </p>
                  <textarea
                    value={questionsJson}
                    onChange={(event) => {
                      setQuestionsJson(event.target.value);
                      setQuestionsJsonDirty(true);
                    }}
                    placeholder={`[\n  {\n    "question": "Question text",\n    "options": ["Option A", "Option B", "Option C", "Option D"],\n    "answerIndex": 0,\n    "explanation": ""\n  }\n]\n\nSet to [] to delete all questions.`}
                    className="min-h-[240px] rounded-2xl border border-primary/20 bg-background px-4 py-3 text-xs text-on-surface focus:border-primary focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleApplyQuestionsJson}
                      className="rounded-full border border-primary/20 px-4 py-2 text-xs font-semibold text-on-surface"
                    >
                      Apply Questions JSON
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleSaveContent}
                    className="rounded-full bg-secondary px-4 py-2 text-xs font-semibold text-on-secondary transition"
                  >
                    Save Content
                  </button>
                </div>
              </div>
            </div>

            {selectedCourse ? (
              <div className="rounded-3xl border border-primary/10 bg-surface p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-on-surface">
                  Existing Content
                </h2>
                <div className="mt-4 grid gap-3">
                  {selectedCourse.contents.map((content) => (
                    <div
                      key={content.id}
                      className="rounded-2xl border border-primary/10 bg-background p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-on-surface">
                            {content.title}
                          </p>
                          <p className="text-xs text-on-surface/60">
                            {content.id}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditContent(content)}
                            className="rounded-full border border-primary/20 px-3 py-1 text-xs font-semibold text-on-surface"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteContent(content.id)}
                            className="rounded-full border border-error/40 px-3 py-1 text-xs font-semibold text-error"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-on-surface/70">
                        {content.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {status ? (
          <p className="text-xs text-on-surface/70">{status}</p>
        ) : null}
      </main>
    </div>
  );
}
