export interface CourseLesson {
  id: string;
  curso_id: string;
  titulo: string;
  descripcion: string | null;
  contenido: string | null;
  video_url: string | null;
  duracion_minutos: number;
  orden: number;
  created_at: string;
  updated_at?: string;
}

export interface CourseLessonDraft {
  titulo: string;
  descripcion: string;
  contenido: string;
  video_url: string;
  duracion_minutos: number;
}
