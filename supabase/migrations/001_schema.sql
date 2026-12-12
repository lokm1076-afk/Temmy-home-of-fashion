-- Maison Adaeze: core schema, RLS, helpers
create extension if not exists "pgcrypto";

-- ===== Roles =====
create type app_role as enum ('customer', 'admin');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role app_role not null default 'customer',
  created_at timestamptz default now()
);

create or replace function is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Prevent customers from promoting themselves
create or replace function protect_role() returns trigger
language plpgsql security definer as $$
begin
  if new.role is distinct from old.role and not is_admin() then
    raise exception 'Not allowed to change role';
  end if;
  return new;
end $$;
create trigger profiles_protect_role before update on profiles
  for each row execute function protect_role();

-- ===== Catalogue =====
create table categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references categories(id) on delete set null,
  name text not null,
  slug text unique not null,
  image_url text,
  sort_order int default 0,
  is_active boolean default true
);

create type product_status as enum ('active', 'draft', 'out_of_stock');

create table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id) on delete set null,
  name text not null,
  slug text unique not null,
  description text,
  sku text unique,
  price numeric(12,2) not null check (price >= 0),
  sale_price numeric(12,2) check (sale_price >= 0),
  images text[] default '{}',
  status product_status default 'active',
  is_featured boolean default false,
  is_new boolean default false,
  is_best_seller boolean default false,
  sales_count int default 0,
  related_ids uuid[] default '{}',
  created_at timestamptz default now()
);
create index on products (category_id);
create index on products using gin (to_tsvector('english', name));

create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  size text check (size in ('XS','S','M','L','XL','XXL','One Size')),
  color text,
  sku text unique,
  stock int not null default 0 check (stock >= 0),
  unique (product_id, size, color)
);

-- ===== Customers =====
create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text, full_name text, phone text,
  state text not null, city text not null, address text not null,
  is_default boolean default false
);

create table wishlists (
  user_id uuid references auth.users(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  primary key (user_id, product_id)
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  is_approved boolean default false,
  created_at timestamptz default now()
);

-- ===== Delivery =====
create table shipping_zones (
  id uuid primary key default gen_random_uuid(),
  state text not null,
  city text,                      -- null = whole-state rate
  fee numeric(12,2) not null default 0,
  est_days_min int default 2,
  est_days_max int default 5,
  is_active boolean default true,
  is_local boolean default false,
  unique (state, city)
);

create table shipping_settings (
  id int primary key default 1 check (id = 1),
  free_delivery_threshold numeric(12,2),
  min_order_amount numeric(12,2) default 0,
  pickup_enabled boolean default true,
  pickup_address text,
  promo_text text
);

-- ===== Marketing =====
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  type text not null check (type in ('percent','fixed')),
  value numeric(12,2) not null check (value > 0),
  min_order numeric(12,2) default 0,
  max_uses int, used_count int default 0,
  starts_at timestamptz, ends_at timestamptz,
  is_active boolean default true
);

create table campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null, subtitle text, image_url text, link text,
  starts_at timestamptz, ends_at timestamptz,
  is_active boolean default true
);

create table newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz default now()
);

-- ===== Orders =====
create type order_status as enum (
  'order_received','payment_confirmed','processing','ready_for_dispatch',
  'shipped','out_for_delivery','delivered','cancelled','returned');

create sequence order_number_seq start 1001;

create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null default ('MA-' || nextval('order_number_seq')),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null, email text, phone text not null,
  state text not null, city text not null, address text,
  delivery_method text not null default 'home' check (delivery_method in ('home','pickup')),
  subtotal numeric(12,2) not null, shipping_fee numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0, total numeric(12,2) not null,
  coupon_code text,
  payment_method text not null check (payment_method in ('paystack','flutterwave','bank_transfer','cod')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed')),
  status order_status not null default 'order_received',
  created_at timestamptz default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  variant_id uuid references product_variants(id) on delete set null,
  name text not null, size text, color text, image text,
  unit_price numeric(12,2) not null, quantity int not null check (quantity > 0)
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  provider text not null, reference text unique,
  amount numeric(12,2) not null, status text not null default 'pending',
  raw jsonb, created_at timestamptz default now()
);

create table tracking_updates (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status order_status not null, note text, tracking_info text,
  created_at timestamptz default now()
);

-- ===== Site content =====
create table website_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

create table homepage_sections (
  id uuid primary key default gen_random_uuid(),
  type text not null,   -- hero, categories, new_arrivals, best_sellers, collections, offers, trending, reviews, newsletter, gallery
  title text, subtitle text, config jsonb default '{}',
  sort_order int default 0, is_visible boolean default true
);

