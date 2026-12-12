// Edge function: verify-payment
// Called by the browser after Paystack/Flutterwave checkout closes. It NEVER trusts the client:
// it asks the gateway (with the secret key, stored only as a Supabase secret) whether the payment succeeded.
// Secrets: PAYSTACK_SECRET_KEY, FLUTTERWAVE_SECRET_KEY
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
    const { provider, reference, order_id, transaction_id } = await req.json();
    const { data: order } = await admin.from("orders").select("id,total,payment_status,payment_method").eq("id", order_id).single();
    if (!order) return json({ error: "Order not found" }, 404);
    if (order.payment_status === "paid") return json({ status: "paid" });
    if (order.payment_method !== provider) return json({ error: "Provider mismatch" }, 400);

    if (provider === "paystack") {
      const r = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${Deno.env.get("PAYSTACK_SECRET_KEY")}` },
      });
      const d = await r.json();
      if (!d.status || d.data?.status !== "success" || d.data?.currency !== "NGN") return json({ status: "failed" }, 402);
      // Paystack amounts are in kobo
      await admin.rpc("confirm_payment", { p_order: order_id, p_provider: provider, p_reference: reference,
        p_amount: d.data.amount / 100, p_raw: d.data });
      return json({ status: "paid" });
    }

    if (provider === "flutterwave") {
      const r = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transaction_id)}/verify`, {
        headers: { Authorization: `Bearer ${Deno.env.get("FLUTTERWAVE_SECRET_KEY")}` },
      });
      const d = await r.json();
      if (d.status !== "success" || d.data?.status !== "successful" || d.data?.currency !== "NGN"
          || d.data?.tx_ref !== reference) return json({ status: "failed" }, 402);
      await admin.rpc("confirm_payment", { p_order: order_id, p_provider: provider, p_reference: reference,
        p_amount: d.data.amount, p_raw: d.data });
      return json({ status: "paid" });
    }
    return json({ error: "Unsupported provider" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "Verification failed" }, 500);
  }
});
