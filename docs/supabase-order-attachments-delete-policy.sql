-- 让删除订单时能一并清掉 order-attachments 里的附件文件
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

drop policy if exists "order_attachments_bucket_delete" on storage.objects;
create policy "order_attachments_bucket_delete" on storage.objects
  for delete using (bucket_id = 'order-attachments');
