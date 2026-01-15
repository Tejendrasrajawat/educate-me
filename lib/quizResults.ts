"use client";

export type QuizResult = {
  id: string;
  courseId: string;
  courseTitle: string;
  contentId: string;
  contentTitle: string;
  score: number;
  totalQuestions: number;
  accuracy: number;
  completedAt: string;
};

const STORAGE_KEY = "educateMe.quizResults";

export const getQuizResults = (): QuizResult[] => {
  if (typeof window === "undefined") {
    return [];
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuizResult[]) : [];
  } catch {
    return [];
  }
};

export const saveQuizResult = (result: QuizResult) => {
  if (typeof window === "undefined") {
    return;
  }

  const existing = getQuizResults();
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([result, ...existing]),
  );
};
