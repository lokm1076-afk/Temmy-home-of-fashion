import { useState } from "react";
import { supabase } from "../lib/supabase";

const LABEL: Record<string, string> = { order_received: "Order Received", payment_confirmed: "Payment Confirmed", processing: "Processing", ready_for_dispatch: "Ready for Dispatch", shipped: "Shipped", out_for_delivery: "Out for Delivery", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned" };

export default function Track() {
  const [num, setNum] = useState(""); const [phone, setPhone] = useState("");
  const [rows, setRows] = useState<any[] | null>(null); const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-xl px-4 py-10"><h1 className="mb-4 text-3xl">Track your order</h1>
      <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true);
        const { data } = await supabase.rpc("track_order", { p_number: num.trim().toUpperCase(), p_phone: phone }); setRows(data ?? []); setBusy(false); }}>
        <input className="input" required placeholder="Order number (e.g. MA-1001)" value={num} onChange={(e) => setNum(e.target.value)} />
        <input className="input" required inputMode="tel" placeholder="Phone number used on the order" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button className="btn-dark w-full" disabled={busy}>{busy ? "Checking…" : "Track"}</button></form>
      {rows && (rows.length === 0 ? <p className="mt-6 text-sm">No order found. Check the number and phone and try again.</p> : (
        <div className="mt-8"><p className="text-sm">Current status</p><p className="font-display text-2xl">{LABEL[rows[0].status]}</p>
          <ol className="mt-6 space-y-4 border-l border-ink/20 pl-5">{rows.filter((r) => r.update_status).map((r, i) => (
            <li key={i} className="relative text-sm"><span className="absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full bg-blush" />
              <b>{LABEL[r.update_status]}</b><p className="text-ink/60">{new Date(r.update_at).toLocaleString("en-NG")}</p>
              {r.note && <p>{r.note}</p>}{r.tracking_info && <p>Tracking: {r.tracking_info}</p>}</li>))}</ol></div>))}
    </div>);
}
