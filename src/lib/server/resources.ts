import { ApiError, text } from "@/lib/server/api";
import { getSql } from "@/lib/server/db";

export function resourcePayload(body: Record<string, unknown>) {
  const titulo = text(body.titulo, 200, true)!;
  const descripcion = text(body.descripcion, 100000);
  const url = text(body.url, 10000);
  if (!["curso", "video", "documento"].includes(String(body.tipo))) {
    throw new ApiError(400, "Tipo de recurso inválido.");
  }
  if (url) {
    try {
      if (!["https:", "http:"].includes(new URL(url).protocol)) throw new Error();
    } catch {
      throw new ApiError(400, "Ingresá una URL http o https válida.");
    }
  }
  return { titulo, descripcion, url, tipo: body.tipo as string };
}

export async function requireResource(id: string, ownerId: string, type?: string) {
  const [resource] = await getSql()`
    select * from public.recursos where id = ${id} and owner_id = ${ownerId}
  `;
  if (!resource || (type && resource.tipo !== type)) {
    throw new ApiError(404, "No encontramos este recurso.");
  }
  return resource;
}
