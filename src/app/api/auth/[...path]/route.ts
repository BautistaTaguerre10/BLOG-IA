import { getAuth } from "@/lib/auth/server";
import { apiError } from "@/lib/server/api";

type Context = { params: Promise<{ path: string[] }> };

async function handle(request: Request, context: Context) {
  try {
    const handlers = getAuth().handler();
    const method = request.method as keyof typeof handlers;
    return await handlers[method](request, context);
  } catch (error) {
    return apiError(error);
  }
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
