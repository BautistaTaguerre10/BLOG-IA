"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createCourseLesson,
  loadCourse,
  removeCourseLesson,
  saveLessonProgress,
} from "@/features/courses/course-service";
import type { CourseLesson, CourseLessonDraft } from "@/features/courses/types";

function getCourseError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (
    message.includes("curso_lecciones") ||
    message.includes("curso_progreso") ||
    message.includes("schema cache")
  ) {
    return "La estructura de Cursos todavía no está instalada en Neon.";
  }
  return message || "No pudimos cargar este curso.";
}

export function useCourse(courseId: string) {
  const [lessons, setLessons] = useState<CourseLesson[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await loadCourse(courseId);
      setLessons(result.lessons);
      setCompletedIds(new Set(result.completedLessonIds));
      setUserId(result.userId);
      setActiveLessonId((current) =>
        result.lessons.some((lesson) => lesson.id === current)
          ? current
          : result.lessons[0]?.id ?? null,
      );
    } catch (nextError) {
      setError(getCourseError(nextError));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    let cancelled = false;

    loadCourse(courseId)
      .then((result) => {
        if (cancelled) return;
        setLessons(result.lessons);
        setCompletedIds(new Set(result.completedLessonIds));
        setUserId(result.userId);
        setActiveLessonId(result.lessons[0]?.id ?? null);
      })
      .catch((nextError) => {
        if (!cancelled) setError(getCourseError(nextError));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const activeLesson =
    lessons.find((lesson) => lesson.id === activeLessonId) ?? lessons[0] ?? null;

  const progress = useMemo(
    () =>
      lessons.length
        ? Math.round((completedIds.size / lessons.length) * 100)
        : 0,
    [completedIds, lessons.length],
  );

  async function addLesson(draft: CourseLessonDraft) {
    setSaving(true);
    setError("");
    try {
      const lesson = await createCourseLesson(courseId, draft, lessons.length + 1);
      setLessons((current) => [...current, lesson]);
      setActiveLessonId(lesson.id);
      return true;
    } catch (nextError) {
      setError(getCourseError(nextError));
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function deleteLesson(lesson: CourseLesson) {
    if (!window.confirm(`¿Eliminar la lección “${lesson.titulo}”?`)) return;
    setSaving(true);
    setError("");
    try {
      await removeCourseLesson(lesson.id);
      setLessons((current) => current.filter((item) => item.id !== lesson.id));
      setCompletedIds((current) => {
        const next = new Set(current);
        next.delete(lesson.id);
        return next;
      });
      setActiveLessonId((current) => (current === lesson.id ? null : current));
    } catch (nextError) {
      setError(getCourseError(nextError));
    } finally {
      setSaving(false);
    }
  }

  async function toggleCompleted(lesson: CourseLesson) {
    if (!userId) return;
    const completed = !completedIds.has(lesson.id);
    setSaving(true);
    setError("");
    try {
      await saveLessonProgress(userId, courseId, lesson.id, completed);
      setCompletedIds((current) => {
        const next = new Set(current);
        if (completed) next.add(lesson.id);
        else next.delete(lesson.id);
        return next;
      });
    } catch (nextError) {
      setError(getCourseError(nextError));
    } finally {
      setSaving(false);
    }
  }

  return {
    activeLesson,
    completedIds,
    error,
    lessons,
    loading,
    progress,
    saving,
    addLesson,
    deleteLesson,
    refresh,
    setActiveLessonId,
    toggleCompleted,
  };
}
