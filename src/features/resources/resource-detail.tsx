"use client";

import {
  AlignCenter,
  AlignLeft,
  ArrowLeft,
  Bold,
  Check,
  Cloud,
  Clock3,
  FileText,
  Italic,
  List,
  ListOrdered,
  LoaderCircle,
  Play,
  Save,
  TriangleAlert,
  Underline,
  Video,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CourseWorkspace } from "@/features/courses/course-workspace";
import { getResourceTypeLabel } from "@/features/resources/catalog";
import { api } from "@/lib/api-client";
import type { Resource } from "@/features/resources/types";

type ResourceDetailAppProps = {
  resourceId: string;
};

function getYouTubeEmbedUrl(url: string | null) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const videoId =
        parsed.searchParams.get("v") ||
        parsed.pathname.split("/embed/")[1]?.split("/")[0];
      return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
    }
  } catch {
    return null;
  }

  return null;
}

function DetailHeader() {
  return (
    <header className="detail-topbar">
      <Link className="brand" href="/">
        <span className="brand-mark-2">
          <img src="/favicon.png" alt="Blog IA" width={30} height={30} />
        </span>
        <span>Blog IA</span>
      </Link>

      <Link className="detail-back-link" href="/#biblioteca">
        <ArrowLeft size={18} /> Volver a la biblioteca
      </Link>
    </header>
  );
}

function sanitizeDocumentHtml(html: string) {
  const parsed = new DOMParser().parseFromString(html, "text/html");

  parsed
    .querySelectorAll("script, iframe, object, embed, link, meta, form")
    .forEach((element) => element.remove());

  parsed.body.querySelectorAll("*").forEach((element) => {
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLocaleLowerCase();
      const value = attribute.value.trim().toLocaleLowerCase();
      if (
        name.startsWith("on") ||
        ((name === "href" || name === "src") &&
          (value.startsWith("javascript:") || value.startsWith("data:text/html")))
      ) {
        element.removeAttribute(attribute.name);
      }
    }
  });

  return parsed.body.innerHTML;
}

function createInitialDocumentHtml(resource: Resource) {
  const wrapper = document.createElement("div");
  const title = document.createElement("h1");
  title.textContent = resource.titulo;
  const introduction = document.createElement("p");
  introduction.textContent =
    resource.descripcion ||
    "Empezá a escribir el contenido de este documento.";
  const notesTitle = document.createElement("h2");
  notesTitle.textContent = "Notas principales";
  const notes = document.createElement("p");
  notes.textContent =
    "Seleccioná este texto para editarlo o usá la barra superior para darle formato.";

  wrapper.append(title, introduction, notesTitle, notes);
  return wrapper.innerHTML;
}

