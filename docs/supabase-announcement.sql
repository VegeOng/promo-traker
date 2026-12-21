-- 销售员端通告栏——财务/生产/开单都能发布，固定显示给所有销售员。单条当前公告，改了就覆盖旧的。
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

create table if not exists announcement (
  id int primary key default 1,
  message text,
  updated_by text,
  updated_role text,
  updated_at timestamptz
);

insert into announcement (id, message) values (1, null)
on conflict (id) do nothing;
