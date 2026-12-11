-- TTM Education: which LENS lessons are free, Premium or Pro, and which lessons count towards the certificate.
-- Run once in the Supabase SQL editor (after certificates.sql and lens_lessons.sql). Safe to run again.
-- Free members see the Premium and Pro lessons locked, with an upgrade button. The certificate needs only the "core" lessons
-- (all free), so every member can earn it, and nobody has to watch every video.

alter table public.ttm_lessons add column if not exists core boolean not null default false;
grant select (core) on public.ttm_lessons to authenticated;

update public.ttm_lessons set min_tier = 'free' where course = 'lens';
update public.ttm_lessons set min_tier = 'premium' where course = 'lens' and src in ('LENS_ind_ttmema', 'LENS_ind_obp', 'LENS_ind_btcd', 'LENS_ind_stabsh', 'LENS_ind_stab', 'LENS_ind_smo', 'LENS_ind_rsic', 'LENS_ind_fomo', 'LENS_ind_pvsra', 'LENS_ind_ms', 'LENS_ind_fvg', 'LENS_ind_ob', 'LENS_ind_sd', 'LENS_ind_kl', 'LENS_ind_sess', 'LENS_ind_mon', 'LENS_ind_wkh', 'LENS_ind_wknd', 'LENS_ind_cme', 'LENS_ind_oi', 'LENS_ind_fund', 'LENS_ind_ls', 'LENS_ind_cvd', 'LENS_ind_dlt', 'LENS_alerts', 'LENS_replay', 'LENS_compare', 'LENS_Chapter_3_quieter_music', 'LENS_Chapter_4_quieter_music', 'LENS_Chapter_5_quieter_music');
update public.ttm_lessons set min_tier = 'pro' where course = 'lens' and src in ('LENS_call_panels', 'LENS_ind_moon', 'LENS_ind_eclipse', 'LENS_ind_benner', 'LENS_ind_dash');
update public.ttm_lessons set core = (src in ('LENS_start_here', 'LENS_Chapter_1_quieter_music', 'LENS_L1_Timeframes', 'LENS_L2_Basic_tools', 'LENS_Chapter_2_quieter_music', 'LENS_candles_display', 'LENS_layout_multi', 'LENS_favourites', 'LENS_ind_ema', 'LENS_ind_rsi', 'LENS_ind_macd', 'LENS_ind_bb', 'LENS_ind_vp', 'LENS_ind_sr')) where course = 'lens';

-- the quiz opens once every core lesson is watched (or, for a course with no core lessons, every lesson the member's plan can open)
create or replace function public.ttm_quiz_submit(p_course text, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c record; need int; got int; tot int; sc int := 0; pc int; ok boolean; last_at timestamptz; hascore boolean;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  select * into c from public.ttm_courses where id = p_course and published;
  if not found then return jsonb_build_object('ok', false, 'error', 'nocourse'); end if;
  select exists(select 1 from public.ttm_lessons l where l.course = p_course and l.published and l.core) into hascore;
  select count(*) into need from public.ttm_lessons l where l.course = p_course and l.published
    and (case when hascore then l.core else public.ttm_tier(l.min_tier) <= public.ttm_my_tier() end);
  select count(*) into got from public.ttm_lessons l join public.ttm_lesson_marks m on m.lesson_id = l.id and m.user_id = auth.uid()
    where l.course = p_course and l.published and (case when hascore then l.core else public.ttm_tier(l.min_tier) <= public.ttm_my_tier() end);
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
