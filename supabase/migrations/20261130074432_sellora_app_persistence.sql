-- The app uses a dedicated server database login. The API roles cannot use
-- these compatibility views. Provision server grants separately.
create schema if not exists sellora_app;
revoke all on schema sellora_app from public, anon, authenticated;

create view sellora_app.businesses with (security_invoker = true) as
select id, name, slug, whatsapp_number as whatsapp, theme, published, created_at
from public.sellora_businesses;

create view sellora_app.users with (security_invoker = true) as
select id, email, password_hash, created_at from public.sellora_users;

create view sellora_app.memberships with (security_invoker = true) as
select business_id, user_id, role from public.sellora_memberships;

create view sellora_app.sessions with (security_invoker = true) as
select token_hash, user_id, expires_at from public.sellora_sessions;

create view sellora_app.catalog with (security_invoker = true) as
select id, business_id, name, description, category, price_kobo as price, stock, published, created_at
from public.sellora_products;

create view sellora_app.orders with (security_invoker = true) as
select id, business_id, customer_name, customer_phone, fulfillment_status as status,
       payment_status, source, total_kobo as total, created_at
from public.sellora_orders;

create view sellora_app.order_items with (security_invoker = true) as
select id, business_id, order_id, product_id, product_name as name, quantity, price_kobo as unit_price
from public.sellora_order_items;

create view sellora_app.audit with (security_invoker = true) as
select business_id, actor_user_id as actor_id, action, detail
from public.sellora_audit_events;

-- Group role only. Give a dedicated password-authenticated login membership
-- through a secure admin channel without placing its password in a migration.
create role sellora_app_runtime nologin nobypassrls;
grant usage on schema sellora_app, public to sellora_app_runtime;
grant select, insert, update on sellora_app.businesses, sellora_app.catalog, sellora_app.orders to sellora_app_runtime;
grant select, insert on sellora_app.users, sellora_app.memberships, sellora_app.order_items to sellora_app_runtime;
grant select, insert, delete on sellora_app.sessions to sellora_app_runtime;
grant insert on sellora_app.audit to sellora_app_runtime;

grant select, insert, update on public.sellora_businesses, public.sellora_products, public.sellora_orders to sellora_app_runtime;
grant select, insert on public.sellora_users, public.sellora_memberships, public.sellora_order_items to sellora_app_runtime;
grant select, insert, delete on public.sellora_sessions to sellora_app_runtime;
grant insert on public.sellora_audit_events to sellora_app_runtime;

create policy sellora_runtime_businesses on public.sellora_businesses for all to sellora_app_runtime using (true) with check (true);
create policy sellora_runtime_products on public.sellora_products for all to sellora_app_runtime using (true) with check (true);
create policy sellora_runtime_orders on public.sellora_orders for all to sellora_app_runtime using (true) with check (true);
create policy sellora_runtime_sessions on public.sellora_sessions for all to sellora_app_runtime using (true) with check (true);
create policy sellora_runtime_users_read on public.sellora_users for select to sellora_app_runtime using (true);
create policy sellora_runtime_users_write on public.sellora_users for insert to sellora_app_runtime with check (true);
create policy sellora_runtime_memberships_read on public.sellora_memberships for select to sellora_app_runtime using (true);
create policy sellora_runtime_memberships_write on public.sellora_memberships for insert to sellora_app_runtime with check (true);
create policy sellora_runtime_items_read on public.sellora_order_items for select to sellora_app_runtime using (true);
create policy sellora_runtime_items_write on public.sellora_order_items for insert to sellora_app_runtime with check (true);
create policy sellora_runtime_audit_write on public.sellora_audit_events for insert to sellora_app_runtime with check (true);
