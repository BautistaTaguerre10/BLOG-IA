import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL en .env. Copiala desde Connect en Neon.");
  process.exit(1);
}

try {
  const sql = neon(process.env.DATABASE_URL);
  const tables = await sql`
    select table_name from information_schema.tables
    where table_schema = 'public' and table_name in
      ('perfiles', 'recursos', 'curso_lecciones', 'curso_progreso', 'documentos')
    order by table_name
  `;
  console.log("Conexión a Neon correcta. Tablas encontradas:");
  for (const row of tables) console.log(`- ${row.table_name}`);
  if (tables.length !== 5) {
    console.error("Faltan tablas. Ejecutá neon/schema.sql y neon/002-documentos.sql según corresponda.");
    process.exitCode = 1;
  }
} catch {
  console.error("No se pudo conectar a Neon. Revisá DATABASE_URL, la red y el estado de la base.");
  process.exitCode = 1;
}
