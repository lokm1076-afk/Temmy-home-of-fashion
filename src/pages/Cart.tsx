import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase, naira } from "../lib/supabase";
import { useCart } from "../store/cart";

export default function Cart() {
  const { lines, coupon, setQty, remove, setCoupon, subtotal } = useCart();
  const [code, setCode] = useState(""); const [err, setErr] = useState("");
  const sub = subtotal();

  const apply = async () => {
    setErr("");
    const { data } = await supabase.rpc("check_coupon", { p_code: code.trim(), p_subtotal: sub });
    if (!data?.length) { setErr("Invalid, expired or minimum not met."); setCoupon(null); return; }
    setCoupon({ code: data[0].code, discount: Number(data[0].discount) });
  };

  if (!lines.length) return <div className="p-16 text-center"><p>Your bag is empty.</p><Link to="/shop" className="btn-dark mt-4">Start shopping</Link></div>;
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-[1fr_320px]">
      <div><h1 className="mb-4 text-3xl">Your Bag</h1>
        <ul className="divide-y divide-ink/10">{lines.map((l) => (
          <li key={l.variantId} className="flex gap-4 py-4">
            <img src={l.image ?? ""} alt="" className="h-28 w-20 rounded-lg object-cover" />
            <div className="flex-1 text-sm"><Link to={`/product/${l.slug}`} className="font-medium">{l.name}</Link>
              <p className="text-ink/60">{l.size} · {l.color}</p><p>{naira(l.price)}</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex items-center rounded-full border border-ink/20"><button className="px-3 py-1" onClick={() => setQty(l.variantId, l.qty - 1)}>−</button><span className="w-5 text-center">{l.qty}</span><button className="px-3 py-1" onClick={() => setQty(l.variantId, l.qty + 1)}>+</button></div>
                <button className="underline" onClick={() => remove(l.variantId)}>Remove</button></div></div>
            <p className="text-sm font-medium">{naira(l.price * l.qty)}</p></li>))}</ul></div>
      <aside className="h-fit rounded-2xl bg-card p-5 text-sm">
        <div className="flex gap-2"><input className="input" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn-line" onClick={apply}>Apply</button></div>
        {err && <p className="mt-2 text-red-600">{err}</p>}
        <dl className="mt-4 space-y-2"><div className="flex justify-between"><dt>Subtotal</dt><dd>{naira(sub)}</dd></div>
          {coupon && <div className="flex justify-between text-blush"><dt>Coupon {coupon.code}</dt><dd>−{naira(coupon.discount)}</dd></div>}
          <div className="flex justify-between text-xs text-ink/60"><dt>Delivery</dt><dd>Calculated at checkout</dd></div>
          <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-semibold"><dt>Total</dt><dd>{naira(sub - (coupon?.discount ?? 0))}</dd></div></dl>
        <Link to="/checkout" className="btn-dark mt-4 w-full">Checkout</Link>
      </aside>
    </div>
  );
}
