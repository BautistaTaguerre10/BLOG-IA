import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL en .env.");
  process.exit(1);
}
try {
  const sql = neon(process.env.DATABASE_URL);
  const script = await readFile(new URL("../neon/002-documentos.sql", import.meta.url), "utf8");
  // The migration has no procedural body containing semicolons. Send all DDL
  // in one serverless transaction instead of separate HTTP BEGIN/COMMIT calls.
  const statements = script.replace(/--[^\n]*/g, "").split(";")
    .map(s => s.trim()).filter(s => s && !/^(begin|commit)$/i.test(s));
  await sql.transaction(statements.map(statement => sql.query(statement)));
  console.log("Tabla documentos lista.");
} catch {
  console.error("No se pudo crear documentos. Verificá la conexión y que el esquema inicial ya exista.");
  process.exitCode = 1;
}
