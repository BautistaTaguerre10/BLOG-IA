import {
  ArrowRight,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { getResourceTypeLabel } from "@/features/resources/catalog";
import type { Resource } from "@/features/resources/types";
import { ResourceTypeIcon } from "@/features/resources/components/resource-type-icon";

type ResourceCardProps = {
  resource: Resource;
  menuOpen: boolean;
  onMenuToggle: () => void;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function getVideoThumbnail(url: string | null) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      const videoId = parsed.pathname.slice(1);
      return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
    }

    if (parsed.hostname.includes("youtube.com")) {
      const videoId =
        parsed.searchParams.get("v") ||
        parsed.pathname.split("/embed/")[1]?.split("/")[0];
      return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
    }
  } catch {
    return null;
  }

  return null;
}

export function ResourceCard({
  resource,
  menuOpen,
  onMenuToggle,
  onOpen,
  onEdit,
  onDelete,
}: ResourceCardProps) {
  const videoThumbnail =
    resource.tipo === "video" ? getVideoThumbnail(resource.url) : null;

  return (
    <article
      className="resource-card"
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onOpen();
      }}
      role="link"
      tabIndex={0}
      aria-label={`Abrir ${resource.titulo}`}
    >
      <div className="resource-card-top">
        <span className={`resource-type type-${resource.tipo}`}>
          <ResourceTypeIcon type={resource.tipo} />
          {getResourceTypeLabel(resource.tipo)}
        </span>

        <div className="card-menu-wrap">
          <button
            className="icon-button"
            aria-label={`Acciones para ${resource.titulo}`}
            onClick={(event) => {
              event.stopPropagation();
              onMenuToggle();
            }}
          >
            <MoreHorizontal size={20} />
          </button>

          {menuOpen && (
            <div className="card-menu">
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  onEdit();
                }}
              >
                <Pencil size={16} /> Editar
              </button>
              <button
                className="danger"
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete();
                }}
              >
                <Trash2 size={16} /> Eliminar
              </button>
            </div>
          )}
        </div>
      </div>

      {resource.tipo === "video" ? (
        <div className="resource-video-cover">
          {videoThumbnail ? (
            <img src={videoThumbnail} alt="" />
          ) : (
            <div className="resource-video-fallback">
              <ResourceTypeIcon type="video" size={30} />
            </div>
          )}
          <span className="resource-video-play">
            <ResourceTypeIcon type="video" size={20} />
          </span>
        </div>
      ) : (
        <div className="resource-icon">
          <ResourceTypeIcon type={resource.tipo} size={28} />
        </div>
      )}

      <h3>{resource.titulo}</h3>
      <p>{resource.descripcion || "Sin descripción."}</p>

      <div className="resource-card-footer">
        <span>{dateFormatter.format(new Date(resource.created_at))}</span>
        <span className="card-open">
          Abrir dentro <ArrowRight size={16} />
        </span>
      </div>
    </article>
  );
}
