"use client";

import { useEffect, useState } from "react";

interface QuickLink {
  id: string;
  name: string;
  url: string;
}

export function QuickLinks() {
  const [links, setLinks] = useState<QuickLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/quick-links")
      .then(async (res) => {
        if (!res.ok) throw new Error("No se pudieron cargar los enlaces.");
        return (await res.json()) as QuickLink[];
      })
      .then((data) => {
        if (active && Array.isArray(data)) {
          setLinks(data);
        }
      })
      .catch(() => {
        if (active) setError("No se pudieron cargar los enlaces.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedUrl = url.trim();
    if (!trimmedName || !trimmedUrl || saving) return;

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/quick-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName, url: trimmedUrl }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "No se pudo guardar el enlace.");
      }
      const created = (await res.json()) as QuickLink;
      setLinks((prev) => [...prev, created]);
      setName("");
      setUrl("");
      setAdding(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el enlace.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    setError(null);
    const previous = links;
    setLinks((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch(`/api/quick-links/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("No se pudo eliminar el enlace.");
      }
    } catch (err) {
      setLinks(previous);
      setError(err instanceof Error ? err.message : "No se pudo eliminar el enlace.");
    }
  }

  return (
    <section className="mb-8" aria-label="Enlaces rápidos de investigación">
      <div className="flex items-center justify-between gap-4 mb-3">
        <div>
          <span className="section-kicker">Investigar</span>
          <h2 className="text-lg font-semibold">Enlaces rápidos</h2>
        </div>
        <button
          type="button"
          onClick={() => setAdding((prev) => !prev)}
          className="text-sm font-medium px-3 py-1.5 rounded-lg border border-current/20 hover:bg-current/5 transition-colors"
        >
          {adding ? "Cancelar" : "+ Agregar"}
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleAdd}
          className="flex flex-wrap items-center gap-2 mb-4 p-3 rounded-xl border border-current/15 bg-current/[0.02]"
        >
          <input
            type="text"
            placeholder="Nombre (ej. Perplexity)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={saving}
            className="px-3 py-1.5 text-sm rounded-lg border border-current/20 bg-transparent min-w-[160px] flex-1"
          />
          <input
            type="text"
            placeholder="URL (ej. perplexity.ai)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            disabled={saving}
            className="px-3 py-1.5 text-sm rounded-lg border border-current/20 bg-transparent min-w-[200px] flex-[2]"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-3.5 py-1.5 text-sm font-medium rounded-lg border border-current/25 hover:bg-current/10 transition-colors disabled:opacity-50"
          >
            {saving ? "Guardando..." : "Guardar"}
          </button>
        </form>
      )}

      {error && <p className="text-sm text-red-500 mb-3">{error}</p>}

      {loading ? (
        <p className="text-sm opacity-60">Cargando enlaces...</p>
      ) : links.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {links.map((link) => (
            <div
              key={link.id}
              className="inline-flex items-center rounded-full border border-current/15 bg-current/[0.03] hover:bg-current/[0.08] transition-colors"
            >
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 text-sm font-medium"
              >
                {link.name}
              </a>
              <button
                type="button"
                onClick={() => void handleRemove(link.id)}
                aria-label={`Eliminar ${link.name}`}
                className="pr-3 pl-1 py-1.5 text-xs opacity-60 hover:opacity-100"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        !adding && (
          <p className="text-sm opacity-60">
            Todavía no agregaste enlaces rápidos. Usa &quot;+ Agregar&quot; para guardar los tuyos.
          </p>
        )
      )}
    </section>
  );
}
