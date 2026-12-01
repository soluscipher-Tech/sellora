create table sellora_app.leads (
  id uuid primary key,
  business_id uuid not null references public.sellora_businesses(id) on delete cascade,
  name text not null check (length(name) between 1 and 150),
  phone text not null default '',
  stage text not null default 'new' check (stage in ('new', 'interested', 'closed')),
  notes text not null default '' check (length(notes) <= 2000),
  follow_up date,
  order_id uuid unique,
  created_at timestamptz not null default now(),
  foreign key (order_id, business_id) references public.sellora_orders(id, business_id)
);
create index sellora_leads_business_idx on sellora_app.leads(business_id, created_at desc);
alter table sellora_app.leads enable row level security;
revoke all on sellora_app.leads from public, anon, authenticated;
grant select, insert, update on sellora_app.leads to sellora_app_runtime;
create policy runtime_leads on sellora_app.leads for all to sellora_app_runtime using (true) with check (true);
