import { apiError, ApiError, json } from "@/lib/server/api";
import { requireProfile } from "@/lib/server/profile";
import { deleteQuickLink } from "@/lib/server/quick-links";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const profile = await requireProfile();
    const { id } = await context.params;
    const deleted = await deleteQuickLink(profile.id, id);
    if (!deleted) {
      throw new ApiError(404, "Enlace no encontrado.");
    }
    return json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
