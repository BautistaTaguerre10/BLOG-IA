import { apiError, ApiError, json } from "@/lib/server/api";
import { requireProfile } from "@/lib/server/profile";
import { createQuickLink, listQuickLinks } from "@/lib/server/quick-links";

export async function GET() {
  try {
    const profile = await requireProfile();
    const links = await listQuickLinks(profile.id);
    return json(links);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const profile = await requireProfile();
    const body = (await request.json().catch(() => null)) as {
      name?: unknown;
      url?: unknown;
    } | null;

    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";

    if (!name || !rawUrl) {
      throw new ApiError(400, "El nombre y la URL son obligatorios.");
    }

    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const created = await createQuickLink(profile.id, name, url);
    return json(created, 201);
  } catch (error) {
    return apiError(error);
  }
}