create table social_links (
  platform text primary key check (platform in ('instagram','facebook','tiktok','whatsapp','pinterest','x')),
  url text, icon_url text,
  is_enabled boolean default true,
  show_header boolean default false, show_footer boolean default true, show_contact boolean default true
);

create table gallery_images (
  id uuid primary key default gen_random_uuid(),
  image_url text not null, product_id uuid references products(id) on delete set null,
  sort_order int default 0
);

-- ===== RLS =====
do $$ declare t text; begin
  for t in select unnest(array['profiles','categories','products','product_variants','addresses','wishlists',
    'reviews','shipping_zones','shipping_settings','coupons','campaigns','newsletter_subscribers','orders',
    'order_items','payments','tracking_updates','website_settings','homepage_sections','social_links','gallery_images'])
  loop execute format('alter table %I enable row level security', t); end loop; end $$;

-- Public read
create policy pub_read_cat on categories for select using (is_active or is_admin());
create policy pub_read_prod on products for select using (status <> 'draft' or is_admin());
create policy pub_read_var on product_variants for select using (true);
create policy pub_read_zone on shipping_zones for select using (is_active or is_admin());
create policy pub_read_ship on shipping_settings for select using (true);
create policy pub_read_camp on campaigns for select using (is_active or is_admin());
create policy pub_read_set on website_settings for select using (true);
create policy pub_read_sec on homepage_sections for select using (is_visible or is_admin());
create policy pub_read_soc on social_links for select using (true);
create policy pub_read_gal on gallery_images for select using (true);
create policy pub_read_rev on reviews for select using (is_approved or user_id = auth.uid() or is_admin());

-- Admin full control
do $$ declare t text; begin
  for t in select unnest(array['categories','products','product_variants','shipping_zones','shipping_settings',
    'coupons','campaigns','newsletter_subscribers','orders','order_items','payments','tracking_updates',
    'website_settings','homepage_sections','social_links','gallery_images','reviews','profiles','addresses'])
  loop execute format('create policy admin_all_%1$s on %1$I for all using (is_admin()) with check (is_admin())', t); end loop; end $$;

-- Customer own data
create policy own_profile_read on profiles for select using (id = auth.uid());
create policy own_profile_upd on profiles for update using (id = auth.uid());
create policy own_addr on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_wish on wishlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_review_ins on reviews for insert with check (user_id = auth.uid());
create policy own_orders on orders for select using (user_id = auth.uid());
create policy own_items on order_items for select using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy own_track on tracking_updates for select using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy newsletter_ins on newsletter_subscribers for insert with check (true);

-- Orders are created ONLY by the create-order edge function (service role) so prices cannot be tampered with.

-- Public tracking (order number + phone) via security definer function
create or replace function track_order(p_number text, p_phone text)
returns table (order_number text, status order_status, payment_status text, created_at timestamptz,
               update_status order_status, note text, tracking_info text, update_at timestamptz)
language sql security definer set search_path = public as $$
  select o.order_number, o.status, o.payment_status, o.created_at,
         t.status, t.note, t.tracking_info, t.created_at
  from orders o left join tracking_updates t on t.order_id = o.id
  where o.order_number = p_number
    and regexp_replace(o.phone, '\D', '', 'g') like '%' || right(regexp_replace(p_phone, '\D', '', 'g'), 10)
  order by t.created_at;
$$;

-- Validate coupon without exposing the table
create or replace function check_coupon(p_code text, p_subtotal numeric)
returns table (code text, type text, value numeric, discount numeric)
language sql security definer set search_path = public as $$
  select c.code, c.type, c.value,
    least(p_subtotal, case when c.type = 'percent' then round(p_subtotal * c.value / 100, 2) else c.value end)
  from coupons c
  where upper(c.code) = upper(p_code) and c.is_active
    and (c.starts_at is null or c.starts_at <= now()) and (c.ends_at is null or c.ends_at >= now())
    and (c.max_uses is null or c.used_count < c.max_uses) and p_subtotal >= c.min_order;
$$;

-- Storage bucket for images (admin write, public read)
insert into storage.buckets (id, name, public) values ('media','media',true) on conflict do nothing;
create policy media_read on storage.objects for select using (bucket_id = 'media');
create policy media_admin_write on storage.objects for all
  using (bucket_id = 'media' and is_admin()) with check (bucket_id = 'media' and is_admin());

-- Realtime inventory
alter publication supabase_realtime add table product_variants;
