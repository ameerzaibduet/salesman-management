-- PostEx order booking. Run once in Supabase > SQL Editor. Safe to run again.

-- One PostEx account per user. No policies on purpose: the token can only be read
-- by the server (secret key), never by a browser, not even by its owner.
create table if not exists public.postex_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  token text not null,
  token_last4 text not null,
  pickup_address_code text not null default '001',
  updated_by uuid,
  updated_at timestamptz not null default now()
);
alter table public.postex_accounts enable row level security;
revoke all on public.postex_accounts from anon, authenticated;
grant select, insert, update, delete on public.postex_accounts to service_role;

create table if not exists public.postex_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  order_ref text not null,
  ref_key text generated always as (lower(order_ref)) stored,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text not null,
  city_name text not null,
  cod_amount numeric not null check (cod_amount >= 0),
  items integer not null default 1 check (items > 0),
  weight numeric not null default 1 check (weight > 0),
  order_detail text,
  source text not null default 'manual' check (source in ('csv', 'manual')),
  -- unknown = PostEx gave no clear answer; it must be checked before sending again.
  status text not null default 'booking' check (status in ('booking', 'booked', 'failed', 'unknown')),
  tracking_number text,
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Stops the same reference being booked twice from one account.
  unique (user_id, ref_key)
);
create index if not exists postex_orders_created_idx on public.postex_orders (created_at desc);
create index if not exists postex_orders_user_created_idx on public.postex_orders (user_id, created_at desc);

alter table public.postex_orders enable row level security;
revoke all on public.postex_orders from anon, authenticated;
grant select on public.postex_orders to authenticated;
grant select, insert, update, delete on public.postex_orders to service_role;

-- Users see their own orders, admins see everyone's. Only the server writes.
drop policy if exists "read own orders or admin" on public.postex_orders;
create policy "read own orders or admin" on public.postex_orders
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Per-user totals (row level security still applies to the caller).
create or replace function public.postex_order_totals(p_from date, p_to date)
returns table (user_id uuid, booked bigint, cod numeric, attention bigint)
language sql stable security invoker set search_path = ''
as $$
  select o.user_id,
         count(*) filter (where o.status = 'booked'),
         coalesce(sum(o.cod_amount) filter (where o.status = 'booked'), 0),
         count(*) filter (where o.status <> 'booked')
  from public.postex_orders o
  where o.created_at >= (p_from::timestamp at time zone 'Asia/Karachi')
    and o.created_at < ((p_to + 1)::timestamp at time zone 'Asia/Karachi')
  group by o.user_id
$$;
revoke all on function public.postex_order_totals(date, date) from public, anon;
grant execute on function public.postex_order_totals(date, date) to authenticated;

notify pgrst, 'reload schema';
