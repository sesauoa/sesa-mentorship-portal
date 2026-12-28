-- Phase 1 foundations: whitelist, pairs, anonymous Q&A, events, check-ins.
--
-- Two rules hold this file together:
--   1. Nobody can touch a table unless this file grants it. Supabase opens new
--      tables to the browser by default, so we switch that off first.
--   2. Who asked a question lives in `question_authors`, which no signed-in
--      user can read. Everything else goes through views and functions.

create schema if not exists private;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- ---------------------------------------------------------------- tables

create type public.member_role as enum ('mentee', 'mentor', 'exec');

-- The whitelist. No row here means no access.
create table public.members (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
    check (email = lower(email) and email ~ '^[a-z0-9._-]+@aucklanduni\.ac\.nz$'),
  full_name text not null check (length(trim(full_name)) between 1 and 100),
  -- What other people see, e.g. "Mia K."
  display_name text not null check (length(trim(display_name)) between 1 and 40),
  role public.member_role not null,
  -- May look up who asked a question. Only settable from the Supabase dashboard.
  can_reveal boolean not null default false,
  discord_id text unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.pairs (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.members on delete cascade,
  mentee_id uuid not null unique references public.members on delete cascade,
  discord_channel_id text unique,
  created_at timestamptz not null default now(),
  check (mentor_id <> mentee_id)
);
create index on public.pairs (mentor_id);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 5 and 200),
  body text not null default '' check (length(body) <= 4000),
  topic text not null
    check (topic in ('courses', 'specialisation', 'careers', 'uni-life', 'other')),
  -- Null means anonymous. Only filled when the asker chose to show their name.
  shown_name text,
  claimed_by uuid references public.members on delete set null,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.questions (created_at desc);

-- Kept apart from `questions` so no query on questions can leak it by accident.
create table public.question_authors (
  question_id uuid primary key references public.questions on delete cascade,
  member_id uuid not null references public.members on delete cascade
);
create index on public.question_authors (member_id);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions on delete cascade,
  member_id uuid not null references public.members on delete cascade,
  shown_name text not null,
  body text not null check (length(trim(body)) between 1 and 8000),
  created_at timestamptz not null default now()
);
create index on public.answers (question_id, created_at);

create table public.me_toos (
  question_id uuid not null references public.questions on delete cascade,
  member_id uuid not null references public.members on delete cascade,
  primary key (question_id, member_id)
);

-- Every time an admin looks up an asker, it lands here.
create table public.author_lookups (
  id uuid primary key default gen_random_uuid(),
  -- No cascade: deleting a person or question must not erase the log.
  question_id uuid references public.questions on delete set null,
  admin_id uuid references public.members on delete set null,
  admin_name text not null,
  reason text not null check (length(trim(reason)) between 10 and 500),
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null default '',
  location text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index on public.events (starts_at);

create table public.event_rsvps (
  event_id uuid not null references public.events on delete cascade,
  member_id uuid not null references public.members on delete cascade,
  -- Honour system: people tick this themselves after the event.
  attended boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (event_id, member_id)
);

-- The bot asks each pair "Met up?" once a fortnight and writes the reply here.
create table public.check_ins (
  pair_id uuid not null references public.pairs on delete cascade,
  period_start date not null,
  met boolean not null,
  created_at timestamptz not null default now(),
  primary key (pair_id, period_start)
);

-- --------------------------------------------------------- who is calling?

-- The signed-in person's whitelist row, or nothing. Every rule below uses it.
create function private.current_member()
returns setof public.members
language sql stable security definer set search_path = ''
as $$
  select m.*
  from public.members m
  join auth.users u on lower(u.email) = m.email
  where u.id = auth.uid()
    and u.email_confirmed_at is not null
    and m.active
    -- We only use emailed codes. Supabase still accepts password sign-ups
    -- through its API, so refuse sessions that were started with one.
    and not coalesce(auth.jwt() -> 'amr', '[]'::jsonb) @> '[{"method": "password"}]'
$$;

create function private.member_id() returns uuid
language sql stable security definer set search_path = ''
as $$ select id from private.current_member() $$;

create function private.is_exec() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.current_member() where role = 'exec') $$;

-- ----------------------------------------------------------------- views
-- These run with the owner's rights on purpose, so they can count and compare
-- rows the caller can't read. Never add an author's identity to them.

