-- AI 总监报告存档：每份发去 Telegram 的报告也存一份在这里，Claude Duet 每天读取。
-- 在 Supabase → SQL Editor 跑一次即可。

create table if not exists ai_reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  report_date date not null,            -- 马来西亚日期
  director text not null,               -- 萱萱 / 电电 / 龙龙 / 顺顺
  report_type text not null,            -- daily / weekly / monthly / error
  source text,                          -- 哪个程序写的，例如 daily-brief
  content text not null                 -- 报告全文
);

create index if not exists ai_reports_report_date_idx on ai_reports (report_date desc);

-- 打开 RLS 而且不建任何 policy：网页上的公开钥匙（anon）和登录用户都读不到、改不了。
-- 只有 Vercel 里的服务端钥匙和 Supabase 后台（包括 Supabase 连接器）能读写。
alter table ai_reports enable row level security;
revoke all on table ai_reports from anon, authenticated;
