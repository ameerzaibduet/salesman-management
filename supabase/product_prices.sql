-- Selling prices and the "short entry" check. Run once in Supabase > SQL Editor. Safe to run again.

-- Which kind of parcel a product is, so booked orders can be matched with it.
alter table public.products add column if not exists parcel_type text;
alter table public.products drop constraint if exists products_parcel_type_check;
alter table public.products add constraint products_parcel_type_check
  check (parcel_type in ('rain_suit', 'cover', '4p', 'japani', 'rexine', 'ld'));
create unique index if not exists products_parcel_type_key on public.products (parcel_type);

-- First guess from the product names. It can be changed on the Products page.
with guess as (
  select id, is_active, name,
    case
      when name ~* 'rain\s*-?\s*suit' then 'rain_suit'
      when name ~* 'jap+ani' then 'japani'
      when name ~* '\mld\M' then 'ld'
      when name ~* 'rexine?|raxine?' then 'rexine'
      when name ~* '\m4\s*-?\s*p' then '4p'
      when name ~* '^\s*covers?\s*$' then 'cover'
    end as kind
  from public.products
  where parcel_type is null
), pick as (
  select distinct on (kind) id, kind from guess
  where kind is not null
    and not exists (select 1 from public.products p where p.parcel_type = guess.kind)
  order by kind, is_active desc, length(name)
)
update public.products p set parcel_type = pick.kind from pick where p.id = pick.id;

-- Price history: an old order keeps the price of its own day when the price changes.
-- (Created from products so that product_id has the same type as products.id.)
create table if not exists public.product_prices as
  select id as product_id, 0::numeric as price, current_date as effective_from
  from public.products where false;
alter table public.product_prices
  alter column product_id set not null,
  alter column price set not null,
  alter column effective_from set not null;
alter table public.product_prices drop constraint if exists product_prices_pkey;
alter table public.product_prices add constraint product_prices_pkey primary key (product_id, effective_from);
alter table public.product_prices drop constraint if exists product_prices_product_fk;
alter table public.product_prices add constraint product_prices_product_fk
  foreign key (product_id) references public.products(id) on delete cascade;
alter table public.product_prices drop constraint if exists product_prices_price_check;
alter table public.product_prices add constraint product_prices_price_check check (price > 0);

-- Admin only: salesmen cannot read or change these.
alter table public.product_prices enable row level security;
revoke all on public.product_prices from anon, authenticated;
grant select, insert, update, delete on public.product_prices to authenticated, service_role;
drop policy if exists "admin manages prices" on public.product_prices;
create policy "admin manages prices" on public.product_prices
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Starting price for 4P.
insert into public.product_prices (product_id, price, effective_from)
select p.id, 1200, (now() at time zone 'Asia/Karachi')::date from public.products p
where p.parcel_type = '4p'
  and not exists (select 1 from public.product_prices x where x.product_id = p.id);

notify pgrst, 'reload schema';
