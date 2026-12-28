-- ============================================================================
-- SWITCH SKATE SHOP - SUPABASE POSTGRESQL SCHEMA & RLS POLICIES
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TABLA DE PRODUCTOS (Skateboards, Gorros Skater, Completos, Accesorios)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  subtitle text not null default '',
  description text not null default '',
  category text not null check (category in ('skateboards', 'gorros', 'completos', 'accesorios')),
  price_eur numeric(10, 2) not null check (price_eur >= 0),
  compare_at_eur numeric(10, 2) check (compare_at_eur is null or compare_at_eur >= price_eur),
  stock integer not null default 0 check (stock >= 0),
  stiffness_level smallint not null default 4 check (stiffness_level between 1 and 5),
  spec_label text not null default 'RIGIDEZ',
  featured boolean not null default false,
  active boolean not null default true,
  image_url text not null default '',
  deck_variant text not null default 'chaos',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products (category) where active = true;
create index if not exists idx_products_featured on public.products (featured) where active = true;

-- 2. TABLA DE CLIENTES (Para historial y envío de promociones por correo)
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  city text not null default '',
  accepts_marketing boolean not null default true,
  orders_count integer not null default 0,
  total_spent_eur numeric(10, 2) not null default 0,
  last_order_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_customers_user_id on public.customers (user_id);
create index if not exists idx_customers_marketing on public.customers (accepts_marketing);

-- 3. TABLA DE ÓRDENES
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_email text not null,
  customer_name text not null,
  customer_phone text not null default '',
  fulfillment_method text not null check (fulfillment_method in ('delivery', 'pickup', 'national_shipping')),
  shipping_address jsonb not null default '{}'::jsonb,
  payment_method text not null check (payment_method in ('stripe', 'paypal', 'cash')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'cash_on_delivery', 'failed', 'refunded')),
  order_status text not null default 'new' check (order_status in ('new', 'preparing', 'ready', 'shipped', 'completed', 'cancelled')),
  subtotal_eur numeric(10, 2) not null check (subtotal_eur >= 0),
  shipping_eur numeric(10, 2) not null default 0 check (shipping_eur >= 0),
  discount_eur numeric(10, 2) not null default 0 check (discount_eur >= 0),
  total_eur numeric(10, 2) not null check (total_eur >= 0),
  promo_code text,
  notes text not null default '',
  email_sent boolean not null default false,
  bot_notified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_orders_customer_id on public.orders (customer_id);
create index if not exists idx_orders_created_at on public.orders (created_at desc);

-- 4. ÍTEMS DE CADA ORDEN
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_category text not null default '',
  quantity integer not null check (quantity > 0),
  unit_price_eur numeric(10, 2) not null check (unit_price_eur >= 0),
  line_total_eur numeric(10, 2) not null check (line_total_eur >= 0)
);

create index if not exists idx_order_items_order_id on public.order_items (order_id);
create index if not exists idx_order_items_product_id on public.order_items (product_id);

-- 5. HISTORIAL DE CAMPAÑAS / PROMOCIONES ENVIADAS DESDE EL ADMIN
create table if not exists public.promotions_log (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  headline text not null,
  message text not null,
  promo_code text not null default '',
  discount_text text not null default '',
  recipients_count integer not null default 0,
  sent_by text not null default '',
  created_at timestamptz not null default now()
);

-- 6. MENSAJES DE CONTACTO
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  topic text not null default 'Consulta general',
  message text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) - SIGUIENDO MEJORES PRÁCTICAS SUPABASE
-- ============================================================================

alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.promotions_log enable row level security;
alter table public.contact_messages enable row level security;

-- Productos activos visibles públicamente (sin necesidad de iniciar sesión)
create policy "products_public_read"
  on public.products for select
  to anon, authenticated
  using ( active = true or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

-- Gestión de productos exclusiva para administradores (app_metadata.role = 'admin')
create policy "products_admin_insert"
  on public.products for insert
  to authenticated
  with check ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

create policy "products_admin_update"
  on public.products for update
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') )
  with check ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

create policy "products_admin_delete"
  on public.products for delete
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

-- Clientes: cada usuario autenticado ve su propio registro; admin ve todos
create policy "customers_self_or_admin_select"
  on public.customers for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

create policy "customers_self_upsert"
  on public.customers for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "customers_self_or_admin_update"
  on public.customers for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  )
  with check (
    (select auth.uid()) = user_id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

-- Órdenes: solo usuarios autenticados pueden crear y leer sus propias órdenes; admin gestiona todas
create policy "orders_owner_or_admin_select"
  on public.orders for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

create policy "orders_authenticated_insert"
  on public.orders for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "orders_admin_update"
  on public.orders for update
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') )
  with check ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

-- Ítems de orden: lectura para dueño de la orden o admin
create policy "order_items_owner_or_admin_select"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (o.user_id = (select auth.uid()) or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'))
    )
  );

create policy "order_items_owner_insert"
  on public.order_items for insert
  to authenticated
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.user_id = (select auth.uid())
    )
  );

-- Campañas de promociones: solo admin
create policy "promotions_admin_all"
  on public.promotions_log for all
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') )
  with check ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

-- Contacto: cualquier visitante puede enviar mensaje; solo admin puede leerlos
create policy "contact_public_insert"
  on public.contact_messages for insert
  to anon, authenticated
  with check ( true );

create policy "contact_admin_select"
  on public.contact_messages for select
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );
