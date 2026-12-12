// Edge function: create-order
// Recomputes all prices server-side from the database, validates stock, shipping and coupon,
// decrements nothing yet (stock is reserved on payment/COD confirmation), and returns the order.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json();
    const { items, customer, delivery_method, payment_method, coupon_code } = body;

    if (!Array.isArray(items) || !items.length) return json({ error: "Cart is empty" }, 400);
    if (!/^(\+?234|0)[789][01]\d{8}$/.test(String(customer?.phone ?? "").replace(/\s|-/g, "")))
      return json({ error: "Enter a valid Nigerian phone number" }, 400);
    if (!customer?.name || !customer?.state || !customer?.city) return json({ error: "Missing delivery details" }, 400);
    if (delivery_method === "home" && !customer?.address) return json({ error: "Delivery address required" }, 400);

    // Optional logged-in user
    let userId: string | null = null;
    const auth = req.headers.get("Authorization");
    if (auth) {
      const { data } = await admin.auth.getUser(auth.replace("Bearer ", ""));
      userId = data?.user?.id ?? null;
    }

    // Payment method must be enabled
    const { data: pset } = await admin.from("website_settings").select("value").eq("key", "payments").single();
    if (!pset?.value?.[payment_method]) return json({ error: "Payment method not available" }, 400);

    // Price lines from DB
    const variantIds = items.map((i: any) => i.variant_id);
    const { data: variants } = await admin
      .from("product_variants").select("id,size,color,stock,product:products(id,name,price,sale_price,images,status)")
      .in("id", variantIds);
    let subtotal = 0;
    const lines = [];
    for (const it of items) {
      const v: any = variants?.find((x: any) => x.id === it.variant_id);
      const qty = Math.floor(Number(it.quantity));
      if (!v || v.product.status !== "active" || qty < 1) return json({ error: "An item is no longer available" }, 400);
      if (v.stock < qty) return json({ error: `Only ${v.stock} left of ${v.product.name} (${v.size}/${v.color})` }, 400);
      const unit = Number(v.product.sale_price ?? v.product.price);
      subtotal += unit * qty;
      lines.push({ product_id: v.product.id, variant_id: v.id, name: v.product.name, size: v.size, color: v.color,
        image: v.product.images?.[0] ?? null, unit_price: unit, quantity: qty });
    }

    // Shipping
    const { data: ss } = await admin.from("shipping_settings").select("*").eq("id", 1).single();
    if (subtotal < Number(ss?.min_order_amount ?? 0)) return json({ error: `Minimum order is ₦${ss.min_order_amount}` }, 400);
    let shipping = 0;
    if (delivery_method === "pickup") {
      if (!ss?.pickup_enabled) return json({ error: "Pickup is not available" }, 400);
    } else {
      const { data: zones } = await admin.from("shipping_zones").select("*").eq("state", customer.state).eq("is_active", true);
      const zone = zones?.find((z: any) => z.city && z.city.toLowerCase() === String(customer.city).toLowerCase())
        ?? zones?.find((z: any) => !z.city);
      if (!zone) return json({ error: "We do not currently deliver to that area" }, 400);
      shipping = Number(zone.fee);
      if (ss?.free_delivery_threshold && subtotal >= Number(ss.free_delivery_threshold)) shipping = 0;
    }

    // Coupon
    let discount = 0, appliedCode: string | null = null;
    if (coupon_code) {
      const { data: c } = await admin.rpc("check_coupon", { p_code: coupon_code, p_subtotal: subtotal });
      if (!c?.length) return json({ error: "Invalid or expired coupon" }, 400);
      discount = Number(c[0].discount); appliedCode = c[0].code;
    }
    const total = Math.max(0, subtotal - discount) + shipping;

    const { data: order, error } = await admin.from("orders").insert({
      user_id: userId, customer_name: customer.name, email: customer.email ?? null, phone: customer.phone,
      state: customer.state, city: customer.city, address: customer.address ?? null,
      delivery_method, subtotal, shipping_fee: shipping, discount, total, coupon_code: appliedCode, payment_method,
    }).select().single();
    if (error) throw error;
    await admin.from("order_items").insert(lines.map((l) => ({ ...l, order_id: order.id })));
    await admin.from("tracking_updates").insert({ order_id: order.id, status: "order_received", note: "Order placed" });

    // COD / bank transfer: reserve stock now; card payments reserve on verification
    if (payment_method === "cod" || payment_method === "bank_transfer") {
      await admin.rpc("reserve_stock", { p_order: order.id });
    }
    return json({ order_id: order.id, order_number: order.order_number, total, email: order.email });
  } catch (e) {
    console.error(e);
    return json({ error: "Could not create order" }, 500);
  }
});
