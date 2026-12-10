import {
  FileText,
  GraduationCap,
  LayoutGrid,
  Video,
} from "lucide-react";

export type ResourceCounts = {
  total: number;
  video: number;
  documento: number;
  curso: number;
};

type ResourceStatsProps = {
  counts: ResourceCounts;
};

export function ResourceStats({ counts }: ResourceStatsProps) {
  return (
    <section className="stats-grid" aria-label="Resumen de la biblioteca">
      <article className="stat-card">
        <span className="stat-icon stat-blue">
          <LayoutGrid size={21} />
        </span>
        <div>
          <strong>{counts.total}</strong>
          <span>Total recursos</span>
        </div>
      </article>

      <article className="stat-card">
        <span className="stat-icon stat-red">
          <Video size={21} />
        </span>
        <div>
          <strong>{counts.video}</strong>
          <span>Videos</span>
        </div>
      </article>

      <article className="stat-card">
        <span className="stat-icon stat-cyan">
          <FileText size={21} />
        </span>
        <div>
          <strong>{counts.documento}</strong>
          <span>Documentos</span>
        </div>
      </article>

      <article className="stat-card">
        <span className="stat-icon stat-green">
          <GraduationCap size={21} />
        </span>
        <div>
          <strong>{counts.curso}</strong>
          <span>Cursos</span>
        </div>
      </article>
    </section>
  );
}
