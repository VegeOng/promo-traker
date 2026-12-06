-- 开单部(invoicing)的审核密码，跟财务/生产部一样是独立的
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次
-- 执行完记得去 settings 表把预设密码改成你要的

insert into settings (key, value) values ('order_invoicing_password', 'invoicing2026')
  on conflict (key) do nothing;
