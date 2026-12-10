import { apiError, json } from "@/lib/server/api";
import { requireProfile } from "@/lib/server/profile";

export async function GET() {
  try {
    return json(await requireProfile());
  } catch (error) {
    return apiError(error);
  }
}
