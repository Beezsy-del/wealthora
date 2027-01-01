-- Only trusted local imports. Each sale represents a working unit in India.
create table if not exists sales (
  source_id text primary key, kind text not null, brand text not null, model text not null,
  age_months integer not null check(age_months between 0 and 180),
  inr real not null check(inr > 0 and inr < 1000000), observed_on text not null
);
create index if not exists comparable on sales(kind,brand,model,observed_on,age_months);
create table if not exists rates (
  metal text not null check(metal in ('gold','copper','lithium','aluminium')),
  inr_gram real not null check(inr_gram > 0 and inr_gram < 100000),
  source text not null, observed_on text not null, primary key(metal,observed_on)
);

-- The current index and immutable observations are separate so expired
-- records and repeat snapshots never count as extra buyers.
create table if not exists price_index (
  feed text not null, identity text not null, checked integer not null,
  payload text not null, embedding blob not null, primary key(feed,identity)
);
create table if not exists price_history (
  feed text not null, identity text not null, checked integer not null,
  payload text not null, primary key(feed,identity,checked)
);
create table if not exists refresh_log (
  feed text primary key, attempted integer not null, status text not null
);
