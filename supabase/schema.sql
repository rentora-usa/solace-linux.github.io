-- Solace OS website backend (Supabase / Postgres)
-- Run once: Supabase dashboard → SQL Editor → New query → paste this file → Run.
-- Safe to re-run: every object is created with "if not exists" or replaced.
--
-- What it creates
--   profiles          one row per signed-in user (username, display name, role)
--   posts             community blog posts (draft → pending → published | rejected)
--   comments          comments on published posts
--   support_tickets   support requests (signed in or anonymous with email)
--   ticket_replies    conversation on a ticket between the user and staff
--   help_feedback     "Was this helpful?" votes from the help center
--
-- Roles: 'member' (default), 'moderator', 'admin'. Moderators and admins are "staff":
-- they approve posts and answer tickets. Make yourself admin after you first sign in:
--   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOU@example.com');

-- ───────────────────────────────────────────────────────────── profiles
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text check (char_length(display_name) <= 60),
  role         text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  created_at   timestamptz not null default now()
);

-- New auth user → profile row (runs as owner, so it bypasses RLS safely).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'user_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Is the current user staff? security definer so policies can call it without recursion.
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('moderator', 'admin'));
$$;

alter table public.profiles enable row level security;

drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public" on public.profiles for select using (true);

drop policy if exists "users edit own profile" on public.profiles;
create policy "users edit own profile" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- Members may change only their name fields, never their role.
revoke update on public.profiles from anon, authenticated;
grant update (username, display_name) on public.profiles to authenticated;

-- ───────────────────────────────────────────────────────────── posts
create table if not exists public.posts (
  id           uuid primary key default gen_random_uuid(),
  author_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  slug         text not null unique check (slug ~ '^[a-z0-9-]{3,90}$'),
  title        text not null check (char_length(title) between 3 and 140),
  summary      text not null default '' check (char_length(summary) <= 300),
  body         text not null check (char_length(body) between 1 and 40000),
  tags         text[] not null default '{}' check (cardinality(tags) <= 5),
  status       text not null default 'pending' check (status in ('draft', 'pending', 'published', 'rejected')),
  review_note  text check (char_length(review_note) <= 500),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists posts_status_published_idx on public.posts (status, published_at desc);

-- Keep timestamps honest, and stop non-staff from publishing or editing review notes.
create or replace function public.posts_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if not public.is_staff() then
    if new.status not in ('draft', 'pending') then
      raise exception 'Only staff can publish or reject posts';
    end if;
    new.review_note := case when tg_op = 'UPDATE' then old.review_note else null end;
    new.published_at := null;
  end if;
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    new.published_at := now();
  end if;
  if tg_op = 'UPDATE' then
    new.author_id := old.author_id;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

drop trigger if exists posts_guard on public.posts;
create trigger posts_guard before insert or update on public.posts
  for each row execute function public.posts_guard();

alter table public.posts enable row level security;

drop policy if exists "read published, own, or staff" on public.posts;
create policy "read published, own, or staff" on public.posts for select
  using (status = 'published' or author_id = auth.uid() or public.is_staff());

drop policy if exists "members write own posts" on public.posts;
create policy "members write own posts" on public.posts for insert to authenticated
  with check (author_id = auth.uid());

drop policy if exists "authors and staff edit" on public.posts;
create policy "authors and staff edit" on public.posts for update to authenticated
  using (author_id = auth.uid() or public.is_staff())
  with check (author_id = auth.uid() or public.is_staff());

drop policy if exists "authors and staff delete" on public.posts;
create policy "authors and staff delete" on public.posts for delete to authenticated
  using (author_id = auth.uid() or public.is_staff());

-- ───────────────────────────────────────────────────────────── comments
create table if not exists public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  author_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

alter table public.comments enable row level security;

drop policy if exists "comments on visible posts" on public.comments;
create policy "comments on visible posts" on public.comments for select
  using (exists (select 1 from public.posts p where p.id = post_id and p.status = 'published'));

drop policy if exists "members comment on published posts" on public.comments;
create policy "members comment on published posts" on public.comments for insert to authenticated
  with check (author_id = auth.uid()
              and exists (select 1 from public.posts p where p.id = post_id and p.status = 'published'));

drop policy if exists "authors and staff delete comments" on public.comments;
create policy "authors and staff delete comments" on public.comments for delete to authenticated
  using (author_id = auth.uid() or public.is_staff());

-- ───────────────────────────────────────────────────────────── support tickets
create table if not exists public.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid default auth.uid() references public.profiles (id) on delete set null,
  email       text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name        text check (char_length(name) <= 80),
  category    text not null check (category in ('install', 'updates', 'hardware', 'desktop', 'apps', 'website', 'other')),
  subject     text not null check (char_length(subject) between 3 and 140),
  body        text not null check (char_length(body) between 10 and 8000),
  system_info text check (char_length(system_info) <= 4000),
  status      text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- anonymous tickets must leave an email so staff can answer
  constraint ticket_contactable check (user_id is not null or email is not null)
);
create index if not exists tickets_user_idx on public.support_tickets (user_id, created_at desc);
create index if not exists tickets_status_idx on public.support_tickets (status, created_at desc);

