import { apiError, ApiError, assertSameOrigin, json, uuid } from "@/lib/server/api";
import { getSql } from "@/lib/server/db";
import { requireProfile } from "@/lib/server/profile";
import { requireResource } from "@/lib/server/resources";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const profile = await requireProfile();
    const id = uuid((await context.params).id);
    await requireResource(id, profile.id, "documento");
    const [doc] = await getSql()`select contenido from public.documentos where recurso_id = ${id}`;
    return json({ contenido: doc?.contenido ?? null });
  } catch (error) { return apiError(error); }
}

export async function PUT(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const profile = await requireProfile();
    const id = uuid((await context.params).id);
    const body = await request.json();
    if (typeof body.contenido !== "string" || body.contenido.length > 1000000) {
      throw new ApiError(400, "El documento supera el tamaño permitido o no es válido.");
    }
    const rows = await getSql()`
      insert into public.documentos (recurso_id, contenido)
      select id, ${body.contenido} from public.recursos
        where id = ${id} and owner_id = ${profile.id} and tipo = 'documento'
      on conflict (recurso_id) do update set contenido = excluded.contenido
      returning recurso_id
    `;
    if (!rows.length) throw new ApiError(404, "No encontramos este documento.");
    return json({ ok: true });
  } catch (error) { return apiError(error); }
}
