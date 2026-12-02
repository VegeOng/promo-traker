-- Sale Out Report 上传记录表 + Storage bucket
-- 请在 Supabase Dashboard → SQL Editor 里执行一次

create table if not exists sellout_reports (
  id            bigint generated always as identity primary key,
  sales_person  text not null,            -- 销售员 (userName, 大写比对)
  customer_name text not null,            -- 客户名 (卡片名)
  period_year   int not null,             -- 报告所属年
  period_month  int not null,             -- 报告所属月 (1-12)
  file_url      text not null,            -- Storage public URL
  file_name     text not null,            -- 原始文件名
  note          text,                     -- 备注(可选)
  uploaded_by   text,                     -- 实际上传人(通常=sales_person)
  uploaded_at   timestamptz default now()
);

create index if not exists idx_sellout_reports_lookup on sellout_reports (sales_person, customer_name, period_year, period_month);

-- RLS：内部项目，允许 anon 读写（与现有系统一致用 anon key）
alter table sellout_reports enable row level security;

drop policy if exists "sellout_reports_select" on sellout_reports;
create policy "sellout_reports_select" on sellout_reports for select using (true);

drop policy if exists "sellout_reports_insert" on sellout_reports;
create policy "sellout_reports_insert" on sellout_reports for insert with check (true);

drop policy if exists "sellout_reports_delete" on sellout_reports;
create policy "sellout_reports_delete" on sellout_reports for delete using (true);

-- Storage bucket：与 visit-photos 同样做法，public 读取 + anon 上传
insert into storage.buckets (id, name, public)
values ('sellout-reports', 'sellout-reports', true)
on conflict (id) do nothing;

drop policy if exists "sellout_reports_bucket_read" on storage.objects;
create policy "sellout_reports_bucket_read" on storage.objects
  for select using (bucket_id = 'sellout-reports');

drop policy if exists "sellout_reports_bucket_write" on storage.objects;
create policy "sellout_reports_bucket_write" on storage.objects
  for insert with check (bucket_id = 'sellout-reports');
