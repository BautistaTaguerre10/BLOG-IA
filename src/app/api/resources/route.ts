import { apiError, assertSameOrigin, json } from "@/lib/server/api";
import { getSql } from "@/lib/server/db";
import { requireProfile } from "@/lib/server/profile";
import { resourcePayload } from "@/lib/server/resources";

export async function GET() {
  try {
    const profile = await requireProfile();
    return json(await getSql()`select * from public.recursos where owner_id = ${profile.id} order by created_at desc`);
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const profile = await requireProfile();
    const body = resourcePayload(await request.json());
    const [resource] = await getSql()`
      insert into public.recursos (owner_id, titulo, descripcion, tipo, url)
      values (${profile.id}, ${body.titulo}, ${body.descripcion}, ${body.tipo}, ${body.url}) returning *
    `;
    return json(resource, 201);
  } catch (error) { return apiError(error); }
}
