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

const updateQuestionAt = (
  questions: QuestionForm[],
  index: number,
  update: (question: QuestionForm) => QuestionForm,
) => questions.map((question, idx) => (idx === index ? update(question) : question));

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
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
      return;
    }
    setCourseForm({
      id: selectedCourse.id,
      title: selectedCourse.title,
      summary: selectedCourse.summary,
    });
  }, [selectedCourse]);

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

  const addQuestion = () => {
    setContentForm((prev) => ({
      ...prev,
      questions: [...prev.questions, createEmptyQuestion()],
    }));
  };

  const removeQuestion = (index: number) => {
    setContentForm((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, idx) => idx !== index),
    }));
  };

  const updateQuestion = (
    index: number,
    update: (question: QuestionForm) => QuestionForm,
  ) => {
    setContentForm((prev) => ({
      ...prev,
      questions: updateQuestionAt(prev.questions, index, update),
    }));
  };

  const updateOptionValue = (
    questionIndex: number,
    optionIndex: number,
    value: string,
  ) => {
    updateQuestion(questionIndex, (question) => ({
      ...question,
      options: question.options.map((option, index) =>
        index === optionIndex ? { ...option, value } : option,
      ),
    }));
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
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-16 sm:px-12">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-wide text-secondary">
            Admin Portal
          </p>
          <h1 className="text-3xl font-semibold text-on-surface sm:text-4xl">
            Manage courses, content, and quizzes.
          </h1>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          <div className="rounded-3xl border border-primary/10 bg-surface p-6 shadow-sm">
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
          </div>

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

                <div className="mt-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-on-surface">
                    Questions
                  </p>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="rounded-full border border-primary/20 px-3 py-1 text-xs font-semibold text-on-surface"
                  >
                    Add Question
                  </button>
                </div>

                <div className="grid gap-4">
                  {contentForm.questions.map((question, questionIndex) => (
                    <div
                      key={question.tempId}
                      className="rounded-2xl border border-primary/10 bg-background p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-on-surface">
                          Question {questionIndex + 1}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeQuestion(questionIndex)}
                          className="rounded-full border border-error/40 px-3 py-1 text-xs font-semibold text-error"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="mt-3 grid gap-3">
                        <input
                          type="text"
                          value={question.id}
                          onChange={(event) =>
                            updateQuestion(questionIndex, (item) => ({
                              ...item,
                              id: event.target.value,
                            }))
                          }
                          placeholder="question-id (optional)"
                          className="rounded-2xl border border-primary/20 bg-background px-3 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
                        />
                        <textarea
                          value={question.question}
                          onChange={(event) =>
                            updateQuestion(questionIndex, (item) => ({
                              ...item,
                              question: event.target.value,
                            }))
                          }
                          placeholder="Question text"
                          className="min-h-[70px] rounded-2xl border border-primary/20 bg-background px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                        />
                        <div className="grid gap-2 sm:grid-cols-2">
                          {question.options.map((option, optionIndex) => (
                            <input
                              key={option.id}
                              type="text"
                              value={option.value}
                              onChange={(event) =>
                                updateOptionValue(
                                  questionIndex,
                                  optionIndex,
                                  event.target.value,
                                )
                              }
                              placeholder={`Option ${optionIndex + 1}`}
                              className="rounded-2xl border border-primary/20 bg-background px-3 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
                            />
                          ))}
                        </div>
                        <div className="grid gap-2">
                          <label
                            htmlFor={`correct-option-${question.tempId}`}
                            className="text-xs text-on-surface/60"
                          >
                            Correct Option
                          </label>
                          <select
                            id={`correct-option-${question.tempId}`}
                            value={question.answerIndex}
                            onChange={(event) =>
                              updateQuestion(questionIndex, (item) => ({
                                ...item,
                                answerIndex: Number.parseInt(
                                  event.target.value,
                                  10,
                                ),
                              }))
                            }
                            className="rounded-2xl border border-primary/20 bg-background px-3 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
                          >
                            {question.options.map((option, optionIndex) => (
                              <option key={option.id} value={optionIndex}>
                                Option {optionIndex + 1}
                              </option>
                            ))}
                          </select>
                        </div>
                        <textarea
                          value={question.explanation}
                          onChange={(event) =>
                            updateQuestion(questionIndex, (item) => ({
                              ...item,
                              explanation: event.target.value,
                            }))
                          }
                          placeholder="Explanation (optional)"
                          className="min-h-[60px] rounded-2xl border border-primary/20 bg-background px-3 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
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
