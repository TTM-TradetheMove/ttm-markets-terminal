-- TTM lesson views: which members open and watch each Education video, and for how long.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. (Run education.sql first.)
-- Only signed-in members are logged (a lesson needs sign-in anyway). Only admins can read it.
-- "Minutes" = time the lesson window was open on a visible tab (we cannot see inside the YouTube player).

create table if not exists public.ttm_lesson_views (
  id         bigint generated always as identity primary key,
  lesson_id  bigint not null references public.ttm_lessons(id) on delete cascade,
  user_id    uuid   not null references auth.users(id) on delete cascade,
  opened_at  timestamptz not null default now(),
  last_ping  timestamptz not null default now(),
  secs       int    not null default 0
);
create index if not exists ttm_lv_lesson_idx on public.ttm_lesson_views (lesson_id, opened_at desc);
create index if not exists ttm_lv_user_idx   on public.ttm_lesson_views (user_id, opened_at desc);
create table if not exists public.ttm_lesson_marks (
  lesson_id bigint not null references public.ttm_lessons(id) on delete cascade,
  user_id   uuid   not null references auth.users(id) on delete cascade,
  marked_at timestamptz not null default now(),
  primary key (lesson_id, user_id)
);
alter table public.ttm_lesson_views enable row level security;
alter table public.ttm_lesson_marks enable row level security;
-- no direct table access: everything goes through the functions below
revoke all on public.ttm_lesson_views from anon, authenticated;
revoke all on public.ttm_lesson_marks from anon, authenticated;

-- a member opens a lesson they are allowed to watch -> returns the view id
create or replace function public.ttm_lesson_open(p_id bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  if auth.uid() is null then return null; end if;
  if not exists (select 1 from public.ttm_lessons l where l.id = p_id and (l.published or public.ttm_is_admin()) and public.ttm_my_tier() >= public.ttm_tier(l.min_tier)) then return null; end if;
  insert into public.ttm_lesson_views(lesson_id, user_id) values (p_id, auth.uid()) returning id into v;
  return v;
end $$;
grant execute on function public.ttm_lesson_open(bigint) to authenticated;

-- heartbeat while the lesson window is open
create or replace function public.ttm_lesson_ping(p_view bigint, p_secs int) returns void
language sql security definer set search_path = public as $$
  update public.ttm_lesson_views set secs = least(greatest(p_secs, secs), 21600), last_ping = now()
  where id = p_view and user_id = auth.uid()
$$;
grant execute on function public.ttm_lesson_ping(bigint, int) to authenticated;

-- "Mark as watched" saved to the account (so it follows the member across devices)
create or replace function public.ttm_lesson_mark(p_id bigint, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if p_on then insert into public.ttm_lesson_marks(lesson_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
  else delete from public.ttm_lesson_marks where lesson_id = p_id and user_id = auth.uid(); end if;
end $$;
grant execute on function public.ttm_lesson_mark(bigint, boolean) to authenticated;

-- admin report: one row per lesson and member
create or replace function public.ttm_lesson_stats() returns table (
  lesson_id bigint, title text, user_id uuid, email text, handle text, opens bigint, secs bigint, first_at timestamptz, last_at timestamptz, marked boolean
) language sql stable security definer set search_path = public as $$
  select v.lesson_id, l.title, v.user_id, p.email, p.tg_handle, count(*)::bigint, coalesce(sum(v.secs), 0)::bigint, min(v.opened_at), max(v.opened_at),
         exists (select 1 from public.ttm_lesson_marks m where m.lesson_id = v.lesson_id and m.user_id = v.user_id)
  from public.ttm_lesson_views v
  join public.ttm_lessons l on l.id = v.lesson_id
  left join public.ttm_profiles p on p.id = v.user_id
  where public.ttm_is_admin()
  group by v.lesson_id, l.title, v.user_id, p.email, p.tg_handle
  order by max(v.opened_at) desc
$$;
grant execute on function public.ttm_lesson_stats() to authenticated;
-- members who only ticked "Mark as watched" without opening are shown too
create or replace function public.ttm_lesson_marks_all() returns table (lesson_id bigint, user_id uuid)
language sql stable security definer set search_path = public as $$
  select m.lesson_id, m.user_id from public.ttm_lesson_marks m where public.ttm_is_admin()
$$;
grant execute on function public.ttm_lesson_marks_all() to authenticated;
