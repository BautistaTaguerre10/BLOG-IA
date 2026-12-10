"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { api } from "@/lib/api-client";
import type {
  Resource,
  ResourceDraft,
  ResourceFilter,
  ResourcePayload,
} from "@/features/resources/types";
import type { ResourceCounts } from "@/features/resources/components/resource-stats";

export function useResourceLibrary() {
  const { data: session, isPending: loading, error: sessionError } = authClient.useSession();
  const userId = session?.user.id;
  const [libraryData, setLibraryData] = useState<{ userId: string | undefined; resources: Resource[] }>({ userId: undefined, resources: [] });
  const resources = useMemo(() => libraryData.userId === userId ? libraryData.resources : [], [libraryData, userId]);
  const setResources = useCallback((next: Resource[] | ((items: Resource[]) => Resource[])) => {
    setLibraryData(current => ({
      userId,
      resources: typeof next === "function" ? next(current.userId === userId ? current.resources : []) : next,
    }));
  }, [userId]);
  const [query, setQuery] = useState("");
  const [activeType, setActiveType] = useState<ResourceFilter>("todos");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (!userId) return;
    api<Resource[]>("/api/resources")
      .then(data => { if (!cancelled) setResources(data); })
      .catch(error => { if (!cancelled) setNotice(error.message); });
    return () => { cancelled = true; };
  }, [userId, setResources]);

  const filteredResources = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es");

    return resources.filter((resource) => {
      const matchesType =
        activeType === "todos" || resource.tipo === activeType;
      const matchesQuery =
        !normalizedQuery ||
        resource.titulo
          .toLocaleLowerCase("es")
          .includes(normalizedQuery) ||
        resource.descripcion
          ?.toLocaleLowerCase("es")
          .includes(normalizedQuery);

      return matchesType && matchesQuery;
    });
  }, [activeType, query, resources]);

  const counts = useMemo<ResourceCounts>(
    () => ({
      total: resources.length,
      video: resources.filter((resource) => resource.tipo === "video").length,
      documento: resources.filter(
        (resource) => resource.tipo === "documento",
      ).length,
      curso: resources.filter((resource) => resource.tipo === "curso").length,
    }),
    [resources],
  );

  async function saveResource(
    draft: ResourceDraft,
    editingResource: Resource | null,
  ): Promise<boolean> {
    setNotice("");

    const payload: ResourcePayload = {
      titulo: draft.titulo.trim(),
      descripcion: draft.descripcion.trim() || null,
      tipo: draft.tipo,
      url: draft.url.trim() || null,
    };

    if (!session) {
      setNotice("Iniciá sesión para guardar recursos.");
      return false;
    }
    try {
      const data = await api<Resource>(
        editingResource ? `/api/resources/${editingResource.id}` : "/api/resources",
        { method: editingResource ? "PATCH" : "POST", body: JSON.stringify(payload) },
      );
      setResources(items => editingResource
        ? items.map(item => item.id === editingResource.id ? data : item)
        : [data, ...items]);
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No se pudo guardar el recurso.");
      return false;
    }
  }

  async function deleteResource(resource: Resource) {
    if (!window.confirm(`¿Eliminar “${resource.titulo}”?`)) return;
    try {
      await api(`/api/resources/${resource.id}`, { method: "DELETE" });
      setResources(items => items.filter(item => item.id !== resource.id));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No se pudo eliminar el recurso.");
    }
  }

  async function signOut() {
    await authClient.signOut();
    setResources([]);
    // Remove private data left by earlier versions from this browser.
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith("blog-ia-resource:") || key.startsWith("blog-ia-document:")) {
        window.localStorage.removeItem(key);
      }
    }
  }

  return {
    activeType,
    counts,
    filteredResources,
    loading,
    notice: notice || (sessionError ? "No se pudo verificar el acceso. Revisá la configuración de Neon Auth." : ""),
    query,
    resources,
    session,
    deleteResource,
    saveResource,
    setActiveType,
    setQuery,
    signOut,
  };
}
