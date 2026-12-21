-- 给 customers 加 Finance 封锁客户用的栏位——客户被封锁后，销售在 order-submit.html 就不能再提交新单
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

alter table customers add column if not exists blocked boolean default false;
alter table customers add column if not exists blocked_reason text;
alter table customers add column if not exists blocked_by text;
alter table customers add column if not exists blocked_at timestamptz;
