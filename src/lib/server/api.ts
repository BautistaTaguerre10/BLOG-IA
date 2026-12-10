import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function apiError(error: unknown): Response {
  if (error instanceof ApiError) return json({ error: error.message }, error.status);
  if (error instanceof SyntaxError) return json({ error: "JSON inválido." }, 400);
  const message = error instanceof Error ? error.message : "";
  if (message === "NEON_AUTH_NOT_CONFIGURED") {
    return json({ error: "Falta configurar Neon Auth en el servidor." }, 503);
  }
  if (message === "NEON_DATABASE_NOT_CONFIGURED") {
    return json({ error: "Falta configurar DATABASE_URL en el servidor." }, 503);
  }
  // Do not send database errors or connection details to the browser/logs.
  return json({ error: "No se pudo completar la operación. Revisá la conexión y el esquema de Neon." }, 500);
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    throw new ApiError(403, "Origen no permitido.");
  }
}

export function uuid(value: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    throw new ApiError(400, "Identificador inválido.");
  }
  return value;
}

export function text(value: unknown, max: number, required = false): string | null {
  if (value == null && !required) return null;
  if (typeof value !== "string" || value.length > max || (required && !value.trim())) {
    throw new ApiError(400, "El texto no tiene un formato válido.");
  }
  return value.trim() || null;
}

export function positiveInteger(value: unknown) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1 || value > 2147483647) {
    throw new ApiError(400, "Ingresá un número entero positivo.");
  }
  return value;
}
