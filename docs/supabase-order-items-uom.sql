-- 给 order_items 加 UOM（下单单位）栏位——CTN/PCS/Bag/Box，方便生产部清楚知道怎么点货
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次
alter table order_items add column if not exists uom text;
