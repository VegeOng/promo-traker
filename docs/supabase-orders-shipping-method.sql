-- 出货信息加「运输方式」栏位
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

alter table orders add column if not exists shipping_method text;
