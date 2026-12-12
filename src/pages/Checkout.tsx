import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase, naira, isValidPhone } from "../lib/supabase";
import type { ShippingSettings, Zone } from "../lib/types";
import { useCart } from "../store/cart";
import { useAuth, useSettings, track } from "../context/Providers";

function loadScript(src: string) {
  return new Promise<void>((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const s = document.createElement("script"); s.src = src; s.onload = () => res(); s.onerror = () => rej(new Error("Failed to load payment script"));
    document.body.appendChild(s);
  });
}

export default function Checkout() {
  const { lines, coupon, subtotal, clear } = useCart();
  const { payments } = useSettings();
  const { session } = useAuth();
  const [zones, setZones] = useState<Zone[]>([]);
  const [ss, setSs] = useState<ShippingSettings | null>(null);
  const [f, setF] = useState({ name: "", email: "", phone: "", state: "", city: "", address: "" });
  const [method, setMethod] = useState<"home" | "pickup">("home");
  const [pay, setPay] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ number: string; pay: string } | null>(null);

  useEffect(() => {
    supabase.from("shipping_zones").select("*").eq("is_active", true).then(({ data }) => setZones(data ?? []));
    supabase.from("shipping_settings").select("*").eq("id", 1).single().then(({ data }) => setSs(data));
  }, []);
  useEffect(() => { if (session?.user.email) setF((x) => ({ ...x, email: x.email || session.user.email! })); }, [session]);

  const states = useMemo(() => [...new Set(zones.map((z) => z.state))].sort(), [zones]);
  const cities = useMemo(() => zones.filter((z) => z.state === f.state && z.city), [zones, f.state]);
  const zone = useMemo(() => zones.find((z) => z.state === f.state && z.city && z.city.toLowerCase() === f.city.toLowerCase()) ?? zones.find((z) => z.state === f.state && !z.city), [zones, f.state, f.city]);

  const sub = subtotal(); const disc = coupon?.discount ?? 0;
  const free = !!ss?.free_delivery_threshold && sub >= ss.free_delivery_threshold;
  const shipping = method === "pickup" ? 0 : free ? 0 : Number(zone?.fee ?? 0);
  const total = Math.max(0, sub - disc) + shipping;
  const enabled = (["paystack", "flutterwave", "bank_transfer", "cod"] as const).filter((k) => payments[k]);

  if (done) return (
    <div className="mx-auto max-w-lg p-10 text-center"><h1 className="text-3xl">Thank you!</h1>
      <p className="mt-3">Your order <b>{done.number}</b> has been received.</p>
      {done.pay === "bank_transfer" && <p className="mt-3 rounded-xl bg-card p-4 text-sm">Please transfer the total to <b>{payments.bank?.name}</b> — {payments.bank?.account_name} — <b>{payments.bank?.account_number}</b>, using <b>{done.number}</b> as reference. We'll confirm once payment arrives.</p>}
      <Link to="/track" className="btn-dark mt-6">Track your order</Link></div>);
  if (!lines.length) return <p className="p-16 text-center">Your bag is empty. <Link to="/shop" className="underline">Shop now</Link></p>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!isValidPhone(f.phone)) return setErr("Enter a valid Nigerian phone number, e.g. 0803 123 4567.");
    if (method === "home" && (!f.state || !f.city || !f.address.trim())) return setErr("Complete your delivery address.");
    if (method === "home" && !zone) return setErr("We don't deliver to that area yet.");
    if (ss && sub < ss.min_order_amount) return setErr(`Minimum order is ${naira(ss.min_order_amount)}.`);
    if (!pay) return setErr("Choose a payment method.");
    if ((pay === "paystack" || pay === "flutterwave") && !f.email) return setErr("Email is required for card payment.");
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-order", {
        body: { items: lines.map((l) => ({ variant_id: l.variantId, quantity: l.qty })), delivery_method: method, payment_method: pay, coupon_code: coupon?.code,
          customer: { name: f.name, email: f.email, phone: f.phone, state: method === "pickup" ? "Pickup" : f.state, city: method === "pickup" ? "Pickup" : f.city, address: f.address } },
      });
      if (error || data?.error) throw new Error(data?.error ?? "Could not place order");
      const finish = () => { track("Purchase", { value: data.total, currency: "NGN" }); clear(); setDone({ number: data.order_number, pay }); };

      if (pay === "paystack") {
        await loadScript("https://js.paystack.co/v1/inline.js");
        const ref = `${data.order_number}-${Date.now()}`;
        (window as any).PaystackPop.setup({ key: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY, email: f.email, amount: Math.round(data.total * 100), currency: "NGN", ref,
          callback: (r: any) => { supabase.functions.invoke("verify-payment", { body: { provider: "paystack", reference: r.reference, order_id: data.order_id } }).then(({ data: v }) => v?.status === "paid" ? finish() : setErr("Payment could not be verified. Contact us with order " + data.order_number)).finally(() => setBusy(false)); },
          onClose: () => setBusy(false) }).openIframe();
        return;
      }
      if (pay === "flutterwave") {
        await loadScript("https://checkout.flutterwave.com/v3.js");
        const ref = `${data.order_number}-${Date.now()}`;
        (window as any).FlutterwaveCheckout({ public_key: import.meta.env.VITE_FLUTTERWAVE_PUBLIC_KEY, tx_ref: ref, amount: data.total, currency: "NGN",
          customer: { email: f.email, phone_number: f.phone, name: f.name },
          callback: (r: any) => { supabase.functions.invoke("verify-payment", { body: { provider: "flutterwave", reference: ref, order_id: data.order_id, transaction_id: r.transaction_id } }).then(({ data: v }) => v?.status === "paid" ? finish() : setErr("Payment could not be verified. Contact us with order " + data.order_number)).finally(() => setBusy(false)); },
          onclose: () => setBusy(false) });
        return;
      }
      finish(); setBusy(false);
    } catch (ex: any) { setErr(ex.message); setBusy(false); }
  };

  const label: Record<string, string> = { paystack: "Card / Transfer (Paystack)", flutterwave: "Card / USSD (Flutterwave)", bank_transfer: "Bank transfer", cod: "Pay on delivery" };
  return (
    <form onSubmit={submit} className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-[1fr_340px]">
      <div className="space-y-4"><h1 className="text-3xl">Checkout</h1>
        <div className="flex gap-2">
          <button type="button" onClick={() => setMethod("home")} className={method === "home" ? "btn-dark" : "btn-line"}>Home delivery</button>
          {ss?.pickup_enabled && <button type="button" onClick={() => setMethod("pickup")} className={method === "pickup" ? "btn-dark" : "btn-line"}>Pickup</button>}</div>
        <input className="input" required placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <div className="grid gap-3 md:grid-cols-2">
          <input className="input" type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <input className="input" required inputMode="tel" placeholder="Phone (080…)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        {method === "home" ? (<>
          <div className="grid gap-3 md:grid-cols-2">
            <select className="input" required value={f.state} onChange={(e) => setF({ ...f, state: e.target.value, city: "" })}><option value="">Select state</option>{states.map((s) => <option key={s}>{s}</option>)}</select>
            <input className="input" required list="cities" placeholder="City / LGA" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
            <datalist id="cities">{cities.map((c) => <option key={c.id} value={c.city!} />)}</datalist></div>
          <textarea className="input" required rows={3} placeholder="Full delivery address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
          {zone && <p className="text-sm text-ink/70">Estimated delivery: {zone.est_days_min}–{zone.est_days_max} days</p>}
        </>) : <p className="rounded-xl bg-card p-4 text-sm">Pickup at: {ss?.pickup_address}</p>}
        <h2 className="pt-2 text-xl">Payment</h2>
        <div className="space-y-2">{enabled.map((k) => (
          <label key={k} className="flex items-center gap-3 rounded-xl border border-ink/15 bg-card p-3 text-sm"><input type="radio" name="pay" checked={pay === k} onChange={() => setPay(k)} />{label[k]}</label>))}</div>
      </div>
      <aside className="h-fit space-y-2 rounded-2xl bg-card p-5 text-sm">
        {lines.map((l) => <div key={l.variantId} className="flex justify-between"><span>{l.name} ({l.size}/{l.color}) ×{l.qty}</span><span>{naira(l.price * l.qty)}</span></div>)}
        <hr className="border-ink/10" />
        <div className="flex justify-between"><span>Subtotal</span><span>{naira(sub)}</span></div>
        {disc > 0 && <div className="flex justify-between text-blush"><span>Discount</span><span>−{naira(disc)}</span></div>}
        <div className="flex justify-between"><span>Delivery</span><span>{method === "pickup" || free ? "Free" : zone ? naira(shipping) : "—"}</span></div>
        <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-semibold"><span>Total</span><span>{naira(total)}</span></div>
        {err && <p className="text-red-600">{err}</p>}
        <button className="btn-dark w-full" disabled={busy}>{busy ? "Processing…" : "Place order"}</button>
        <p className="text-xs text-ink/50">The final price is confirmed securely by our server.</p>
      </aside>
    </form>
  );
}
