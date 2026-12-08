-- Extra margin on Lev calls: when TTM adds margin to a call and a member copies it into a paper account with the extra margin included,
-- the paper trade records how much of its margin is the extra part, so the liquidation price moves out the way it does on an exchange.
-- Safe to run more than once.
alter table public.ttm_paper_trades add column if not exists xm numeric not null default 0;
