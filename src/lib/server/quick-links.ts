import { getSql } from "@/lib/server/db";

export interface QuickLinkRecord {
  id: string;
  name: string;
  url: string;
  created_at: string;
}

async function ensureQuickLinksTable() {
  const sql = getSql();
  await sql`
    create table if not exists public.quick_links (
      id uuid primary key default gen_random_uuid(),
      perfil_id uuid not null references public.perfiles(id) on delete cascade,
      name text not null,
      url text not null,
      created_at timestamptz not null default now()
    )
  `;
  return sql;
}

export async function listQuickLinks(perfilId: string): Promise<QuickLinkRecord[]> {
  const sql = await ensureQuickLinksTable();
  const rows = await sql`
    select id, name, url, created_at
    from public.quick_links
    where perfil_id = ${perfilId}
    order by created_at asc
  `;
  return rows as QuickLinkRecord[];
}

export async function createQuickLink(
  perfilId: string,
  name: string,
  url: string,
): Promise<QuickLinkRecord> {
  const sql = await ensureQuickLinksTable();
  const [row] = await sql`
    insert into public.quick_links (perfil_id, name, url)
    values (${perfilId}, ${name}, ${url})
    returning id, name, url, created_at
  `;
  return row as QuickLinkRecord;
}

export async function deleteQuickLink(perfilId: string, id: string): Promise<boolean> {
  const sql = await ensureQuickLinksTable();
  const rows = await sql`
    delete from public.quick_links
    where id = ${id} and perfil_id = ${perfilId}
    returning id
  `;
  return rows.length > 0;
}
