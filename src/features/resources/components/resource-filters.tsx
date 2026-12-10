import { ChevronDown, Search } from "lucide-react";
import { RESOURCE_TYPE_OPTIONS } from "@/features/resources/catalog";
import type { ResourceFilter } from "@/features/resources/types";

type ResourceFiltersProps = {
  query: string;
  activeType: ResourceFilter;
  onQueryChange: (query: string) => void;
  onTypeChange: (type: ResourceFilter) => void;
};

export function ResourceFilters({
  query,
  activeType,
  onQueryChange,
  onTypeChange,
}: ResourceFiltersProps) {
  return (
    <div className="filters">
      <label className="search-box">
        <Search size={19} />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Buscar por título o descripción…"
          aria-label="Buscar recursos"
        />
      </label>

      <label className="select-box">
        <select
          value={activeType}
          onChange={(event) =>
            onTypeChange(event.target.value as ResourceFilter)
          }
          aria-label="Filtrar por tipo"
        >
          <option value="todos">Todos los tipos</option>
          {RESOURCE_TYPE_OPTIONS.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
        <ChevronDown size={18} />
      </label>
    </div>
  );
}
