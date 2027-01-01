-- Replace WRITE_DIGEST with the SHA-256 digest of a new random publishing token before applying.
create extension if not exists vector with schema extensions;
create schema if not exists private;
create table public.market_prices(
  id bigint generated always as identity primary key,
  feed text not null,
  checked bigint not null,
  payload jsonb not null check (jsonb_typeof(payload)='object' and payload->>'url' like 'https://%'),
  embedding extensions.vector(384) not null
);
alter table public.market_prices enable row level security;
revoke all on public.market_prices from public, anon, authenticated;
grant select on public.market_prices to anon, authenticated;
create policy public_feed_read on public.market_prices for select to anon, authenticated using (true);
create index recent_feed on public.market_prices(feed,checked);
create function private.publish_market(items jsonb) returns int
language plpgsql security definer set search_path='' as $$
declare count_added int;
begin
  if sha256(convert_to(coalesce(current_setting('request.headers',true)::jsonb->>'x-market-write',''),'UTF8')) <> decode('WRITE_DIGEST','hex') then
    raise insufficient_privilege;
  end if;
  if jsonb_array_length(items) not between 1 and 3000 then raise exception 'invalid length'; end if;
  perform pg_advisory_xact_lock(492312);
  delete from public.market_prices p where p.checked < extract(epoch from now()-interval '7 days')*1000
    or exists(select 1 from jsonb_array_elements(items) a where a->>'feed'=p.feed and (a->>'checked')::bigint>=p.checked);
  insert into public.market_prices(feed,checked,payload,embedding)
    select a->>'feed',(a->>'checked')::bigint,a->'payload',(a->>'embedding')::extensions.vector
    from jsonb_array_elements(items) a
    where not exists(select 1 from public.market_prices p where p.feed=a->>'feed');
  get diagnostics count_added = row_count;
  return count_added;
end;
$$;
revoke all on function private.publish_market(jsonb) from public, authenticated;
grant usage on schema private to anon;
grant execute on function private.publish_market(jsonb) to anon;
create function public.publish_market(items jsonb) returns int
language sql security invoker set search_path='' as $$ select private.publish_market(items) $$;
revoke all on function public.publish_market(jsonb) from public, authenticated;
grant execute on function public.publish_market(jsonb) to anon;
