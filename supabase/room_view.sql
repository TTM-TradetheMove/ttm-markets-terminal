-- Which chat rooms team members (anyone with a tag) see. You set this in Admin: a default for the whole team, and optionally different rooms per person (Members table, Badges column).
-- Run once in the Supabase SQL editor. Safe to run again.
alter table public.ttm_profiles add column if not exists rooms_view text[];   -- empty / null = use the team default (Admin > Team chat rooms)
