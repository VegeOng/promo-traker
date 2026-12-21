-- 给 sample_skus 加生产部封锁用的栏位——SKU被封锁后，销售在 order-submit.html 就不能提交含这个SKU的新单
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

alter table sample_skus add column if not exists blocked boolean default false;
alter table sample_skus add column if not exists blocked_reason text;
alter table sample_skus add column if not exists blocked_by text;
alter table sample_skus add column if not exists blocked_at timestamptz;
