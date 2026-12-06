-- 加「开单部」这个角色时漏掉的已读记录栏位
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

alter table orders add column if not exists invoicing_last_read_at timestamptz;
