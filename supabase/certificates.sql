-- TTM Certificates: two courses (TTM LENS, How to use the terminal), a quiz for each, and a verifiable certificate.
-- Run once in the Supabase SQL editor (safe to run again). Run education.sql and lesson_views.sql first.
--
-- How it works
--   1. Admin tags lessons with a course (Education page -> Manage lessons -> Course) and sets those lessons to Free.
--   2. A member ticks off every lesson in the course (saved to their account), then takes the quiz (pass mark in ttm_courses.pass_pct).
--   3. The server grades the quiz (answers are never sent to the browser), and a pass lets the member type their name and claim the certificate.
--   4. Every certificate has an ID like TTM-LENS-8F3K2Q9X that anyone can check at /cert/?id=... (no sign-in needed).
-- Edit quiz questions in Table editor -> ttm_quiz_q (opts is a JSON list of 4 answers, ans is the number of the right one starting at 0).

alter table public.ttm_lessons add column if not exists course text;
grant select (id, title, descr, category, provider, min_tier, sort, duration, published, created_at, course) on public.ttm_lessons to authenticated;

create table if not exists public.ttm_courses (
  id text primary key,
  title text not null,
  descr text,
  pass_pct int not null default 80,
  sort int not null default 100,
  published boolean not null default true
);
alter table public.ttm_courses enable row level security;
drop policy if exists p_crs_sel on public.ttm_courses;
create policy p_crs_sel on public.ttm_courses for select to authenticated using (published or public.ttm_is_admin());
drop policy if exists p_crs_all on public.ttm_courses;
create policy p_crs_all on public.ttm_courses for all to authenticated using (public.ttm_is_admin()) with check (public.ttm_is_admin());
revoke all on public.ttm_courses from anon, authenticated;
grant select on public.ttm_courses to authenticated;
grant insert, update, delete on public.ttm_courses to authenticated;

create table if not exists public.ttm_quiz_q (
  id bigint generated always as identity primary key,
  course text not null references public.ttm_courses(id) on delete cascade,
  sort int not null default 100,
  q text not null,
  opts jsonb not null,
  ans int not null check (ans between 0 and 5)
);
alter table public.ttm_quiz_q enable row level security;
drop policy if exists p_qq_sel on public.ttm_quiz_q;
create policy p_qq_sel on public.ttm_quiz_q for select to authenticated using (true);
drop policy if exists p_qq_all on public.ttm_quiz_q;
create policy p_qq_all on public.ttm_quiz_q for all to authenticated using (public.ttm_is_admin()) with check (public.ttm_is_admin());
revoke all on public.ttm_quiz_q from anon, authenticated;
grant select (id, course, sort, q, opts) on public.ttm_quiz_q to authenticated;   -- NOT ans: members can never read the answers
grant insert, update, delete on public.ttm_quiz_q to authenticated;

create table if not exists public.ttm_quiz_try (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course text not null references public.ttm_courses(id) on delete cascade,
  score int not null, total int not null, pct int not null, passed boolean not null,
  at timestamptz not null default now()
);
create index if not exists ttm_qt_idx on public.ttm_quiz_try (user_id, course, at desc);
alter table public.ttm_quiz_try enable row level security;
revoke all on public.ttm_quiz_try from anon, authenticated;

create table if not exists public.ttm_certs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course text not null references public.ttm_courses(id) on delete cascade,
  name text not null,
  pct int not null,
  issued_at timestamptz not null default now(),
  unique (user_id, course)
);
alter table public.ttm_certs enable row level security;
revoke all on public.ttm_certs from anon, authenticated;

-- the lessons the signed-in member has ticked off (so progress follows them across devices)
create or replace function public.ttm_my_marks() returns table (lesson_id bigint)
language sql stable security definer set search_path = public as $$
  select m.lesson_id from public.ttm_lesson_marks m where m.user_id = auth.uid()
$$;
grant execute on function public.ttm_my_marks() to authenticated;

