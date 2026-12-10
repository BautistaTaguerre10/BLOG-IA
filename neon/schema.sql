-- Blog IA: esquema inicial para una base Neon vacía.
-- Ejecutar completo en SQL Editor. No configura Auth ni almacenamiento.
-- El servidor debe validar la sesión y la propiedad de cada registro.
begin;

create type public.tipo_recurso as enum ('video', 'documento', 'curso');

create table public.perfiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id text unique,
  nombre_completo text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recursos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.perfiles(id) on delete cascade,
  titulo varchar(200) not null check (char_length(trim(titulo)) > 0),
  descripcion text,
  tipo public.tipo_recurso not null,
  url text,
  archivo_path text,
  nombre_original varchar(255),
  tipo_archivo varchar(100),
  tamano_archivo bigint check (tamano_archivo >= 0),
  vistas integer not null default 0 check (vistas >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.curso_lecciones (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references public.recursos(id) on delete cascade,
  titulo varchar(200) not null check (char_length(trim(titulo)) > 0),
  descripcion text,
  contenido text,
  video_url text,
  duracion_minutos integer not null default 10 check (duracion_minutos > 0),
  orden integer not null default 1 check (orden > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (curso_id, id)
);

create table public.curso_progreso (
  user_id uuid not null references public.perfiles(id) on delete cascade,
  curso_id uuid not null references public.recursos(id) on delete cascade,
  leccion_id uuid not null,
  completada boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, leccion_id),
  foreign key (curso_id, leccion_id)
    references public.curso_lecciones(curso_id, id) on delete cascade
);

create index recursos_owner_id_idx on public.recursos(owner_id);
create index recursos_tipo_idx on public.recursos(tipo);
create index recursos_created_at_idx on public.recursos(created_at desc);
create index recursos_busqueda_idx on public.recursos using gin (
  to_tsvector('spanish', coalesce(titulo, '') || ' ' || coalesce(descripcion, ''))
);
create index curso_lecciones_curso_orden_idx
  on public.curso_lecciones(curso_id, orden);
create index curso_progreso_usuario_curso_idx
  on public.curso_progreso(user_id, curso_id);
create index curso_progreso_curso_leccion_idx
  on public.curso_progreso(curso_id, leccion_id);

create function public.actualizar_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger perfiles_updated_at before update on public.perfiles
  for each row execute function public.actualizar_updated_at();
create trigger recursos_updated_at before update on public.recursos
  for each row execute function public.actualizar_updated_at();
create trigger curso_lecciones_updated_at before update on public.curso_lecciones
  for each row execute function public.actualizar_updated_at();
create trigger curso_progreso_updated_at before update on public.curso_progreso
  for each row execute function public.actualizar_updated_at();

-- Sin acceso público. La conexión del propietario se reserva al servidor.
-- RLS sin políticas bloquea otros roles; el propietario omite RLS.
revoke all on table public.perfiles, public.recursos,
  public.curso_lecciones, public.curso_progreso from public;
alter table public.perfiles enable row level security;
alter table public.recursos enable row level security;
alter table public.curso_lecciones enable row level security;
alter table public.curso_progreso enable row level security;

commit;

-- Verificación: deben aparecer cuatro tablas, todas con cero registros.
select 'perfiles' as tabla, count(*) as registros from public.perfiles
union all select 'recursos', count(*) from public.recursos
union all select 'curso_lecciones', count(*) from public.curso_lecciones
union all select 'curso_progreso', count(*) from public.curso_progreso;
