create extension if not exists pgcrypto;

create schema if not exists app_private;

create table if not exists public.asset_library (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  title text not null,
  kind text not null check (kind in ('brand', 'category', 'product', 'banner')),
  bucket text not null default 'hyvox-assets',
  path text not null,
  public_url text not null,
  alt_text text,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  icon text,
  accent text,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.product_categories(id) on delete restrict,
  slug text not null unique,
  name text not null,
  subtitle text,
  description text,
  price_cents integer not null check (price_cents >= 0),
  compare_at_cents integer check (compare_at_cents is null or compare_at_cents >= price_cents),
  image_url text,
  badge text,
  active boolean not null default true,
  featured boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_perks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  icon text default 'Check',
  sort_order integer not null default 100,
  unique (product_id, label)
);

create table if not exists public.staff_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text unique,
  display_name text not null,
  role text not null check (role in ('owner', 'admin', 'support')) default 'support',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_nick text not null,
  customer_email text not null,
  discord_username text,
  payment_method text not null check (payment_method in ('pix', 'card', 'ticket', 'manual')),
  status text not null check (status in ('pending', 'paid', 'in_delivery', 'delivered', 'cancelled', 'refunded')) default 'pending',
  total_cents integer not null check (total_cents >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_category_active on public.products(category_id, active, sort_order);
create index if not exists idx_orders_status_created_at on public.orders(status, created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_staff_members_user_id on public.staff_members(user_id);

create or replace function app_private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_members
    where user_id = auth.uid()
      and active = true
  );
$$;

create or replace function app_private.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_products_updated_at on public.products;
create trigger set_products_updated_at
before update on public.products
for each row execute function app_private.set_updated_at();

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
before update on public.orders
for each row execute function app_private.set_updated_at();

alter table public.asset_library enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.product_perks enable row level security;
alter table public.staff_members enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Public can read assets" on public.asset_library;
create policy "Public can read assets"
on public.asset_library for select
to anon, authenticated
using (true);

drop policy if exists "Public can read categories" on public.product_categories;
create policy "Public can read categories"
on public.product_categories for select
to anon, authenticated
using (true);

drop policy if exists "Staff can manage categories" on public.product_categories;
create policy "Staff can manage categories"
on public.product_categories for all
to authenticated
using (app_private.is_staff())
with check (app_private.is_staff());

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
on public.products for select
to anon, authenticated
using (active = true);

drop policy if exists "Staff can manage products" on public.products;
create policy "Staff can manage products"
on public.products for all
to authenticated
using (app_private.is_staff())
with check (app_private.is_staff());

drop policy if exists "Public can read product perks" on public.product_perks;
create policy "Public can read product perks"
on public.product_perks for select
to anon, authenticated
using (
  exists (
    select 1
    from public.products
    where products.id = product_perks.product_id
      and products.active = true
  )
);

drop policy if exists "Staff can manage product perks" on public.product_perks;
create policy "Staff can manage product perks"
on public.product_perks for all
to authenticated
using (app_private.is_staff())
with check (app_private.is_staff());

drop policy if exists "Staff can read own profile" on public.staff_members;
create policy "Staff can read own profile"
on public.staff_members for select
to authenticated
using (user_id = auth.uid() and active = true);

drop policy if exists "Anyone can create orders" on public.orders;
create policy "Anyone can create orders"
on public.orders for insert
to anon, authenticated
with check (true);

drop policy if exists "Staff can read orders" on public.orders;
create policy "Staff can read orders"
on public.orders for select
to authenticated
using (app_private.is_staff());

drop policy if exists "Staff can update orders" on public.orders;
create policy "Staff can update orders"
on public.orders for update
to authenticated
using (app_private.is_staff())
with check (app_private.is_staff());

drop policy if exists "Anyone can create order items" on public.order_items;
create policy "Anyone can create order items"
on public.order_items for insert
to anon, authenticated
with check (true);

drop policy if exists "Staff can read order items" on public.order_items;
create policy "Staff can read order items"
on public.order_items for select
to authenticated
using (app_private.is_staff());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'hyvox-assets',
  'hyvox-assets',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Hyvox assets are publicly readable" on storage.objects;
create policy "Hyvox assets are publicly readable"
on storage.objects for select
to public
using (bucket_id = 'hyvox-assets');

drop policy if exists "Hyvox staff can insert assets" on storage.objects;
create policy "Hyvox staff can insert assets"
on storage.objects for insert
to authenticated
with check (bucket_id = 'hyvox-assets' and app_private.is_staff());

drop policy if exists "Hyvox staff can update assets" on storage.objects;
create policy "Hyvox staff can update assets"
on storage.objects for update
to authenticated
using (bucket_id = 'hyvox-assets' and app_private.is_staff())
with check (bucket_id = 'hyvox-assets' and app_private.is_staff());

drop policy if exists "Hyvox staff can delete assets" on storage.objects;
create policy "Hyvox staff can delete assets"
on storage.objects for delete
to authenticated
using (bucket_id = 'hyvox-assets' and app_private.is_staff());

grant usage on schema public to anon, authenticated;
grant usage on schema app_private to authenticated;
grant execute on function app_private.is_staff() to authenticated;

grant select on public.asset_library to anon, authenticated;
grant select on public.product_categories to anon, authenticated;
grant insert, update, delete on public.product_categories to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select on public.product_perks to anon, authenticated;
grant insert, update, delete on public.product_perks to authenticated;
grant select on public.staff_members to authenticated;
grant insert on public.orders to anon, authenticated;
grant insert on public.order_items to anon, authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
