"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Sparkles } from "lucide-react";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { AppHeader } from "@/components/layout/app-header";
import { ResourceCard } from "@/features/resources/components/resource-card";
import { ResourceFilters } from "@/features/resources/components/resource-filters";
import { ResourceModal } from "@/features/resources/components/resource-modal";
import { ResourceStats } from "@/features/resources/components/resource-stats";
import { useResourceLibrary } from "@/features/resources/use-resource-library";
import type { Resource, ResourceDraft } from "@/features/resources/types";

export default function ResourceApp() {
  const router = useRouter();
  const library = useResourceLibrary();
  const [menuOpen, setMenuOpen] = useState(false);
  const [nightMode, setNightMode] = useState(false);
  const [editing, setEditing] = useState<Resource | null | undefined>(undefined);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("blog-ia-theme");
    const shouldUseNightMode =
      savedTheme === "night" ||
      (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches);

    const frame = window.requestAnimationFrame(() => setNightMode(shouldUseNightMode));
    document.documentElement.dataset.theme = shouldUseNightMode ? "night" : "day";
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function toggleTheme() {
    setNightMode((current) => {
      const next = !current;
      document.documentElement.dataset.theme = next ? "night" : "day";
      window.localStorage.setItem("blog-ia-theme", next ? "night" : "day");
      return next;
    });
  }

  async function saveResource(draft: ResourceDraft) {
    const saved = await library.saveResource(draft, editing ?? null);
    if (saved) setEditing(undefined);
  }

  async function signOut() {
    await library.signOut();
    setMenuOpen(false);
  }

  function openEditor(resource: Resource | null = null) {
    setEditing(resource);
    setOpenMenuId(null);
  }

  function openResource(resource: Resource) {
    router.push(`/recurso/${encodeURIComponent(resource.id)}`);
  }

  if (library.loading) {
    return (
      <div className="loading-screen">
        <span className="brand-mark-2">
          <img src="/favicon.png" alt="Blog IA" width={24} height={24} />
        </span>
        <p>Preparando tu biblioteca…</p>
      </div>
    );
  }

  if (!library.session) {
    return <AuthScreen notice={library.notice} />;
  }

  const displayName =
    library.session?.user.name ||
    library.session?.user.email?.split("@")[0] ||
    "Usuario";

  return (
    <div className="app-shell">
      <AppHeader
        displayName={displayName}
        menuOpen={menuOpen}
        nightMode={nightMode}
        onMenuToggle={() => setMenuOpen((open) => !open)}
        onMenuClose={() => setMenuOpen(false)}
        onThemeToggle={toggleTheme}
        onNewResource={() => openEditor()}
        onSignOut={signOut}
      />

      <main id="inicio">
        <section className="hero">
          <div className="hero-orb hero-orb-one" />
          <div className="hero-orb hero-orb-two" />
          <div className="hero-inner">
            <span className="eyebrow eyebrow-light">
              <Sparkles size={15} /> Biblioteca inteligente
            </span>
            <h1>Hola, {displayName}.</h1>
            <p>
              Organizá, explorá y aprovechá mejor todo lo que aprendés sobre IA.
            </p>
            <button
              className="button button-light mobile-add"
              onClick={() => openEditor()}
            >
              <Plus size={18} /> Agregar recurso
            </button>
          </div>
        </section>

        <div className="content-wrap">
          <ResourceStats counts={library.counts} />

          <section className="library" id="biblioteca">
            <div className="section-heading">
              <div>
                <span className="section-kicker">Tu colección</span>
                <h2>Biblioteca de recursos</h2>
              </div>
            </div>

            <ResourceFilters
              query={library.query}
              activeType={library.activeType}
              onQueryChange={library.setQuery}
              onTypeChange={library.setActiveType}
            />

            {library.notice && (
              <div className="notice">{library.notice}</div>
            )}

            {library.filteredResources.length ? (
              <div className="resource-grid">
                {library.filteredResources.map((resource) => (
                  <ResourceCard
                    key={resource.id}
                    resource={resource}
                    onOpen={() => openResource(resource)}
                    menuOpen={openMenuId === resource.id}
                    onMenuToggle={() =>
                      setOpenMenuId((currentId) =>
                        currentId === resource.id ? null : resource.id,
                      )
                    }
                    onEdit={() => openEditor(resource)}
                    onDelete={() => {
                      setOpenMenuId(null);
                      void library.deleteResource(resource);
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <span>
                  <Search size={28} />
                </span>
                <h3>No encontramos recursos</h3>
                <p>Probá otra búsqueda o agregá un recurso nuevo.</p>
                <button
                  className="button button-primary"
                  onClick={() => openEditor()}
                >
                  <Plus size={18} /> Agregar recurso
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      <button
        className="floating-add"
        onClick={() => openEditor()}
        aria-label="Nuevo recurso"
      >
        <Plus size={24} />
      </button>

      {editing !== undefined && (
        <ResourceModal
          resource={editing}
          onClose={() => setEditing(undefined)}
          onSave={saveResource}
        />
      )}
    </div>
  );
}
