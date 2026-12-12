-- Stock reservation + payment confirmation helpers (service role only)
create or replace function reserve_stock(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select variant_id, product_id, quantity from order_items where order_id = p_order loop
    update product_variants set stock = stock - r.quantity where id = r.variant_id and stock >= r.quantity;
    if not found then raise exception 'Insufficient stock'; end if;
    update products set sales_count = sales_count + r.quantity where id = r.product_id;
  end loop;
  update coupons set used_count = used_count + 1
    where code = (select coupon_code from orders where id = p_order);
end $$;

create or replace function confirm_payment(p_order uuid, p_provider text, p_reference text, p_amount numeric, p_raw jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  select * into o from orders where id = p_order for update;
  if o.payment_status = 'paid' then return; end if;          -- idempotent
  if p_amount < o.total then raise exception 'Amount mismatch'; end if;
  insert into payments (order_id, provider, reference, amount, status, raw)
    values (p_order, p_provider, p_reference, p_amount, 'success', p_raw)
    on conflict (reference) do nothing;
  update orders set payment_status = 'paid', status = 'payment_confirmed' where id = p_order;
  insert into tracking_updates (order_id, status, note) values (p_order, 'payment_confirmed', 'Payment received');
  perform reserve_stock(p_order);
end $$;

revoke all on function reserve_stock(uuid) from public, anon, authenticated;
revoke all on function confirm_payment(uuid, text, text, numeric, jsonb) from public, anon, authenticated;

-- Keep order status history automatic when admin changes status
create or replace function log_status_change() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into tracking_updates (order_id, status, note) values (new.id, new.status, 'Status updated');
  end if;
  return new;
end $$;
create trigger orders_status_log after update on orders for each row execute function log_status_change();
