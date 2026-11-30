-- Sellora AI isolated production-ready schema foundation.
-- Apply only to a DEDICATED Sellora Supabase project after reviewing existing tables.
create extension if not exists pgcrypto;
create table if not exists public.sellora_businesses (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(name) between 2 and 150),
 slug text not null unique check(slug ~ '^[a-z0-9][a-z0-9-]{2,62}$'),
 description text not null default '',
 currency char(3) not null default 'NGN',
 whatsapp_number text,
 theme jsonb not null default '{"accent":"#166534","template":"minimal"}'::jsonb,
 published boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.sellora_users (
 id uuid primary key default gen_random_uuid(),
 email text not null unique,
 password_hash text not null,
 created_at timestamptz not null default now()
);
create table if not exists public.sellora_sessions (
 token_hash text primary key,
 user_id uuid not null references public.sellora_users(id) on delete cascade,
 expires_at timestamptz not null
);
create index if not exists sellora_sessions_user_idx on public.sellora_sessions(user_id);
create table if not exists public.sellora_memberships (
 business_id uuid not null references public.sellora_businesses(id) on delete cascade,
 user_id uuid not null references public.sellora_users(id) on delete cascade,
 role text not null check(role in ('owner','manager','staff')),
 created_at timestamptz not null default now(),
 primary key(business_id,user_id)
);
create index if not exists sellora_memberships_user_idx on public.sellora_memberships(user_id);
create table if not exists public.sellora_products (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.sellora_businesses(id) on delete cascade,
 name text not null check(length(name) between 1 and 150),
 description text not null default '',
 price_kobo bigint not null check(price_kobo >= 0),
 stock integer not null check(stock >= 0),
 category text not null default '',
 image_url text,
 published boolean not null default false,
 created_at timestamptz not null default now(),
 unique(id,business_id)
);
create index if not exists sellora_products_business_idx on public.sellora_products(business_id,created_at desc);
create table if not exists public.sellora_orders (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.sellora_businesses(id) on delete cascade,
 order_number bigint generated always as identity,
 customer_name text not null check(length(customer_name) between 1 and 150),
 customer_phone text,
 source text not null default 'storefront' check(source in ('storefront','whatsapp','manual','ai')),
 fulfillment_status text not null default 'new' check(fulfillment_status in ('new','accepted','processing','dispatched','delivered','cancelled')),
 payment_status text not null default 'unpaid' check(payment_status in ('unpaid','pending','paid','refunded')),
 total_kobo bigint not null check(total_kobo >= 0),
 created_at timestamptz not null default now(),
 unique(id,business_id)
);
create index if not exists sellora_orders_business_idx on public.sellora_orders(business_id,created_at desc);
create table if not exists public.sellora_order_items (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null,
 order_id uuid not null,
 product_id uuid,
 product_name text not null,
 quantity integer not null check(quantity > 0),
 price_kobo bigint not null check(price_kobo >= 0),
 foreign key(order_id,business_id) references public.sellora_orders(id,business_id) on delete cascade,
 foreign key(product_id,business_id) references public.sellora_products(id,business_id) on delete set null (product_id)
);
create index if not exists sellora_items_order_idx on public.sellora_order_items(order_id);
create table if not exists public.sellora_audit_events (
 id bigint generated always as identity primary key,
 business_id uuid not null references public.sellora_businesses(id) on delete cascade,
 actor_user_id uuid references public.sellora_users(id) on delete set null,
 action text not null,
 target_id uuid,
 detail jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index if not exists sellora_audit_business_idx on public.sellora_audit_events(business_id,created_at desc);
-- Explicitly keep all access closed until a trusted auth flow is in place.
alter table public.sellora_users enable row level security;
alter table public.sellora_sessions enable row level security;
alter table public.sellora_businesses enable row level security;
alter table public.sellora_memberships enable row level security;
alter table public.sellora_products enable row level security;
alter table public.sellora_orders enable row level security;
alter table public.sellora_order_items enable row level security;
alter table public.sellora_audit_events enable row level security;
-- Public read only published business/product catalogues, never private orders or member records.
create policy sellora_public_business_view on public.sellora_businesses for select to anon,authenticated using (published = true);
create policy sellora_public_products_view on public.sellora_products for select to anon,authenticated using (published = true and exists (select 1 from public.sellora_businesses b where b.id = business_id and b.published = true));
-- Merchant mutations stay inaccessible via the client Data API until server-auth is implemented.
-- Because the application uses server-managed sessions, never expose these private
-- tables directly via Supabase's Data API. Access is through trusted server code.
revoke all on public.sellora_users,public.sellora_sessions,public.sellora_memberships,public.sellora_orders,public.sellora_order_items,public.sellora_audit_events from anon,authenticated;
revoke insert,update,delete on public.sellora_businesses,public.sellora_products from anon,authenticated;
grant select on public.sellora_businesses,public.sellora_products to anon,authenticated;
