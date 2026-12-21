create extension if not exists "pgcrypto";

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  sku text not null,
  category text not null,
  price numeric(12,2) not null,
  cost numeric(12,2) not null,
  stock numeric(12,2) not null default 0,
  reorder_level numeric(12,2) not null default 10,
  expiry_date date,
  unit text not null default 'units',
  created_at timestamptz not null default now()
);

create table if not exists public.sales_logs (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  quantity numeric(12,2) not null,
  revenue numeric(12,2) not null,
  profit numeric(12,2) not null,
  sold_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  phone text,
  total_spent numeric(12,2) not null default 0,
  visits integer not null default 0,
  last_visit date,
  favorite_category text,
  segment text not null default 'New',
  created_at timestamptz not null default now()
);

create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  type text not null check (type in ('restock','price','waste')),
  title text not null,
  detail text,
  priority text not null check (priority in ('high','medium','low')),
  action text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.shops enable row level security;
alter table public.shops force row level security;
alter table public.products enable row level security;
alter table public.products force row level security;
alter table public.sales_logs enable row level security;
alter table public.sales_logs force row level security;
alter table public.customers enable row level security;
alter table public.customers force row level security;
alter table public.recommendations enable row level security;
alter table public.recommendations force row level security;

drop policy if exists "Owners manage their shop" on public.shops;
drop policy if exists "Shop owners manage products" on public.products;
drop policy if exists "Shop owners manage sales" on public.sales_logs;
drop policy if exists "Shop owners manage customers" on public.customers;
drop policy if exists "Shop owners manage recommendations" on public.recommendations;

create policy "shops_select_owner" on public.shops for select
  using (owner_id = auth.uid());
create policy "shops_insert_owner" on public.shops for insert
  with check (owner_id = auth.uid());
create policy "shops_update_owner" on public.shops for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "shops_delete_owner" on public.shops for delete
  using (owner_id = auth.uid());

create policy "products_select_owner" on public.products for select
  using (exists (select 1 from public.shops s where s.id = products.shop_id and s.owner_id = auth.uid()));
create policy "products_insert_owner" on public.products for insert
  with check (exists (select 1 from public.shops s where s.id = products.shop_id and s.owner_id = auth.uid()));
create policy "products_update_owner" on public.products for update
  using (exists (select 1 from public.shops s where s.id = products.shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = products.shop_id and s.owner_id = auth.uid()));
create policy "products_delete_owner" on public.products for delete
  using (exists (select 1 from public.shops s where s.id = products.shop_id and s.owner_id = auth.uid()));

create policy "sales_select_owner" on public.sales_logs for select
  using (exists (select 1 from public.shops s where s.id = sales_logs.shop_id and s.owner_id = auth.uid()));
create policy "sales_insert_owner" on public.sales_logs for insert
  with check (
    exists (select 1 from public.shops s where s.id = sales_logs.shop_id and s.owner_id = auth.uid())
    and (sales_logs.product_id is null or exists (
      select 1 from public.products p
      where p.id = sales_logs.product_id and p.shop_id = sales_logs.shop_id
    ))
  );
create policy "sales_update_owner" on public.sales_logs for update
  using (exists (select 1 from public.shops s where s.id = sales_logs.shop_id and s.owner_id = auth.uid()))
  with check (
    exists (select 1 from public.shops s where s.id = sales_logs.shop_id and s.owner_id = auth.uid())
    and (sales_logs.product_id is null or exists (
      select 1 from public.products p
      where p.id = sales_logs.product_id and p.shop_id = sales_logs.shop_id
    ))
  );
create policy "sales_delete_owner" on public.sales_logs for delete
  using (exists (select 1 from public.shops s where s.id = sales_logs.shop_id and s.owner_id = auth.uid()));

create policy "customers_select_owner" on public.customers for select
  using (exists (select 1 from public.shops s where s.id = customers.shop_id and s.owner_id = auth.uid()));
create policy "customers_insert_owner" on public.customers for insert
  with check (exists (select 1 from public.shops s where s.id = customers.shop_id and s.owner_id = auth.uid()));
create policy "customers_update_owner" on public.customers for update
  using (exists (select 1 from public.shops s where s.id = customers.shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = customers.shop_id and s.owner_id = auth.uid()));
create policy "customers_delete_owner" on public.customers for delete
  using (exists (select 1 from public.shops s where s.id = customers.shop_id and s.owner_id = auth.uid()));

create policy "recommendations_select_owner" on public.recommendations for select
  using (exists (select 1 from public.shops s where s.id = recommendations.shop_id and s.owner_id = auth.uid()));
create policy "recommendations_insert_owner" on public.recommendations for insert
  with check (exists (select 1 from public.shops s where s.id = recommendations.shop_id and s.owner_id = auth.uid()));
create policy "recommendations_update_owner" on public.recommendations for update
  using (exists (select 1 from public.shops s where s.id = recommendations.shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = recommendations.shop_id and s.owner_id = auth.uid()));
create policy "recommendations_delete_owner" on public.recommendations for delete
  using (exists (select 1 from public.shops s where s.id = recommendations.shop_id and s.owner_id = auth.uid()));

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'products_name_length' and conrelid = 'public.products'::regclass) then
    alter table public.products add constraint products_name_length check (char_length(name) between 1 and 150);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_sku_length' and conrelid = 'public.products'::regclass) then
    alter table public.products add constraint products_sku_length check (char_length(sku) between 1 and 64);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_values_valid' and conrelid = 'public.products'::regclass) then
    alter table public.products add constraint products_values_valid check (price >= 0 and cost >= 0 and stock >= 0 and reorder_level >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'customers_name_length' and conrelid = 'public.customers'::regclass) then
    alter table public.customers add constraint customers_name_length check (char_length(name) between 1 and 150);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'sales_values_valid' and conrelid = 'public.sales_logs'::regclass) then
    alter table public.sales_logs add constraint sales_values_valid check (quantity >= 0 and revenue >= 0 and profit >= 0);
  end if;
end $$;
