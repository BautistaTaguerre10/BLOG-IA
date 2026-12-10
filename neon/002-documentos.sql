-- Ejecutar después de schema.sql en la misma base y con su propietario.
begin;
create table if not exists public.documentos (
  recurso_id uuid primary key references public.recursos(id) on delete cascade,
  contenido text not null default '',
  updated_at timestamptz not null default now()
);
create or replace trigger documentos_updated_at
before update on public.documentos
for each row execute function public.actualizar_updated_at();
revoke all on table public.documentos from public;
alter table public.documentos enable row level security;
commit;
