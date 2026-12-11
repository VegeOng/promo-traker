-- 给 sample_skus 加一个「每箱件数」栏位，用来把 Bulk Submit 表格里的件数(qty)换算成箱数(CTN)显示
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

alter table sample_skus add column if not exists units_per_carton numeric;
