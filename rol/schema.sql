-- ============================================================
-- Esquema SQL para el Juego de Rol Matemático (Supabase)
-- Copia y pega este archivo en Supabase -> SQL Editor -> Run
-- ============================================================

create table if not exists public.rol_jugadores (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text not null,
  curso text not null default '1eso',
  clase text not null default 'guerrero',
  nivel integer not null default 1,
  xp integer not null default 0,
  puntos integer not null default 0,
  estado_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_rol_jugadores_puntos
  on public.rol_jugadores (puntos desc);

-- Activa Row Level Security (RLS)
alter table public.rol_jugadores enable row level security;

-- Políticas de acceso para la web estática (las contraseñas viajan siempre cifradas con salt + SHA-256)
drop policy if exists "Lectura de jugadores y ranking" on public.rol_jugadores;
create policy "Lectura de jugadores y ranking"
  on public.rol_jugadores for select
  using (true);

drop policy if exists "Registro de nuevos jugadores" on public.rol_jugadores;
create policy "Registro de nuevos jugadores"
  on public.rol_jugadores for insert
  with check (char_length(username) >= 2 and char_length(username) <= 24);

drop policy if exists "Actualizacion de progreso" on public.rol_jugadores;
create policy "Actualizacion de progreso"
  on public.rol_jugadores for update
  using (true)
  with check (nivel >= 1 and xp >= 0 and puntos >= 0);