-- grade a quiz. Needs every lesson of the course (that the member's plan can open) ticked off first. One try a minute.
create or replace function public.ttm_quiz_submit(p_course text, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c record; need int; got int; tot int; sc int := 0; pc int; ok boolean; last_at timestamptz;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  select * into c from public.ttm_courses where id = p_course and published;
  if not found then return jsonb_build_object('ok', false, 'error', 'nocourse'); end if;
  select count(*) into need from public.ttm_lessons l where l.course = p_course and l.published and public.ttm_tier(l.min_tier) <= public.ttm_my_tier();
  select count(*) into got from public.ttm_lessons l join public.ttm_lesson_marks m on m.lesson_id = l.id and m.user_id = auth.uid()
    where l.course = p_course and l.published and public.ttm_tier(l.min_tier) <= public.ttm_my_tier();
  if need = 0 then return jsonb_build_object('ok', false, 'error', 'nolessons'); end if;
  if got < need then return jsonb_build_object('ok', false, 'error', 'watch', 'need', need, 'got', got); end if;
  select max(at) into last_at from public.ttm_quiz_try where user_id = auth.uid() and course = p_course;
  if last_at is not null and last_at > now() - interval '45 seconds' then return jsonb_build_object('ok', false, 'error', 'wait'); end if;
  select count(*) into tot from public.ttm_quiz_q where course = p_course;
  if tot = 0 then return jsonb_build_object('ok', false, 'error', 'noquiz'); end if;
  select count(*) into sc from public.ttm_quiz_q q where q.course = p_course and (p_answers ->> q.id::text) is not null and (p_answers ->> q.id::text) ~ '^[0-9]+$' and (p_answers ->> q.id::text)::int = q.ans;
  pc := round(sc * 100.0 / tot); ok := pc >= c.pass_pct;
  insert into public.ttm_quiz_try(user_id, course, score, total, pct, passed) values (auth.uid(), p_course, sc, tot, pc, ok);
  return jsonb_build_object('ok', true, 'score', sc, 'total', tot, 'pct', pc, 'passed', ok, 'pass_pct', c.pass_pct);
end $$;
grant execute on function public.ttm_quiz_submit(text, jsonb) to authenticated;

-- claim the certificate after passing. The name is typed once and then fixed on the certificate.
create or replace function public.ttm_cert_claim(p_course text, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); best int; ex record; cid text; tries int := 0;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  select * into ex from public.ttm_certs where user_id = auth.uid() and course = p_course;
  if found then return jsonb_build_object('ok', true, 'id', ex.id, 'name', ex.name, 'pct', ex.pct, 'issued_at', ex.issued_at, 'course', ex.course); end if;
  if char_length(nm) < 2 or char_length(nm) > 60 then return jsonb_build_object('ok', false, 'error', 'name'); end if;
  select max(pct) into best from public.ttm_quiz_try where user_id = auth.uid() and course = p_course and passed;
  if best is null then return jsonb_build_object('ok', false, 'error', 'notpassed'); end if;
  loop
    cid := 'TTM-' || upper(p_course) || '-' || upper(substr(translate(md5(random()::text || clock_timestamp()::text || auth.uid()::text), '01ilo', 'XYZKM'), 1, 8));
    begin
      insert into public.ttm_certs(id, user_id, course, name, pct) values (cid, auth.uid(), p_course, nm, best);
      exit;
    exception when unique_violation then
      tries := tries + 1; if tries > 5 then raise; end if;
      select * into ex from public.ttm_certs where user_id = auth.uid() and course = p_course;
      if found then return jsonb_build_object('ok', true, 'id', ex.id, 'name', ex.name, 'pct', ex.pct, 'issued_at', ex.issued_at, 'course', ex.course); end if;
    end;
  end loop;
  return jsonb_build_object('ok', true, 'id', cid, 'name', nm, 'pct', best, 'issued_at', now(), 'course', p_course);
end $$;
grant execute on function public.ttm_cert_claim(text, text) to authenticated;

create or replace function public.ttm_my_certs() returns table (id text, course text, name text, pct int, issued_at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, c.course, c.name, c.pct, c.issued_at from public.ttm_certs c where c.user_id = auth.uid()
$$;
grant execute on function public.ttm_my_certs() to authenticated;

-- did this member already pass (so a member who passed can claim later without retaking)
create or replace function public.ttm_my_passes() returns table (course text, pct int)
language sql stable security definer set search_path = public as $$
  select t.course, max(t.pct)::int from public.ttm_quiz_try t where t.user_id = auth.uid() and t.passed group by t.course
$$;
grant execute on function public.ttm_my_passes() to authenticated;

-- public check: anyone with a certificate ID can see who earned it, for what and when (no sign-in)
create or replace function public.ttm_cert_verify(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', c.name, 'course', k.title, 'pct', c.pct, 'issued_at', c.issued_at, 'id', c.id)
  from public.ttm_certs c join public.ttm_courses k on k.id = c.course where c.id = upper(btrim(p_id))
$$;
grant execute on function public.ttm_cert_verify(text) to anon, authenticated;

-- admin: how many members passed or hold a certificate
create or replace function public.ttm_cert_stats() returns table (course text, tries bigint, passes bigint, certs bigint)
language sql stable security definer set search_path = public as $$
  select k.id, (select count(*) from public.ttm_quiz_try t where t.course = k.id),
         (select count(distinct t.user_id) from public.ttm_quiz_try t where t.course = k.id and t.passed),
         (select count(*) from public.ttm_certs c where c.course = k.id)
  from public.ttm_courses k where public.ttm_is_admin()
$$;
grant execute on function public.ttm_cert_stats() to authenticated;

-- ---------- the two courses ----------
insert into public.ttm_courses(id, title, descr, pass_pct, sort) values
 ('lens', 'TTM LENS Charting', 'Learn the TTM LENS charts: timeframes, drawing tools and every indicator. Watch the lessons, pass the quiz and earn your TTM certificate.', 80, 1),
 ('terminal', 'Using the TTM Terminal', 'A guided tour of each area of the terminal and how to use it properly. Watch the lessons, pass the quiz and earn your TTM certificate.', 80, 2)
on conflict (id) do nothing;

insert into public.ttm_quiz_q(course, sort, q, opts, ans)
select v.course, v.sort, v.q, v.opts::jsonb, v.ans from (values
 ('lens', 1, 'You switch a chart to the 4h timeframe. What does each candle show?', '["The last four trades", "Four hours of trading", "Four minutes of trading", "Four days of trading"]', 1),
 ('lens', 2, 'On a candle, what does the body show?', '["The volume traded", "The move from the open to the close", "The time the candle opened", "The highest and lowest price"]', 1),
 ('lens', 3, 'Why do traders look at more than one timeframe?', '["Lower timeframes are always more accurate", "Higher timeframes give the trend and context, lower ones help time the entry", "It makes the price move faster", "Only the daily chart is reliable"]', 1),
 ('lens', 4, 'Which drawing tool marks a price level that stays flat across the chart?', '["Text note", "Fibonacci retracement", "Trend line", "Horizontal line"]', 3),
 ('lens', 5, 'What is the main difference between an EMA and an SMA?', '["The EMA only works on daily charts", "The EMA gives more weight to recent candles", "The SMA only uses volume", "There is no difference"]', 1),
 ('lens', 6, 'An RSI reading above 70 is usually read as:', '["The price is about to double", "Volume is too low", "A guaranteed sell signal", "Stretched, overbought momentum that may cool off"]', 3),
 ('lens', 7, 'What does ATR measure?', '["Volatility: the average size of candle ranges", "The time until the next candle", "Trading volume", "Trend direction"]', 0),
 ('lens', 8, 'What does a Volume Profile show?', '["Funding rates", "How much volume traded at each price level", "The number of open trades", "Volume per hour of the day"]', 1),
 ('lens', 9, 'VWAP is:', '["A very wide average percentage", "A volatility warning alert", "A volume-weighted average price", "A weekly chart pattern"]', 2),
 ('lens', 10, 'What are Fibonacci retracement levels used for?', '["Mapping possible pullback areas inside a move", "Setting the timezone", "Measuring volume", "Predicting exact tops"]', 0),
 ('lens', 11, 'A series of higher highs and higher lows describes:', '["A gap", "A downtrend", "A sideways range", "An uptrend"]', 3),
 ('lens', 12, 'How do you change an indicator''s settings in TTM LENS?', '["Restart the terminal", "Use the cog button next to it in the Indicators list", "Settings cannot be changed", "Delete it and add it again"]', 1),
 ('terminal', 1, 'Where would you see the biggest gainers and losers at a glance?', '["Trading Hours", "Reports", "TTM Pills", "Trade Tracker"]', 2),
 ('terminal', 2, 'Which section shows Fear & Greed, funding and open interest together?', '["P&L Calendar", "Token Events", "Market Pulse", "Stablecoins and Dominance"]', 2),
 ('terminal', 3, 'What is the Risk / Reward Tooling for?', '["Reading the news", "Tracking token unlocks", "Booking Zoom sessions", "Sizing a trade by risk %, risk $ or investment, with leverage and liquidation"]', 3),
 ('terminal', 4, 'What does the Trade Tracker & Win Ratio give you?', '["Live whale transfers", "Your open and closed trades, win rate and equity curve", "Bitcoin halving dates", "Options max pain"]', 1),
 ('terminal', 5, 'What does the P&L Calendar show?', '["Daily and monthly profit and loss with a running total", "Exchange holidays only", "The economic calendar", "Moon phases"]', 0),
 ('terminal', 6, 'In the TTM Risk Metric, what do the colours mean?', '["Colours show only volume", "Blue is historically low risk and red is historically high risk", "Green is sell and red is buy", "Blue means high risk"]', 1),
 ('terminal', 7, 'Where do you find the economic calendar and bias history?', '["Pills", "Macro Watch", "Pair Risk", "Whale Moves"]', 1),
 ('terminal', 8, 'What do Liquidation Maps help you see?', '["Tax owed", "Which coins are listed on Coinbase", "Your account balance", "Where leveraged positions could be forced to close"]', 3),
 ('terminal', 9, 'Whale Moves shows:', '["Hyperliquid top traders and the biggest Bitcoin transfers", "Only your own trades", "Only stock earnings", "Chat messages"]', 0),
 ('terminal', 10, 'Max Pain is best described as:', '["A certain price target", "A tendency from options positioning, not a guarantee", "A free signal service", "The price at which TTM sells"]', 1),
 ('terminal', 11, 'Where do you find TTM''s asset reviews and deep dives?', '["Token Events", "Trading Hours", "P&L Calendar", "Reports"]', 3),
 ('terminal', 12, 'What is everything in the terminal for?', '["Replacing a licensed advisor", "Education and research, not financial advice", "Tax filing", "Guaranteed profit signals"]', 1)
) as v(course, sort, q, opts, ans)
where not exists (select 1 from public.ttm_quiz_q x where x.course = v.course);
