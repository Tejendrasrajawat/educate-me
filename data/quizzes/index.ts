import sscCglQuiz from "./ssc-cgl.json";
import sscChslQuiz from "./ssc-chsl.json";
import upscPrelimsQuiz from "./upsc-prelims.json";
import ibpsPoQuiz from "./ibps-po.json";
import rrbNtpcQuiz from "./rrb-ntpc.json";
import rrbJeQuiz from "./rrb-je.json";
import statePscQuiz from "./state-psc.json";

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

export const courses: Course[] = [
  {
    id: "ssc-cgl",
    title: "SSC CGL",
    summary: "Quantitative, reasoning, and general awareness modules.",
    contents: [
      {
        id: "practice-set-1",
        title: "Practice Set 1",
        description: "Mixed difficulty MCQs to build exam confidence.",
        quiz: sscCglQuiz,
      },
      {
        id: "practice-set-2",
        title: "Practice Set 2",
        description: "Extra drills for speed and accuracy.",
        quiz: sscChslQuiz,
      },
    ],
  },
  {
    id: "upsc-prelims",
    title: "UPSC Prelims",
    summary: "Polity, economy, and environment focused drills.",
    contents: [
      {
        id: "gs-paper-1",
        title: "GS Paper I Drill",
        description: "Quick revision for GS Paper I sections.",
        quiz: upscPrelimsQuiz,
      },
      {
        id: "gs-mock-1",
        title: "GS Mock Set",
        description: "Short mock to practice prelims-style MCQs.",
        quiz: statePscQuiz,
      },
    ],
  },
  {
    id: "ibps-po",
    title: "IBPS PO",
    summary: "Reasoning, quant, and English practice sets.",
    contents: [
      {
        id: "banking-set-1",
        title: "Banking Set 1",
        description: "Core PO-style reasoning and quant questions.",
        quiz: ibpsPoQuiz,
      },
    ],
  },
  {
    id: "rrb-ntpc",
    title: "RRB NTPC",
    summary: "General science, reasoning, and current affairs practice.",
    contents: [
      {
        id: "ntpc-set-1",
        title: "NTPC Set 1",
        description: "Short practice set for NTPC aspirants.",
        quiz: rrbNtpcQuiz,
      },
    ],
  },
  {
    id: "rrb-je",
    title: "RRB JE",
    summary: "Engineering basics with math and science revision.",
    contents: [
      {
        id: "je-set-1",
        title: "JE Set 1",
        description: "Quick revision for core JE topics.",
        quiz: rrbJeQuiz,
      },
    ],
  },
  {
    id: "state-psc",
    title: "State PSC",
    summary: "Polity, history, and geography content packs.",
    contents: [
      {
        id: "psc-set-1",
        title: "PSC Set 1",
        description: "State PSC fundamentals quiz set.",
        quiz: statePscQuiz,
      },
    ],
  },
];