create view public.question_feed with (security_barrier = true) as
select
  q.id, q.title, q.body, q.topic, q.shown_name, q.created_at,
  (select count(*) from public.answers a where a.question_id = q.id)::int as answer_count,
  (select count(*) from public.me_toos t where t.question_id = q.id)::int as me_too_count,
  exists (select 1 from public.question_authors qa
          where qa.question_id = q.id and qa.member_id = private.member_id()) as is_mine,
  exists (select 1 from public.me_toos t
          where t.question_id = q.id and t.member_id = private.member_id()) as i_said_me_too,
  -- Claims expire by themselves: after 48 hours they simply stop counting.
  coalesce(q.claimed_at > now() - interval '48 hours', false) as is_claimed,
  coalesce(q.claimed_by = private.member_id()
           and q.claimed_at > now() - interval '48 hours', false) as claimed_by_me
from public.questions q
where private.member_id() is not null;

create view public.my_pairs with (security_barrier = true) as
select p.id, p.discord_channel_id, partner.display_name as partner_name, partner.role as partner_role
from public.pairs p
join public.members partner
  on partner.id = case when p.mentor_id = private.member_id() then p.mentee_id else p.mentor_id end
where private.member_id() in (p.mentor_id, p.mentee_id);

-- ------------------------------------------------------------- functions

