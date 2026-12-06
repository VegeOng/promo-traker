-- 两段式审核：财务批准 / 生产部批准 各自独立记录，不会互相覆盖
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

alter table orders add column if not exists finance_approved_by text;
alter table orders add column if not exists finance_approved_at timestamptz;
alter table orders add column if not exists production_approved_by text;
alter table orders add column if not exists production_approved_at timestamptz;
