import { apiError, assertSameOrigin, json, uuid } from "@/lib/server/api";
import { getSql } from "@/lib/server/db";
import { requireProfile } from "@/lib/server/profile";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const profile = await requireProfile();
    const id = uuid((await context.params).id);
    const rows = await getSql()`
      delete from public.curso_lecciones l using public.recursos r
      where l.id = ${id} and l.curso_id = r.id and r.owner_id = ${profile.id} and r.tipo = 'curso'
      returning l.id
    `;
    if (!rows.length) return json({ error: "No encontramos esta lección." }, 404);
    return json({ ok: true });
  } catch (error) { return apiError(error); }
}
