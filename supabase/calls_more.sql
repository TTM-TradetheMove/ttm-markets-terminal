-- More targets and add-to-position for Lev Calls, Coin-M Calls and LT Calls (Holds). Run once in the Supabase SQL editor.

-- Lev Calls / Coin-M: update types now include targets 4 to 6 and add-ons.
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.ttm_lev_updates'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%kind%' loop
    execute format('alter table public.ttm_lev_updates drop constraint %I', c);
  end loop;
end $$;
alter table public.ttm_lev_updates add constraint ttm_lev_updates_kind_check
  check (kind in ('tp1','tp2','tp3','tp4','tp5','tp6','note','sl','closed','add'));

-- LT Calls (Holds): two more targets, and add-on entries in the update log.
alter table public.ttm_holds add column if not exists t4 numeric;
alter table public.ttm_holds add column if not exists t5 numeric;
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.ttm_hold_updates'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%kind%' loop
    execute format('alter table public.ttm_hold_updates drop constraint %I', c);
  end loop;
end $$;
alter table public.ttm_hold_updates add constraint ttm_hold_updates_kind_check
  check (kind in ('call','note','status','levels','add'));
