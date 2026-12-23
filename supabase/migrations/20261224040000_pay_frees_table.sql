-- Paying the bill ends the table visit: the guest leaves the table and the live floor shows it free.
-- Before, the cashier had to press "Mark free" after the payment, and a table stayed taken when they forgot.
-- The guest's phone then shows the visit as closed, keeps the bill and lets them rate the food;
-- food still in the kitchen stays on the kitchen screen until it is served.

create or replace function public.dash_take_payment(p_session uuid, p_order uuid, p_method public.payment_method, p_received numeric default null, p_discount numeric default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_r uuid; v_total numeric; v_disc numeric := greatest(0, coalesce(p_discount, 0)); v_pay uuid; v_no bigint;
begin
  if p_session is not null then
    select restaurant_id into v_r from public.table_sessions where id = p_session and status <> 'closed' for update;
    if v_r is null then raise exception 'This table is already closed'; end if;
    if exists (select 1 from public.payments where session_id = p_session) then raise exception 'This table is already paid'; end if;
    select coalesce(sum(total), 0) into v_total from public.orders where session_id = p_session and status <> 'cancelled';
  else
    select restaurant_id, total, order_no into v_r, v_total, v_no from public.orders where id = p_order and status <> 'cancelled' for update;
    if v_r is null then raise exception 'Order not found'; end if;
    if (select payment_status from public.orders where id = p_order) = 'paid' then raise exception 'This order is already paid'; end if;
  end if;
  if not private.has_role(v_r, array['owner', 'manager', 'cashier', 'waiter']::public.staff_role[]) then raise exception 'You cannot take payments' using errcode = '42501'; end if;
  if v_total <= 0 then raise exception 'Nothing to pay yet'; end if;
  if v_disc > v_total * 0.5 then raise exception 'A discount over half the bill needs the manager'; end if;
  v_total := v_total - v_disc;
  if p_method = 'cash' and (p_received is null or p_received < v_total) then raise exception 'Cash received is less than the bill'; end if;
  insert into public.payments (restaurant_id, session_id, order_id, method, amount, received, taken_by)
    values (v_r, p_session, p_order, p_method, v_total, case when p_method = 'cash' then p_received else v_total end, auth.uid()) returning id into v_pay;
  if p_session is not null then
    update public.orders set payment_status = 'paid', discount = case when v_disc > 0 then v_disc else discount end where session_id = p_session and status <> 'cancelled';
    select max(order_no) into v_no from public.orders where session_id = p_session;
    -- the bill is paid: the guests are done, so the table is free again
    update public.service_requests set is_done = true where session_id = p_session;
    update public.table_sessions set status = 'closed', closed_at = now() where id = p_session;
  else
    update public.orders set payment_status = 'paid', discount = case when v_disc > 0 then v_disc else discount end where id = p_order;
  end if;
  return jsonb_build_object('paymentId', v_pay, 'paid', v_total, 'received', case when p_method = 'cash' then p_received else v_total end,
    'change', case when p_method = 'cash' then p_received - v_total else 0 end, 'method', p_method, 'orderNo', v_no, 'at', now(),
    'freed', p_session is not null);
end $$;

-- Clear a table from the dashboard: guests who sat down and left without ordering, or a paid table.
-- A table with food on the bill still needs the payment first (paying clears it by itself).
create or replace function public.dash_free_table(p_session uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid;
begin
  select restaurant_id into v_r from public.table_sessions where id = p_session and status <> 'closed' for update;
  if v_r is null then return; end if;
  if not private.has_role(v_r, array['owner', 'manager', 'cashier', 'waiter']::public.staff_role[]) then raise exception 'You cannot close tables' using errcode = '42501'; end if;
  if not exists (select 1 from public.payments where session_id = p_session) and exists (select 1 from public.orders where session_id = p_session and status <> 'cancelled') then
    raise exception 'Take the payment first';
  end if;
  update public.service_requests set is_done = true where session_id = p_session;
  update public.table_sessions set status = 'closed', closed_at = now() where id = p_session;
end $$;

-- Tables paid before this change but never marked free: free them now.
update public.service_requests set is_done = true
where session_id in (select s.id from public.table_sessions s where s.status <> 'closed' and exists (select 1 from public.payments p where p.session_id = s.id));
update public.table_sessions s set status = 'closed', closed_at = now()
where s.status <> 'closed' and exists (select 1 from public.payments p where p.session_id = s.id);
