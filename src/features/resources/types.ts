export const RESOURCE_TYPES = [
  "video",
  "documento",
  "curso",
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];
export type ResourceFilter = "todos" | ResourceType;

export interface ResourceContent {
  titulo: string;
  descripcion: string | null;
  tipo: ResourceType;
  url: string | null;
}

export interface ResourceFile {
  archivo_path?: string | null;
  nombre_original?: string | null;
}

export interface ResourceMetadata {
  id: string;
  owner_id?: string;
  vistas?: number;
  created_at: string;
  updated_at?: string;
}

export interface Resource
  extends ResourceContent,
    ResourceFile,
    ResourceMetadata {}

export type ResourceDraft = {
  [Field in keyof ResourceContent]: NonNullable<ResourceContent[Field]>;
};

export type ResourcePayload = {
  titulo: string;
  descripcion: string | null;
  tipo: ResourceType;
  url: string | null;
};
