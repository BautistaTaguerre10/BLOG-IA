import { createNeonAuth } from "@neon/auth/next/server";

// Lazy initialization lets builds run without production secrets.
export function getAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret || secret.length < 32) {
    throw new Error("NEON_AUTH_NOT_CONFIGURED");
  }
  return createNeonAuth({ baseUrl, cookies: { secret } });
}