create function public.post_question(
  p_title text, p_body text, p_topic text, p_anonymous boolean default true
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me public.members;
  new_id uuid;
begin
  select * into me from private.current_member();
  if me.id is null then raise exception 'not a member' using errcode = '42501'; end if;

  insert into public.questions (title, body, topic, shown_name)
  values (
    trim(p_title), trim(coalesce(p_body, '')), p_topic,
    -- Anything other than a clear "no" stays anonymous.
    case when p_anonymous is false then me.display_name end
  )
  returning id into new_id;

  insert into public.question_authors (question_id, member_id) values (new_id, me.id);
  return new_id;
end $$;

-- Returns true if you now have "me too" on, false if you just took it off.
create function public.toggle_me_too(p_question_id uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare me uuid := private.member_id();
begin
  if me is null then raise exception 'not a member' using errcode = '42501'; end if;
  delete from public.me_toos where question_id = p_question_id and member_id = me;
  if found then return false; end if;
  insert into public.me_toos (question_id, member_id) values (p_question_id, me)
  on conflict do nothing;
  return true;
end $$;

-- Returns false if someone else got there first or it's already answered.
create function public.claim_question(p_question_id uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare me public.members;
begin
  select * into me from private.current_member();
  if me.id is null or me.role = 'mentee' then
    raise exception 'mentors only' using errcode = '42501';
  end if;
  update public.questions q
  set claimed_by = me.id, claimed_at = now()
  where q.id = p_question_id
    and (q.claimed_at is null or q.claimed_at <= now() - interval '48 hours')
    and not exists (select 1 from public.answers a where a.question_id = q.id);
  return found;
end $$;

create function public.release_claim(p_question_id uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.questions
  set claimed_by = null, claimed_at = null
  where id = p_question_id and claimed_by = private.member_id();
  return found;
end $$;

create function public.answer_question(p_question_id uuid, p_body text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me public.members;
  new_id uuid;
begin
  select * into me from private.current_member();
  if me.id is null or me.role = 'mentee' then
    raise exception 'mentors only' using errcode = '42501';
  end if;
  insert into public.answers (question_id, member_id, shown_name, body)
  values (p_question_id, me.id, me.display_name, trim(p_body))
  returning id into new_id;
  update public.questions set claimed_by = null, claimed_at = null where id = p_question_id;
  return new_id;
end $$;

-- For safety or abuse only. The log row and the answer come together, so
-- there is no way to look without leaving a trace.
create function public.reveal_question_author(p_question_id uuid, p_reason text)
returns table (full_name text, email text)
language plpgsql security definer set search_path = ''
as $$
declare me public.members;
begin
  select * into me from private.current_member();
  if me.id is null or not me.can_reveal then
    raise exception 'named admins only' using errcode = '42501';
  end if;
  insert into public.author_lookups (question_id, admin_id, admin_name, reason)
  values (p_question_id, me.id, me.full_name, p_reason);
  return query
    select m.full_name, m.email
    from public.question_authors qa
    join public.members m on m.id = qa.member_id
    where qa.question_id = p_question_id;
end $$;

-- Copies the Discord ID from the linked account onto the whitelist row. The ID
-- comes from Supabase's own record, so nobody can claim someone else's.
create function public.sync_discord() returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.members m
  set discord_id = i.provider_id
  from auth.identities i
  where m.id = private.member_id()
    and i.user_id = auth.uid()
    and i.provider = 'discord';
  return found;
end $$;

-- Auth hook: stops Supabase creating accounts (or sending codes) for anyone
-- who isn't on the list. Turned on in config.toml and in the dashboard.
create function public.only_whitelisted_signups(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if exists (
    select 1 from public.members
    where email = lower(event -> 'user' ->> 'email') and active
  ) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'This email is not on the mentorship list.'));
end $$;

-- ---------------------------------------------------------- access rules

alter table public.members enable row level security;
alter table public.pairs enable row level security;
alter table public.questions enable row level security;
alter table public.question_authors enable row level security;
alter table public.answers enable row level security;
alter table public.me_toos enable row level security;
alter table public.author_lookups enable row level security;
alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.check_ins enable row level security;

-- Start from nothing, then open up only what's listed.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.member_id(), private.is_exec() to authenticated;

grant select on public.question_feed, public.my_pairs to authenticated;
grant execute on function
  public.post_question, public.toggle_me_too, public.claim_question,
  public.release_claim, public.answer_question, public.reveal_question_author,
  public.sync_discord
to authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.only_whitelisted_signups to supabase_auth_admin;

-- The Discord bot uses the service role on the server.
grant all on all tables in schema public to service_role;

-- members: see yourself; exec see and manage the list.
-- `email` can't be edited: pointing someone's row at your own address would let
-- you sign in as them and see which questions are theirs.
grant select on public.members to authenticated;
grant insert (email, full_name, display_name, role) on public.members to authenticated;
grant update (full_name, display_name, role, active) on public.members to authenticated;
create policy "read own row or exec" on public.members for select to authenticated
  using (id = (select private.member_id()) or (select private.is_exec()));
create policy "exec add" on public.members for insert to authenticated
  with check ((select private.is_exec()));
create policy "exec edit, except named admins" on public.members for update to authenticated
  using ((select private.is_exec()) and not can_reveal);

grant select, insert, update, delete on public.pairs to authenticated;
create policy "pair or exec read" on public.pairs for select to authenticated
  using ((select private.member_id()) in (mentor_id, mentee_id) or (select private.is_exec()));
create policy "exec add" on public.pairs for insert to authenticated
  with check ((select private.is_exec()));
create policy "exec edit" on public.pairs for update to authenticated
  using ((select private.is_exec()));
create policy "exec remove" on public.pairs for delete to authenticated
  using ((select private.is_exec()));

grant select on public.answers to authenticated;
create policy "members read" on public.answers for select to authenticated
  using ((select private.member_id()) is not null);

grant select on public.author_lookups to authenticated;
create policy "exec read the log" on public.author_lookups for select to authenticated
  using ((select private.is_exec()));

grant select, insert, update, delete on public.events to authenticated;
create policy "members read" on public.events for select to authenticated
  using ((select private.member_id()) is not null);
create policy "exec add" on public.events for insert to authenticated
  with check ((select private.is_exec()));
create policy "exec edit" on public.events for update to authenticated
  using ((select private.is_exec()));
create policy "exec remove" on public.events for delete to authenticated
  using ((select private.is_exec()));

grant select, insert, delete on public.event_rsvps to authenticated;
grant update (attended) on public.event_rsvps to authenticated;
create policy "own or exec read" on public.event_rsvps for select to authenticated
  using (member_id = (select private.member_id()) or (select private.is_exec()));
create policy "own add" on public.event_rsvps for insert to authenticated
  with check (member_id = (select private.member_id()));
create policy "own edit" on public.event_rsvps for update to authenticated
  using (member_id = (select private.member_id()));
create policy "own remove" on public.event_rsvps for delete to authenticated
  using (member_id = (select private.member_id()));

grant select on public.check_ins to authenticated;
create policy "pair or exec read" on public.check_ins for select to authenticated
  using (exists (select 1 from public.pairs p where p.id = pair_id));

-- questions, question_authors and me_toos have no policies and no grants:
-- the views and functions above are the only way in.
