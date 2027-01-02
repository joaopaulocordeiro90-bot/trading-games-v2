-- Service-only data. Clients reach the referee over HTTPS, never these tables.
create table public.tg_v5_rooms (
  id uuid primary key, rev bigint not null check (rev>0),
  summary jsonb not null, payload jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.tg_v5_rooms enable row level security;
revoke all on public.tg_v5_rooms from public, anon, authenticated;
grant select,insert,update on public.tg_v5_rooms to service_role;
create table public.tg_v5_admin (
  singleton boolean primary key default true check (singleton),
  digest text not null check(length(digest)=64)
);
alter table public.tg_v5_admin enable row level security;
revoke all on public.tg_v5_admin from public,anon,authenticated;
grant select on public.tg_v5_admin to service_role;
