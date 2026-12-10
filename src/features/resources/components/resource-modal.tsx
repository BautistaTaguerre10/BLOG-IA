"use client";

import { FormEvent, useState } from "react";
import { X } from "lucide-react";
import {
  createEmptyResourceDraft,
  RESOURCE_TYPE_OPTIONS,
} from "@/features/resources/catalog";
import type {
  Resource,
  ResourceDraft,
  ResourceType,
} from "@/features/resources/types";

type ResourceModalProps = {
  resource: Resource | null;
  onClose: () => void;
  onSave: (draft: ResourceDraft) => Promise<void>;
};

function createDraftFromResource(resource: Resource | null): ResourceDraft {
  if (!resource) return createEmptyResourceDraft();

  return {
    titulo: resource.titulo,
    descripcion: resource.descripcion ?? "",
    tipo: resource.tipo,
    url: resource.url ?? "",
  };
}

export function ResourceModal({
  resource,
  onClose,
  onSave,
}: ResourceModalProps) {
  const [draft, setDraft] = useState<ResourceDraft>(() =>
    createDraftFromResource(resource),
  );
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    await onSave(draft);
    setSaving(false);
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resource-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">Biblioteca</span>
            <h2 id="resource-modal-title">
              {resource ? "Editar recurso" : "Nuevo recurso"}
            </h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="resource-form">
          <label>
            Título
            <input
              autoFocus
              value={draft.titulo}
              onChange={(event) =>
                setDraft({ ...draft, titulo: event.target.value })
              }
              placeholder="Ej: Curso práctico de agentes de IA"
              required
            />
          </label>

          <label>
            Tipo de recurso
            <select
              value={draft.tipo}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  tipo: event.target.value as ResourceType,
                })
              }
            >
              {RESOURCE_TYPE_OPTIONS.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Descripción
            <textarea
              value={draft.descripcion}
              onChange={(event) =>
                setDraft({ ...draft, descripcion: event.target.value })
              }
              placeholder="Contá brevemente por qué vale la pena guardar este recurso."
              rows={5}
            />
          </label>

          <label>
            Enlace
            <input
              type="url"
              value={draft.url}
              onChange={(event) =>
                setDraft({ ...draft, url: event.target.value })
              }
              placeholder="https://..."
            />
          </label>

          <div className="modal-actions">
            <button
              type="button"
              className="button button-ghost"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button className="button button-primary" disabled={saving}>
              {saving ? "Guardando..." : "Guardar recurso"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
