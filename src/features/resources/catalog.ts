import type {
  ResourceDraft,
  ResourceType,
} from "@/features/resources/types";

export type ResourceTypeOption = {
  value: ResourceType;
  label: string;
};

export const RESOURCE_TYPE_OPTIONS: readonly ResourceTypeOption[] = [
  { value: "video", label: "Video" },
  { value: "documento", label: "Documento" },
  { value: "curso", label: "Curso" },
];

export function createEmptyResourceDraft(): ResourceDraft {
  return {
    titulo: "",
    descripcion: "",
    tipo: "documento",
    url: "",
  };
}

export function getResourceTypeLabel(type: ResourceType): string {
  return (
    RESOURCE_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type
  );
}