function DocumentWorkspace({ resource }: { resource: Resource }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const savingRef = useRef(false);
  const saveQueuedRef = useRef(false);
  const initializedRef = useRef(false);
  const [syncState, setSyncState] = useState<
    "loading" | "dirty" | "saving" | "saved" | "error"
  >("loading");

  const documentPath = `/api/resources/${resource.id}/document`;

  const saveDocument = useCallback(async () => {
    if (!initializedRef.current || !editorRef.current) return;
    if (savingRef.current) {
      saveQueuedRef.current = true;
      return;
    }
    savingRef.current = true;
    try {
      do {
        saveQueuedRef.current = false;
        const contenido = sanitizeDocumentHtml(editorRef.current?.innerHTML || "");
        setSyncState("saving");
        await api(documentPath, { method: "PUT", body: JSON.stringify({ contenido }) });
        setSyncState("saved");
      } while (saveQueuedRef.current);
    } catch {
      setSyncState("error");
    } finally {
      savingRef.current = false;
    }
  }, [documentPath]);

  useEffect(() => {
    let cancelled = false;
    initializedRef.current = false;
    async function loadDocument() {
      try {
        const data = await api<{ contenido: string | null }>(documentPath);
        if (cancelled || !editorRef.current) return;
        editorRef.current.innerHTML = sanitizeDocumentHtml(
          data.contenido ?? createInitialDocumentHtml(resource),
        );
        initializedRef.current = true;
        setSyncState(data.contenido === null ? "dirty" : "saved");
      } catch {
        if (!cancelled) setSyncState("error");
      }
    }
    void loadDocument();
    return () => {
      cancelled = true;
      initializedRef.current = false;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [documentPath, resource]);

  function format(command: string) {
    editorRef.current?.focus();
    document.execCommand(command);
    handleDocumentInput();
  }

  function handleDocumentInput() {
    if (!initializedRef.current || !editorRef.current) return;

    setSyncState("dirty");

    if (savingRef.current) saveQueuedRef.current = true;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void saveDocument();
    }, 900);
  }

  const status = {
    loading: { icon: <LoaderCircle size={13} />, text: "Cargando documento…" },
    dirty: { icon: <Cloud size={13} />, text: "Cambios pendientes" },
    saving: { icon: <LoaderCircle size={13} />, text: "Guardando en la nube…" },
    saved: {
      icon: <Check size={13} />,
      text: "Sincronizado en tus dispositivos",
    },
    error: {
      icon: <TriangleAlert size={13} />,
      text: "No se pudo sincronizar. Volvé a guardar.",
    },
  }[syncState];

  return (
    <main className="document-workspace">
      <div className="document-commandbar">
        <div className="document-title-block">
          <span className="document-file-icon">
            <FileText size={19} />
          </span>
          <div>
            <strong>{resource.titulo}</strong>
            <span className={`document-sync-state is-${syncState}`}>
              {status.icon} {status.text}
            </span>
          </div>
        </div>

        <div className="editor-toolbar" aria-label="Herramientas de formato">
          <button onClick={() => format("bold")} aria-label="Negrita">
            <Bold size={18} />
          </button>
          <button onClick={() => format("italic")} aria-label="Cursiva">
            <Italic size={18} />
          </button>
          <button onClick={() => format("underline")} aria-label="Subrayado">
            <Underline size={18} />
          </button>
          <span />
          <button onClick={() => format("justifyLeft")} aria-label="Alinear a la izquierda">
            <AlignLeft size={18} />
          </button>
          <button onClick={() => format("justifyCenter")} aria-label="Centrar">
            <AlignCenter size={18} />
          </button>
          <button onClick={() => format("insertUnorderedList")} aria-label="Lista">
            <List size={18} />
          </button>
          <button onClick={() => format("insertOrderedList")} aria-label="Lista numerada">
            <ListOrdered size={18} />
          </button>
        </div>

        <button
          className="button button-primary document-save"
          onClick={() => void saveDocument()}
          disabled={syncState === "loading" || syncState === "saving"}
        >
          {syncState === "saved" ? <Check size={18} /> : <Save size={18} />}
          {syncState === "saving"
            ? "Guardando"
            : syncState === "saved"
              ? "Guardado"
              : "Guardar"}
        </button>
      </div>

      <div className="document-canvas">
        <div
          ref={editorRef}
          className="document-paper"
          contentEditable={syncState !== "loading"}
          suppressContentEditableWarning
          onInput={handleDocumentInput}
          onBlur={() => {
            if (syncState === "dirty") void saveDocument();
          }}
          aria-label="Contenido editable del documento"
        />
        <p className="document-hint">
          Guardado automático en tu cuenta para continuar desde cualquier dispositivo.
        </p>
      </div>
    </main>
  );
}

function VideoWorkspace({ resource }: { resource: Resource }) {
  const embedUrl = getYouTubeEmbedUrl(resource.url);

  return (
    <main className="detail-page">
      <div className="detail-breadcrumb">
        <Link href="/#biblioteca">Biblioteca</Link>
        <span>/</span>
        <span>Videos</span>
      </div>

      <section className="video-layout">
        <div className="video-stage">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={resource.titulo}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : resource.url ? (
            <video controls src={resource.url}>
              Tu navegador no puede reproducir este video.
            </video>
          ) : (
            <div className="video-placeholder">
              <span><Play size={34} /></span>
              <strong>Video listo para agregar</strong>
              <p>Podés editar este recurso y colocar su enlace para verlo acá.</p>
            </div>
          )}
        </div>

        <div className="video-copy">
          <span className="resource-type type-video">
            <Video size={15} /> Video
          </span>
          <h1>{resource.titulo}</h1>
          <p>{resource.descripcion}</p>
          <div className="detail-meta">
            <span><Clock3 size={17} /> 12 min</span>
            <span>{resource.vistas || 0} reproducciones</span>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function ResourceDetailApp({ resourceId }: ResourceDetailAppProps) {
  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadResource() {
      try {
        const data = await api<Resource>(`/api/resources/${encodeURIComponent(resourceId)}`);
        if (!cancelled) setResource(data);
      } catch {
        if (!cancelled) setResource(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadResource();
    return () => { cancelled = true; };
  }, [resourceId]);

  if (loading) {
    return (
      <div className="loading-screen">
        <span className="brand-mark"><img src="/favicon.svg" alt="Blog IA" width={24} height={24} /></span>
        <p>Abriendo recurso…</p>
      </div>
    );
  }

  if (!resource) {
    return (
      <div className="resource-not-found">
        <span><FileText size={28} /></span>
        <h1>No encontramos este recurso</h1>
        <p>Puede que se haya eliminado o que el enlace ya no esté disponible.</p>
        <Link className="button button-primary" href="/#biblioteca">
          Volver a la biblioteca
        </Link>
      </div>
    );
  }

  return (
    <div className="detail-shell">
      <DetailHeader />
      {resource.tipo === "documento" && <DocumentWorkspace resource={resource} />}
      {resource.tipo === "video" && <VideoWorkspace resource={resource} />}
      {resource.tipo === "curso" && <CourseWorkspace resource={resource} />}
      <span className="sr-only">{getResourceTypeLabel(resource.tipo)}</span>
    </div>
  );
}
