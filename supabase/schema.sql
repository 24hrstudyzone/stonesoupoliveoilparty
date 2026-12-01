-- Stone Soup: Hot Pot Night & Olive Oil Bottling Party
-- Database schema for Supabase (Postgres).
--
-- Run this whole file once in the Supabase dashboard: SQL Editor > New query >
-- paste > Run. Then run seed.sql, then storage.sql. It is safe to re-run this
-- file: it uses "if not exists" / "create or replace" throughout.
--
-- Security model
--   * Everyone (signed out guests, role "anon") can READ the tables.
--   * Guests can WRITE only by calling claim_ingredients(), which creates the
--     player and claims every chosen ingredient in one transaction.
--   * Only a signed-in user whose email is listed in public.admins can
--     insert, update or delete anything directly (row level security).

-- ---------------------------------------------------------------- tables

create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 30),
  message     text check (message is null or char_length(message) <= 140),
  created_at  timestamptz not null default now()
);
-- Names are unique ignoring case and surrounding spaces ("Ana" = " ana ").
create unique index if not exists players_name_key on public.players (lower(btrim(name)));

create table if not exists public.ingredients (
  id          text primary key,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  category    text not null default 'Other',
  icon        text,
  sort_order  integer not null default 0,
  claimed_by  uuid references public.players(id) on delete set null,
  claimed_at  timestamptz,
  is_active   boolean not null default true
);
create index if not exists ingredients_claimed_by_idx on public.ingredients (claimed_by);

create table if not exists public.story_pages (
  page_number         integer primary key,
  text                text not null default '',
  illustration_url    text,
  illustration_notes  text
);

create table if not exists public.event_settings (
  id          integer primary key default 1 check (id = 1),  -- single row
  title       text not null default 'Stone Soup',
  subtitle    text,
  date        date,
  time        time,
  location    text,
  notes       text,
  host_stone  text
);

-- Who counts as the host. Add your own email here (see README).
create table if not exists public.admins (
  email text primary key
);

-- ---------------------------------------------------------------- helpers

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  ) and coalesce(auth.jwt() ->> 'role', '') = 'authenticated';
$$;

-- ---------------------------------------------------------------- the claim

-- Creates a player and claims all chosen ingredients atomically.
-- Returns JSON:
--   {"ok": true,  "player_id": "...", "name": "..."}
--   {"ok": false, "error": "taken", "taken": [{"id","name","taken_by"}]}
--   {"ok": false, "error": "name_taken" | "bad_name" | "message_too_long"
--                       | "pick_one" | "full"}
-- If anything fails, nothing is saved.
create or replace function public.claim_ingredients(
  p_name text,
  p_message text,
  p_ingredient_ids text[]
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_name   text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_msg    text := nullif(btrim(coalesce(p_message, '')), '');
  v_ids    text[];
  v_player uuid;
  v_taken  jsonb;
begin
  select coalesce(array_agg(distinct x), '{}') into v_ids
  from unnest(coalesce(p_ingredient_ids, '{}'::text[])) as x
  where x is not null;

  if char_length(v_name) < 1 or char_length(v_name) > 30 then
    return jsonb_build_object('ok', false, 'error', 'bad_name');
  end if;
  if v_msg is not null and char_length(v_msg) > 140 then
    return jsonb_build_object('ok', false, 'error', 'message_too_long');
  end if;

  -- One claim at a time. At party scale this costs nothing and makes every
  -- check below (name, "is anything left?", "is this item free?") exact even
  -- when two guests press the button in the same instant.
  perform pg_advisory_xact_lock(hashtext('stone_soup_claim'));

  if (select count(*) from public.players) >= 200 then
    return jsonb_build_object('ok', false, 'error', 'full');
  end if;

  if exists (select 1 from public.players where lower(btrim(name)) = lower(v_name)) then
    return jsonb_build_object('ok', false, 'error', 'name_taken');
  end if;

  if cardinality(v_ids) = 0 then
    -- "Just me!" is only allowed when every active ingredient is taken.
    if exists (select 1 from public.ingredients where is_active and claimed_by is null) then
      return jsonb_build_object('ok', false, 'error', 'pick_one');
    end if;
  else
    -- Lock the chosen rows (also guards against an admin edit in flight).
    perform 1 from public.ingredients where id = any(v_ids) order by id for update;

    select jsonb_agg(jsonb_build_object(
             'id', req.id,
             'name', i.name,
             'taken_by', p.name))
      into v_taken
    from unnest(v_ids) as req(id)
    left join public.ingredients i on i.id = req.id
    left join public.players p on p.id = i.claimed_by
    where i.id is null or not i.is_active or i.claimed_by is not null;

    if v_taken is not null then
      return jsonb_build_object('ok', false, 'error', 'taken', 'taken', v_taken);
    end if;
  end if;

  insert into public.players (name, message)
  values (v_name, v_msg)
  returning id into v_player;

  if cardinality(v_ids) > 0 then
    update public.ingredients
       set claimed_by = v_player, claimed_at = now()
     where id = any(v_ids);
  end if;

  return jsonb_build_object('ok', true, 'player_id', v_player, 'name', v_name);
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'name_taken');
end;
$$;

