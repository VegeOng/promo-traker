-- 各角色各自"最后读过这张订单"的时间，用来判断留言红点该不该消失
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

alter table orders add column if not exists sales_last_read_at timestamptz;
alter table orders add column if not exists finance_last_read_at timestamptz;
alter table orders add column if not exists production_last_read_at timestamptz;
