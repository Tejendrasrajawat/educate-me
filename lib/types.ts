export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

export type QuizData = {
  exam: string;
  year: number;
  subjects: string[];
  questions: QuizQuestion[];
};

export type CourseContent = {
  id: string;
  title: string;
  description: string;
  quiz: QuizData;
};

export type Course = {
  id: string;
  title: string;
  summary: string;
  contents: CourseContent[];
};

export type QuizAttempt = {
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
