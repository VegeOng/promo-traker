-- 把通告从「只能有一条」改成「可以同时挂多条，发的人自己能删」
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次
create table if not exists announcements (
  id serial primary key,
  message text not null,
  posted_by text,
  posted_role text,
  created_at timestamptz default now()
);
alter table announcements disable row level security;

-- 把旧的单条通告（如果当时还有内容）搬过来，避免白白消失
insert into announcements (message, posted_by, posted_role, created_at)
select message, updated_by, updated_role, updated_at from announcement
where message is not null and trim(message) <> '';
