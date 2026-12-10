import { neon } from "@neondatabase/serverless";

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("NEON_DATABASE_NOT_CONFIGURED");
  return neon(url);
}
