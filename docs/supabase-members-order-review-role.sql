-- 一个 member 的「Hub 主身份」(role: sales/marketing/china/merchandiser) 跟
-- 「订单审核权限」(finance/production/invoicing，给 order-review.html 用) 是两件独立的事——
-- 一个人可能本来是 Marketing，但同时也要帮忙审 Production 的订单，不该互相卡住。
-- 所以订单审核权限另外存一个栏位，不占用原本的 role。
-- 请在 Supabase Dashboard -> SQL Editor 里执行一次

alter table members add column if not exists order_review_role text;
-- order_review_role 的值: finance / production / invoicing / null(没有订单审核权限)