create or replace function public.tickets_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.status := 'open';
    new.user_id := auth.uid(); -- never trust a client-supplied user id
  end if;
  return new;
end $$;

drop trigger if exists tickets_guard on public.support_tickets;
create trigger tickets_guard before insert or update on public.support_tickets
  for each row execute function public.tickets_guard();

alter table public.support_tickets enable row level security;

drop policy if exists "anyone can open a ticket" on public.support_tickets;
create policy "anyone can open a ticket" on public.support_tickets for insert to anon, authenticated
  with check (true);

drop policy if exists "owners and staff read tickets" on public.support_tickets;
create policy "owners and staff read tickets" on public.support_tickets for select
  using ((user_id is not null and user_id = auth.uid()) or public.is_staff());

drop policy if exists "staff update tickets" on public.support_tickets;
create policy "staff update tickets" on public.support_tickets for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- ───────────────────────────────────────────────────────────── ticket replies
create table if not exists public.ticket_replies (
  id         uuid primary key default gen_random_uuid(),
  ticket_id  uuid not null references public.support_tickets (id) on delete cascade,
  author_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  is_staff   boolean not null default false,
  body       text not null check (char_length(body) between 1 and 8000),
  created_at timestamptz not null default now()
);
create index if not exists replies_ticket_idx on public.ticket_replies (ticket_id, created_at);

create or replace function public.replies_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.author_id := auth.uid();
  new.is_staff := public.is_staff();
  -- a user replying re-opens a resolved ticket; a staff reply marks it in progress
  update public.support_tickets
     set status = case when new.is_staff then (case when status = 'open' then 'in_progress' else status end) else 'open' end,
         updated_at = now()
   where id = new.ticket_id;
  return new;
end $$;

drop trigger if exists replies_guard on public.ticket_replies;
create trigger replies_guard before insert on public.ticket_replies
  for each row execute function public.replies_guard();

alter table public.ticket_replies enable row level security;

drop policy if exists "ticket parties read replies" on public.ticket_replies;
create policy "ticket parties read replies" on public.ticket_replies for select
  using (public.is_staff() or exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid()));

drop policy if exists "ticket parties reply" on public.ticket_replies;
create policy "ticket parties reply" on public.ticket_replies for insert to authenticated
  with check (public.is_staff() or exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid()));

-- ───────────────────────────────────────────────────────────── help feedback
create table if not exists public.help_feedback (
  id         bigint generated always as identity primary key,
  article    text not null check (article ~ '^[a-z0-9-]{1,80}$'),
  helpful    boolean not null,
  comment    text check (char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);

alter table public.help_feedback enable row level security;

drop policy if exists "anyone can leave feedback" on public.help_feedback;
create policy "anyone can leave feedback" on public.help_feedback for insert to anon, authenticated
  with check (true);

drop policy if exists "staff read feedback" on public.help_feedback;
create policy "staff read feedback" on public.help_feedback for select using (public.is_staff());

-- ───────────────────────────────────────────────────────────── grants
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.posts, public.comments to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;
grant insert, delete on public.comments to authenticated;
grant insert on public.support_tickets, public.help_feedback to anon, authenticated;
grant select, update on public.support_tickets to authenticated;
grant select, insert on public.ticket_replies to authenticated;
grant select on public.help_feedback to authenticated;
