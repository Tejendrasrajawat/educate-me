"use client";

import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "../firebaseClient";
import type { QuizAttempt } from "../types";

export const saveAttempt = async (userId: string, attempt: QuizAttempt) => {
  await addDoc(collection(db, "users", userId, "attempts"), attempt);
};

export const fetchAttempts = async (userId: string) => {
  const attemptsRef = collection(db, "users", userId, "attempts");
  const attemptsQuery = query(attemptsRef, orderBy("completedAt", "desc"));
  const snapshot = await getDocs(attemptsQuery);
  return snapshot.docs.map((docSnap) => docSnap.data() as QuizAttempt);
};
