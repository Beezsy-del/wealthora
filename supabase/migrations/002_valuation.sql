-- Retain daily observations without seller names, URLs, notes or embeddings.
create table private.market_history (
  observed_on date not null,
  listing bytea not null,
  checked bigint not null,
  source text not null, kind text not null, brand text not null,
  model text not null, spec text not null, inr numeric not null check(inr > 0),
  primary key (listing,observed_on)
);
create index market_history_product on private.market_history(kind,brand,model,spec,observed_on desc);
create table private.asking_models (
  version text primary key, trained_at timestamptz not null default now(),
  report jsonb not null check(jsonb_typeof(report->'estimates')='array' and report->>'target'='asking INR')
);
-- Separate verified transactions from published asks. Admin-only, no contact fields.
create table private.verified_sales (
  receipt_digest bytea primary key check(octet_length(receipt_digest)=32),
  sold_on date not null, kind text not null, brand text not null,
  model text not null, spec text not null, age_months int check(age_months between 0 and 180),
  grade text not null check(grade in ('clean','minor','major')),
  inr int not null check(inr between 1 and 999999)
);
alter table private.market_history enable row level security;
alter table private.asking_models enable row level security;
alter table private.verified_sales enable row level security;
revoke all on private.market_history,private.asking_models,private.verified_sales from public,anon,authenticated;

create function private.record_ask(ts bigint, item jsonb) returns void
language sql set search_path='' as $$
  insert into private.market_history
  select (to_timestamp(ts/1000.0) at time zone 'Asia/Kolkata')::date,
    sha256(convert_to(substring(item->>'url' from '-iid-([0-9]+)$'),'UTF8')),
    ts, item->>'source', item->>'kind', coalesce(item->>'brand',''),
    coalesce(item->>'tech',item->>'model'), coalesce(item->>'spec',item->>'storage',''),
    (item->>'low')::numeric
  where item->>'source'='OLX India' and item->>'type'='ask' and item->>'unit'='unit'
    and item->>'url' ~ '^https://www[.]olx[.]in/item/[-_a-zA-Z0-9]+-iid-[0-9]+$'
    and coalesce(item->>'tech',item->>'model') is not null and item->>'kind' is not null
    and item->>'low' ~ '^[1-9][0-9]{0,5}$' and item->>'low'=item->>'high'
  on conflict(listing,observed_on) do update set checked=excluded.checked,
    kind=excluded.kind,brand=excluded.brand,model=excluded.model,spec=excluded.spec,inr=excluded.inr
  where excluded.checked > private.market_history.checked;
$$;
create function private.capture_ask() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform private.record_ask(new.checked,new.payload);
  return new;
end;
$$;
revoke all on function private.capture_ask(),private.record_ask(bigint,jsonb) from public,anon,authenticated;
create trigger market_history_insert after insert or update on public.market_prices
  for each row when (new.payload->>'type'='ask') execute function private.capture_ask();
do $$begin
  perform private.record_ask(checked,payload) from public.market_prices;
end$$;
