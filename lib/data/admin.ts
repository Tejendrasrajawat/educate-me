"use client";

import { deleteDoc, doc, setDoc } from "firebase/firestore";
import { db } from "../firebaseClient";
import type { Course } from "../types";

export const upsertCourse = async (course: Course) => {
  await setDoc(doc(db, "courses", course.id), course, { merge: true });
};

export const deleteCourse = async (courseId: string) => {
  await deleteDoc(doc(db, "courses", courseId));
};
