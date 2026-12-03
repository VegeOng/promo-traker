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

-- v2：Excel/CSV 上传时自动解析出的明细行（每行=卖给一个下游门店的一笔货）
create table if not exists sellout_report_lines (
  id                  bigint generated always as identity primary key,
  report_id           bigint not null references sellout_reports(id) on delete cascade,
  invoice_date        date,                    -- Document Date
  doc_type            text,                    -- IV=发票 / CN=退货
  doc_no              text,                    -- Document No.
  downstream_customer text,                    -- Company Name (下游门店)
  item_code           text,                    -- Item Code (MVxxxxx)
  item_description    text,                    -- Item Description
  qty                 numeric,
  unit_price          numeric,
  subtotal            numeric,
  cancelled           boolean default false
);

create index if not exists idx_sellout_lines_report on sellout_report_lines (report_id);
create index if not exists idx_sellout_lines_downstream on sellout_report_lines (downstream_customer);

alter table sellout_report_lines enable row level security;

drop policy if exists "sellout_lines_select" on sellout_report_lines;
create policy "sellout_lines_select" on sellout_report_lines for select using (true);

drop policy if exists "sellout_lines_insert" on sellout_report_lines;
create policy "sellout_lines_insert" on sellout_report_lines for insert with check (true);

drop policy if exists "sellout_lines_delete" on sellout_report_lines;
create policy "sellout_lines_delete" on sellout_report_lines for delete using (true);
