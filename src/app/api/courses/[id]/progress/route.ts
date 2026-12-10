import { apiError, ApiError, assertSameOrigin, json, uuid } from "@/lib/server/api";
import { getSql } from "@/lib/server/db";
import { requireProfile } from "@/lib/server/profile";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const profile = await requireProfile();
    const id = uuid((await context.params).id);
    const body = await request.json();
    const lessonId = uuid(String(body.leccion_id));
    if (typeof body.completada !== "boolean") throw new ApiError(400, "Progreso inválido.");
    const rows = await getSql()`
      insert into public.curso_progreso (user_id, curso_id, leccion_id, completada, completed_at)
      select ${profile.id}, r.id, l.id, ${body.completada},
        case when ${body.completada} then now() else null end
      from public.recursos r join public.curso_lecciones l on l.curso_id = r.id
      where r.id = ${id} and r.owner_id = ${profile.id} and r.tipo = 'curso' and l.id = ${lessonId}
      on conflict (user_id, leccion_id) do update
        set completada = excluded.completada, completed_at = excluded.completed_at
      returning leccion_id
    `;
    if (!rows.length) throw new ApiError(404, "No encontramos esta lección en tu curso.");
    return json({ ok: true });
  } catch (error) { return apiError(error); }
}
