alter table public.staff_members
  add column if not exists slug text,
  add column if not exists avatar_url text,
  add column if not exists short_bio text,
  add column if not exists bio text,
  add column if not exists discord_tag text,
  add column if not exists server_role text,
  add column if not exists sort_order integer not null default 100,
  add column if not exists public_profile boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists idx_staff_members_slug
on public.staff_members(slug)
where slug is not null;

drop trigger if exists set_staff_members_updated_at on public.staff_members;
create trigger set_staff_members_updated_at
before update on public.staff_members
for each row execute function app_private.set_updated_at();

create table if not exists public.staff_applications (
  id uuid primary key default gen_random_uuid(),
  player_name text not null,
  email text,
  discord_tag text not null,
  desired_role text not null,
  experience text not null,
  status text not null check (status in ('new', 'reviewing', 'approved', 'rejected', 'archived')) default 'new',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_staff_applications_status_created
on public.staff_applications(status, created_at desc);

drop trigger if exists set_staff_applications_updated_at on public.staff_applications;
create trigger set_staff_applications_updated_at
before update on public.staff_applications
for each row execute function app_private.set_updated_at();

alter table public.staff_applications enable row level security;

drop policy if exists "Public can read public staff profiles" on public.staff_members;
create policy "Public can read public staff profiles"
on public.staff_members for select
to anon, authenticated
using (active = true and public_profile = true);

drop policy if exists "Staff can read staff members" on public.staff_members;
create policy "Staff can read staff members"
on public.staff_members for select
to authenticated
using (app_private.is_staff());

drop policy if exists "Staff can insert staff members" on public.staff_members;
create policy "Staff can insert staff members"
on public.staff_members for insert
to authenticated
with check (app_private.is_staff());

drop policy if exists "Staff can update staff members" on public.staff_members;
create policy "Staff can update staff members"
on public.staff_members for update
to authenticated
using (app_private.is_staff())
with check (app_private.is_staff());

drop policy if exists "Staff can delete staff members" on public.staff_members;
create policy "Staff can delete staff members"
on public.staff_members for delete
to authenticated
using (app_private.is_staff());

drop policy if exists "Anyone can create staff applications" on public.staff_applications;
create policy "Anyone can create staff applications"
on public.staff_applications for insert
to anon, authenticated
with check (true);

drop policy if exists "Staff can read staff applications" on public.staff_applications;
create policy "Staff can read staff applications"
on public.staff_applications for select
to authenticated
using (app_private.is_staff());

drop policy if exists "Staff can update staff applications" on public.staff_applications;
create policy "Staff can update staff applications"
on public.staff_applications for update
to authenticated
using (app_private.is_staff())
with check (app_private.is_staff());

drop policy if exists "Staff can delete staff applications" on public.staff_applications;
create policy "Staff can delete staff applications"
on public.staff_applications for delete
to authenticated
using (app_private.is_staff());

grant select on public.staff_members to anon, authenticated;
grant insert, update, delete on public.staff_members to authenticated;
grant insert on public.staff_applications to anon, authenticated;
grant select, update, delete on public.staff_applications to authenticated;

insert into public.staff_members (
  email,
  display_name,
  role,
  active,
  slug,
  avatar_url,
  short_bio,
  bio,
  discord_tag,
  server_role,
  sort_order,
  public_profile
)
values (
  'sofia@hyvox.com',
  'Sofia',
  'owner',
  true,
  'sofia',
  'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/brand/hyvox-cube.png',
  'Dona da Hyvox e responsavel por entregas, eventos e experiencia da comunidade.',
  'Sofia cuida da visao do servidor Hyvox, organiza a loja, acompanha entregas e mantem o ritmo da comunidade para que cada jogador tenha uma progressao clara, segura e divertida.',
  'sofia.hyvox',
  'Dona do servidor',
  1,
  true
)
on conflict (email) do update
set display_name = excluded.display_name,
    role = excluded.role,
    active = excluded.active,
    slug = excluded.slug,
    avatar_url = excluded.avatar_url,
    short_bio = excluded.short_bio,
    bio = excluded.bio,
    discord_tag = excluded.discord_tag,
    server_role = excluded.server_role,
    sort_order = excluded.sort_order,
    public_profile = excluded.public_profile;
