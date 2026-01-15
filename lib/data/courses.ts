"use client";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { courses as seedCourses } from "../../data/quizzes";
import { db } from "../firebaseClient";
import type { Course } from "../types";

const COLLECTION_NAME = "courses";

export const fetchCourses = async (): Promise<Course[]> => {
  const snapshot = await getDocs(collection(db, COLLECTION_NAME));
  return snapshot.docs.map((docSnap) => docSnap.data() as Course);
};

export const fetchCourseById = async (
  courseId: string,
): Promise<Course | null> => {
  const snapshot = await getDoc(doc(db, COLLECTION_NAME, courseId));
  return snapshot.exists() ? (snapshot.data() as Course) : null;
};

export const seedCoursesToFirestore = async () => {
  const batch = writeBatch(db);
  seedCourses.forEach((course) => {
    batch.set(doc(db, COLLECTION_NAME, course.id), course, { merge: true });
  });
  await batch.commit();
};

export const useCourses = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const data = await fetchCourses();
        if (mounted) {
          setCourses(data);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Failed to load courses");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  return { courses, loading, error };
};

export const useCourse = (courseId?: string) => {
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!courseId) {
        setLoading(false);
        return;
      }
      try {
        const data = await fetchCourseById(courseId);
        if (mounted) {
          setCourse(data);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Failed to load course");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [courseId]);

  return useMemo(
    () => ({ course, loading, error }),
    [course, loading, error],
  );
};
