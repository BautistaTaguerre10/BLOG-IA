import { api } from "@/lib/api-client";
import type { CourseLesson, CourseLessonDraft } from "@/features/courses/types";

export function loadCourse(courseId: string) {
  return api<{ lessons: CourseLesson[]; completedLessonIds: string[]; userId: string }>(
    `/api/courses/${encodeURIComponent(courseId)}`,
  );
}

export function createCourseLesson(courseId: string, draft: CourseLessonDraft, order: number) {
  return api<CourseLesson>(`/api/courses/${encodeURIComponent(courseId)}`, {
    method: "POST", body: JSON.stringify({ ...draft, orden: order }),
  });
}

export async function removeCourseLesson(lessonId: string) {
  await api(`/api/lessons/${encodeURIComponent(lessonId)}`, { method: "DELETE" });
}

export async function saveLessonProgress(
  _userId: string, courseId: string, lessonId: string, completed: boolean,
) {
  // The server derives the user from the verified session.
  await api(`/api/courses/${encodeURIComponent(courseId)}/progress`, {
    method: "PUT", body: JSON.stringify({ leccion_id: lessonId, completada: completed }),
  });
}
