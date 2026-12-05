-- order_files 原本只有 select/insert 权限，没有 delete，导致出货/删订单时
-- 清附件记录的那一步看起来成功(204)但其实一笔都没删掉(RLS 悄悄挡掉)
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

drop policy if exists "order_files_delete" on order_files;
create policy "order_files_delete" on order_files for delete using (true);
