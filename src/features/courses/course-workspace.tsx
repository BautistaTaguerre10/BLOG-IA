"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  GraduationCap,
  ListPlus,
  Play,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { FormEvent, useState } from "react";
import type { Resource } from "@/features/resources/types";
import { useCourse } from "@/features/courses/use-course";
import type { CourseLessonDraft } from "@/features/courses/types";

const EMPTY_LESSON: CourseLessonDraft = {
  titulo: "",
  descripcion: "",
  contenido: "",
  video_url: "",
  duracion_minutos: 10,
};

function getVideoEmbedUrl(url: string | null) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const id =
        parsed.searchParams.get("v") ||
        parsed.pathname.split("/embed/")[1]?.split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function CourseWorkspace({ resource }: { resource: Resource }) {
  const course = useCourse(resource.id);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<CourseLessonDraft>(EMPTY_LESSON);
  const activeIndex = course.lessons.findIndex(
    (lesson) => lesson.id === course.activeLesson?.id,
  );
  const embedUrl = getVideoEmbedUrl(course.activeLesson?.video_url ?? null);

  async function submitLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await course.addLesson(draft);
    if (saved) {
      setDraft(EMPTY_LESSON);
      setCreating(false);
    }
  }

  return (
    <main className="course-page">
      <section className="course-hero">
        <div>
          <span className="resource-type type-curso">
            <GraduationCap size={15} /> Curso
          </span>
          <h1>{resource.titulo}</h1>
          <p>{resource.descripcion}</p>
          <div className="course-progress-label">
            <span>Tu progreso</span>
            <strong>{course.progress}%</strong>
          </div>
          <div className="course-progress">
            <span style={{ width: `${course.progress}%` }} />
          </div>
        </div>
      </section>

      <section className="course-content">
        <aside className="course-modules">
          <div className="course-modules-heading">
            <div>
              <span className="section-kicker">Contenido del curso</span>
              <h2>
                {course.lessons.length}{" "}
                {course.lessons.length === 1 ? "lección" : "lecciones"}
              </h2>
            </div>
            <button
              className="course-add-lesson"
              onClick={() => setCreating(true)}
              aria-label="Agregar lección"
              title="Agregar lección"
            >
              <Plus size={19} />
            </button>
          </div>

          {course.loading ? (
            <p className="course-status">Cargando contenido…</p>
          ) : course.lessons.length ? (
            <div>
              {course.lessons.map((lesson, index) => (
                <button
                  key={lesson.id}
                  className={course.activeLesson?.id === lesson.id ? "active" : ""}
                  onClick={() => course.setActiveLessonId(lesson.id)}
                >
                  <span className="module-number">
                    {course.completedIds.has(lesson.id) ? (
                      <Check size={16} />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span>
                    <strong>{lesson.titulo}</strong>
                    <small>{lesson.duracion_minutos} min</small>
                  </span>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
          ) : (
            <div className="course-empty">
              <span><ListPlus size={24} /></span>
              <strong>Curso sin lecciones</strong>
              <p>Agregá la primera lección para comenzar a construirlo.</p>
              <button
                className="button button-primary"
                onClick={() => setCreating(true)}
              >
                <Plus size={17} /> Primera lección
              </button>
            </div>
          )}

          {course.error && (
            <div className="course-error">
              <p>{course.error}</p>
              <button onClick={() => void course.refresh()}>Reintentar</button>
            </div>
          )}
        </aside>

        {course.activeLesson ? (
          <article className="lesson-card">
            <div className="lesson-preview">
              {embedUrl ? (
                <iframe
                  src={embedUrl}
                  title={course.activeLesson.titulo}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : course.activeLesson.video_url ? (
                <video controls src={course.activeLesson.video_url} />
              ) : (
                <span><Play size={28} /></span>
              )}
            </div>

            <div className="lesson-heading-row">
              <div>
                <span className="section-kicker">
                  Lección {activeIndex + 1}
                </span>
                <h2>{course.activeLesson.titulo}</h2>
              </div>
              <button
                className="lesson-delete"
                onClick={() => void course.deleteLesson(course.activeLesson!)}
                aria-label="Eliminar lección"
                title="Eliminar lección"
              >
                <Trash2 size={18} />
              </button>
            </div>

            {course.activeLesson.descripcion && (
              <p>{course.activeLesson.descripcion}</p>
            )}
            {course.activeLesson.contenido && (
              <div className="lesson-content">
                {course.activeLesson.contenido
                  .split(/\n+/)
                  .filter(Boolean)
                  .map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </div>
            )}

            <div className="lesson-completion">
              <span>
                <Clock3 size={17} /> {course.activeLesson.duracion_minutos} minutos
              </span>
              <button
                className={`button ${
                  course.completedIds.has(course.activeLesson.id)
                    ? "button-ghost lesson-completed"
                    : "button-primary"
                }`}
                disabled={course.saving}
                onClick={() => void course.toggleCompleted(course.activeLesson!)}
              >
                <Check size={18} />
                {course.completedIds.has(course.activeLesson.id)
                  ? "Lección completada"
                  : "Marcar como completada"}
              </button>
            </div>

            <div className="lesson-actions">
              <button
                className="button button-ghost"
                disabled={activeIndex <= 0}
                onClick={() =>
                  course.setActiveLessonId(course.lessons[activeIndex - 1].id)
                }
              >
                <ChevronLeft size={18} /> Anterior
              </button>
              <button
                className="button button-primary"
                disabled={activeIndex >= course.lessons.length - 1}
                onClick={() =>
                  course.setActiveLessonId(course.lessons[activeIndex + 1].id)
                }
              >
                Siguiente <ChevronRight size={18} />
              </button>
            </div>
          </article>
        ) : (
          <div className="lesson-card lesson-card-empty">
            <GraduationCap size={40} />
            <h2>Construí el contenido de este curso</h2>
            <p>
              Las lecciones, videos y avances aparecerán acá cuando agregues el
              primer contenido.
            </p>
          </div>
        )}
      </section>

      {creating && (
        <div className="modal-backdrop" onMouseDown={() => setCreating(false)}>
          <section
            className="modal course-lesson-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-lesson-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">Curso</span>
                <h2 id="new-lesson-title">Nueva lección</h2>
              </div>
              <button
                className="icon-button"
                onClick={() => setCreating(false)}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            <form className="resource-form" onSubmit={submitLesson}>
              <label>
                Título
                <input
                  autoFocus
                  required
                  value={draft.titulo}
                  onChange={(event) =>
                    setDraft({ ...draft, titulo: event.target.value })
                  }
                  placeholder="Ej: Conceptos esenciales"
                />
              </label>
              <label>
                Descripción
                <textarea
                  rows={3}
                  value={draft.descripcion}
                  onChange={(event) =>
                    setDraft({ ...draft, descripcion: event.target.value })
                  }
                  placeholder="Breve introducción de la lección"
                />
              </label>
              <label>
                Contenido
                <textarea
                  rows={6}
                  value={draft.contenido}
                  onChange={(event) =>
                    setDraft({ ...draft, contenido: event.target.value })
                  }
                  placeholder="Escribí el contenido principal de la lección"
                />
              </label>
              <div className="course-form-row">
                <label>
                  Video
                  <input
                    type="url"
                    value={draft.video_url}
                    onChange={(event) =>
                      setDraft({ ...draft, video_url: event.target.value })
                    }
                    placeholder="https://youtube.com/..."
                  />
                </label>
                <label>
                  Duración
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={draft.duracion_minutos}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        duracion_minutos: Number(event.target.value),
                      })
                    }
                  />
                </label>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-ghost"
                  onClick={() => setCreating(false)}
                >
                  Cancelar
                </button>
                <button
                  className="button button-primary"
                  disabled={course.saving}
                >
                  {course.saving ? "Guardando…" : "Crear lección"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
