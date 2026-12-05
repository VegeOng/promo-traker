-- 给 sample_skus 加一个「正式品名/口味」栏位，给 AI 读 PO 配对用
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

alter table sample_skus add column if not exists description text;
