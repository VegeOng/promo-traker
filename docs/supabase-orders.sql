-- 订单信息流：销售员提交订单 -> 财务/生产部审核 -> 出货
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

-- ========== 订单主表 ==========
create table if not exists orders (
  id                  bigint generated always as identity primary key,
  company             text not null,              -- 客户公司 (来自 customers 表)
  outlet              text,                        -- 门店/DC 名称 (自由文字)
  type                text,                        -- MT / GT / IB
  sales_person        text not null,               -- 提交的销售员 (userName, 大写比对)
  po_number           text,                        -- 客户 PO 编号
  po_date             date,                        -- 客户 PO 日期
  status              text not null default 'submitted',
                       -- submitted(已提交) / in_review(审核中) / approved(可出货) / blocked(不可出货) / shipped(已出货)
  notes               text,                        -- 销售员提交时的备注
  invoice_number      text,                        -- 出货时填
  invoice_date        date,                        -- 出货时填
  unfulfilled_amount  numeric,                     -- 出货后自动算: sum((ordered_qty-shipped_qty)*unit_price)
  created_at          timestamptz default now(),
  updated_at          timestamptz default now(),
  reviewed_by         text,                        -- 审核人姓名
  reviewed_role       text,                        -- finance / production
  reviewed_at         timestamptz,
  shipped_by          text,
  shipped_at          timestamptz
);

create index if not exists idx_orders_status on orders (status);
create index if not exists idx_orders_sales_person on orders (sales_person);
create index if not exists idx_orders_created on orders (created_at desc);

-- ========== 订单明细 (每行一个SKU) ==========
create table if not exists order_items (
  id            bigint generated always as identity primary key,
  order_id      bigint not null references orders(id) on delete cascade,
  sku           text not null,
  ordered_qty   numeric not null default 0,
  shipped_qty   numeric,              -- 出货前为 null，出货时填实际发货量
  unit_price    numeric,
  line_total    numeric               -- ordered_qty * unit_price，前端算好存一份方便看
);

create index if not exists idx_order_items_order on order_items (order_id);

-- ========== 留言串 (销售/财务/生产部) ==========
create table if not exists order_messages (
  id            bigint generated always as identity primary key,
  order_id      bigint not null references orders(id) on delete cascade,
  author_name   text not null,
  author_role   text not null,        -- sales / finance / production
  body          text not null,
  created_at    timestamptz default now()
);

create index if not exists idx_order_messages_order on order_messages (order_id);

-- ========== 附件 (图片/PDF，可挂在订单本身或某一条留言下) ==========
create table if not exists order_files (
  id            bigint generated always as identity primary key,
  order_id      bigint not null references orders(id) on delete cascade,
  message_id    bigint references order_messages(id) on delete cascade,
  file_url      text not null,
  file_name     text not null,
  file_type     text,                 -- image / pdf / other
  uploaded_by   text,
  uploaded_at   timestamptz default now()
);

create index if not exists idx_order_files_order on order_files (order_id);

-- ========== RLS：内部项目，anon 读写一致（和现有系统做法相同）==========
alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_messages enable row level security;
alter table order_files enable row level security;

drop policy if exists "orders_select" on orders;
create policy "orders_select" on orders for select using (true);
drop policy if exists "orders_insert" on orders;
create policy "orders_insert" on orders for insert with check (true);
drop policy if exists "orders_update" on orders;
create policy "orders_update" on orders for update using (true);
drop policy if exists "orders_delete" on orders;
create policy "orders_delete" on orders for delete using (true);

drop policy if exists "order_items_select" on order_items;
create policy "order_items_select" on order_items for select using (true);
drop policy if exists "order_items_insert" on order_items;
create policy "order_items_insert" on order_items for insert with check (true);
drop policy if exists "order_items_update" on order_items;
create policy "order_items_update" on order_items for update using (true);
drop policy if exists "order_items_delete" on order_items;
create policy "order_items_delete" on order_items for delete using (true);

drop policy if exists "order_messages_select" on order_messages;
create policy "order_messages_select" on order_messages for select using (true);
drop policy if exists "order_messages_insert" on order_messages;
create policy "order_messages_insert" on order_messages for insert with check (true);

drop policy if exists "order_files_select" on order_files;
create policy "order_files_select" on order_files for select using (true);
drop policy if exists "order_files_insert" on order_files;
create policy "order_files_insert" on order_files for insert with check (true);

-- ========== Storage bucket：订单附件 (图片/PDF) ==========
insert into storage.buckets (id, name, public)
values ('order-attachments', 'order-attachments', true)
on conflict (id) do nothing;

drop policy if exists "order_attachments_bucket_read" on storage.objects;
create policy "order_attachments_bucket_read" on storage.objects
  for select using (bucket_id = 'order-attachments');

drop policy if exists "order_attachments_bucket_write" on storage.objects;
create policy "order_attachments_bucket_write" on storage.objects
  for insert with check (bucket_id = 'order-attachments');

-- ========== 财务 / 生产部各自的审核密码 (跟 hq_password 分开，不共用) ==========
-- 跑完这段后，请到 Supabase Table Editor -> settings 表，把下面两个预设密码改成你自己要的
insert into settings (key, value) values ('order_finance_password', 'finance2026')
  on conflict (key) do nothing;
insert into settings (key, value) values ('order_production_password', 'production2026')
  on conflict (key) do nothing;