-- ---------------------------------------------------------------- admin helpers

-- Clears every player and frees every ingredient. Admin only.
create or replace function public.admin_reset_all()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the host can reset the village.' using errcode = '42501';
  end if;
  update public.ingredients set claimed_by = null, claimed_at = null where claimed_by is not null;
  delete from public.players where id is not null;
end;
$$;

-- Sets exactly which ingredients a player has (frees the ones not listed).
-- Admin only. Lets the host override "first come, first served".
create or replace function public.admin_set_player_ingredients(p_player uuid, p_ingredient_ids text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the host can change claims.' using errcode = '42501';
  end if;
  update public.ingredients set claimed_by = null, claimed_at = null
   where claimed_by = p_player and not (id = any(coalesce(p_ingredient_ids, '{}')));
  update public.ingredients set claimed_by = p_player, claimed_at = now()
   where id = any(coalesce(p_ingredient_ids, '{}')) and claimed_by is distinct from p_player;
end;
$$;

-- ---------------------------------------------------------------- permissions

alter table public.players        enable row level security;
alter table public.ingredients    enable row level security;
alter table public.story_pages    enable row level security;
alter table public.event_settings enable row level security;
alter table public.admins         enable row level security;

-- Needed when the project was created with "Grant API access to new tables
-- automatically" switched off. Harmless if it was already granted.
grant usage on schema public to anon, authenticated;

-- Guests may never write directly; belt and braces on top of RLS.
revoke insert, update, delete, truncate on public.players, public.ingredients,
  public.story_pages, public.event_settings, public.admins from anon;
revoke all on public.admins from anon, authenticated;
grant select on public.players, public.ingredients, public.story_pages, public.event_settings
  to anon, authenticated;
grant insert, update, delete on public.players, public.ingredients, public.story_pages,
  public.event_settings to authenticated;  -- still limited to the host by the policies below

drop policy if exists "public read" on public.players;
drop policy if exists "public read" on public.ingredients;
drop policy if exists "public read" on public.story_pages;
drop policy if exists "public read" on public.event_settings;
create policy "public read" on public.players        for select using (true);
create policy "public read" on public.ingredients    for select using (true);
create policy "public read" on public.story_pages    for select using (true);
create policy "public read" on public.event_settings for select using (true);

drop policy if exists "host writes" on public.players;
drop policy if exists "host writes" on public.ingredients;
drop policy if exists "host writes" on public.story_pages;
drop policy if exists "host writes" on public.event_settings;
create policy "host writes" on public.players        for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "host writes" on public.ingredients    for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "host writes" on public.story_pages    for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "host writes" on public.event_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- public.admins has RLS on and no policies: nobody reads or edits it through
-- the API. Manage it from the SQL Editor only.

revoke all on function public.claim_ingredients(text, text, text[]) from public;
revoke all on function public.admin_reset_all() from public;
revoke all on function public.admin_set_player_ingredients(uuid, text[]) from public;
revoke all on function public.is_admin() from public;
revoke execute on function public.admin_reset_all() from anon;
revoke execute on function public.admin_set_player_ingredients(uuid, text[]) from anon;
grant execute on function public.claim_ingredients(text, text, text[]) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.admin_reset_all() to authenticated;
grant execute on function public.admin_set_player_ingredients(uuid, text[]) to authenticated;
