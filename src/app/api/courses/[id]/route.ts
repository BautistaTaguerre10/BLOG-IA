import { apiError, assertSameOrigin, json, positiveInteger, text, uuid } from "@/lib/server/api";
import { getSql } from "@/lib/server/db";
import { requireProfile } from "@/lib/server/profile";
import { requireResource } from "@/lib/server/resources";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const profile = await requireProfile();
    const id = uuid((await context.params).id);
    await requireResource(id, profile.id, "curso");
    const sql = getSql();
    const [lessons, progress] = await Promise.all([
      sql`select * from public.curso_lecciones where curso_id = ${id} order by orden, created_at`,
      sql`select leccion_id from public.curso_progreso where curso_id = ${id} and user_id = ${profile.id} and completada = true`,
    ]);
    return json({ lessons, completedLessonIds: progress.map(row => row.leccion_id), userId: profile.id });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const profile = await requireProfile();
    const id = uuid((await context.params).id);
    const body = await request.json();
    const titulo = text(body.titulo, 200, true);
    const descripcion = text(body.descripcion, 100000);
    const contenido = text(body.contenido, 1000000);
    const videoUrl = text(body.video_url, 10000);
    const duracion = positiveInteger(body.duracion_minutos);
    const orden = positiveInteger(body.orden);
    const [lesson] = await getSql()`
      insert into public.curso_lecciones
        (curso_id, titulo, descripcion, contenido, video_url, duracion_minutos, orden)
      select id, ${titulo}, ${descripcion}, ${contenido}, ${videoUrl}, ${duracion}, ${orden}
      from public.recursos where id = ${id} and owner_id = ${profile.id} and tipo = 'curso'
      returning *
    `;
    if (!lesson) return json({ error: "No encontramos este curso." }, 404);
    return json(lesson, 201);
  } catch (error) { return apiError(error); }
}
