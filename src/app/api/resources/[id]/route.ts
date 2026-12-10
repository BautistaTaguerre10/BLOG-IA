import { apiError, ApiError, assertSameOrigin, json, uuid } from "@/lib/server/api";
import { getSql } from "@/lib/server/db";
import { requireProfile } from "@/lib/server/profile";
import { requireResource, resourcePayload } from "@/lib/server/resources";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const profile = await requireProfile();
    return json(await requireResource(uuid((await context.params).id), profile.id));
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const profile = await requireProfile();
    const id = uuid((await context.params).id);
    const body = resourcePayload(await request.json());
    const [resource] = await getSql()`
      update public.recursos set titulo = ${body.titulo}, descripcion = ${body.descripcion},
        tipo = ${body.tipo}, url = ${body.url}
      where id = ${id} and owner_id = ${profile.id} returning *
    `;
    if (!resource) throw new ApiError(404, "No encontramos este recurso.");
    return json(resource);
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const profile = await requireProfile();
    const id = uuid((await context.params).id);
    const rows = await getSql()`delete from public.recursos where id = ${id} and owner_id = ${profile.id} returning id`;
    if (!rows.length) throw new ApiError(404, "No encontramos este recurso.");
    return json({ ok: true });
  } catch (error) { return apiError(error); }
}
