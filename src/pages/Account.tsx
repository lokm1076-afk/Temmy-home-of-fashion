import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase, naira, isValidPhone } from "../lib/supabase";
import { useAuth } from "../context/Providers";

export default function Account() {
  const { session, loading } = useAuth();
  const [profile, setProfile] = useState({ full_name: "", phone: "" });
  const [orders, setOrders] = useState<any[]>([]);
  const [addrs, setAddrs] = useState<any[]>([]);
  const [wish, setWish] = useState<any[]>([]);
  const [na, setNa] = useState({ label: "", state: "", city: "", address: "" });
  const [pw, setPw] = useState(""); const [msg, setMsg] = useState("");
  const uid = session?.user.id;

  const load = async () => {
    if (!uid) return;
    const [p, o, a, w] = await Promise.all([
      supabase.from("profiles").select("full_name,phone").eq("id", uid).single(),
      supabase.from("orders").select("id,order_number,status,total,created_at").order("created_at", { ascending: false }),
      supabase.from("addresses").select("*"),
      supabase.from("wishlists").select("product:products(id,name,slug,images)"),
    ]);
    if (p.data) setProfile({ full_name: p.data.full_name ?? "", phone: p.data.phone ?? "" });
    setOrders(o.data ?? []); setAddrs(a.data ?? []); setWish(w.data ?? []);
  };
  useEffect(() => { load(); }, [uid]);

  if (loading) return <p className="p-10 text-center text-sm">Loading…</p>;
  if (!session) return <Navigate to="/login" replace />;

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-10"><div className="flex items-center justify-between"><h1 className="text-3xl">My account</h1>
      <button className="btn-line" onClick={() => supabase.auth.signOut()}>Log out</button></div>
      {msg && <p className="text-sm text-blush">{msg}</p>}
      <section><h2 className="mb-3 text-xl">Profile</h2>
        <form className="grid gap-3 md:grid-cols-3" onSubmit={async (e) => { e.preventDefault();
          if (profile.phone && !isValidPhone(profile.phone)) return setMsg("Enter a valid Nigerian phone number.");
          const { error } = await supabase.from("profiles").update(profile).eq("id", uid!); setMsg(error ? "Could not save." : "Profile saved."); }}>
          <input className="input" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} placeholder="Full name" />
          <input className="input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="Phone" /><button className="btn-dark">Save</button></form></section>
      <section><h2 className="mb-3 text-xl">Orders</h2>{orders.length === 0 ? <p className="text-sm">No orders yet.</p> :
        <ul className="divide-y divide-ink/10 text-sm">{orders.map((o) => <li key={o.id} className="flex justify-between py-3"><span>{o.order_number} · {new Date(o.created_at).toLocaleDateString("en-NG")}</span><span>{o.status.replace(/_/g, " ")} · {naira(o.total)}</span></li>)}</ul>}
        <Link to="/track" className="mt-2 inline-block text-sm underline">Track an order</Link></section>
      <section><h2 className="mb-3 text-xl">Saved addresses</h2>
        <ul className="mb-3 space-y-2 text-sm">{addrs.map((a) => <li key={a.id} className="flex justify-between rounded-xl bg-card p-3"><span>{a.label}: {a.address}, {a.city}, {a.state}</span>
          <button className="underline" onClick={async () => { await supabase.from("addresses").delete().eq("id", a.id); load(); }}>Delete</button></li>)}</ul>
        <form className="grid gap-2 md:grid-cols-5" onSubmit={async (e) => { e.preventDefault(); await supabase.from("addresses").insert({ ...na, user_id: uid }); setNa({ label: "", state: "", city: "", address: "" }); load(); }}>
          {(["label", "state", "city", "address"] as const).map((k) => <input key={k} required className="input" placeholder={k[0].toUpperCase() + k.slice(1)} value={na[k]} onChange={(e) => setNa({ ...na, [k]: e.target.value })} />)}<button className="btn-dark">Add</button></form></section>
      <section><h2 className="mb-3 text-xl">Wishlist</h2>{wish.length === 0 ? <p className="text-sm">Nothing saved yet.</p> :
        <div className="grid grid-cols-3 gap-3 md:grid-cols-5">{wish.map((w) => <Link key={w.product.id} to={`/product/${w.product.slug}`}><img src={w.product.images[0]} alt={w.product.name} className="aspect-[3/4] rounded-xl object-cover" /></Link>)}</div>}</section>
      <section><h2 className="mb-3 text-xl">Change password</h2>
        <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (pw.length < 8) return setMsg("At least 8 characters.");
          const { error } = await supabase.auth.updateUser({ password: pw }); setMsg(error ? error.message : "Password updated."); setPw(""); }}>
          <input className="input max-w-xs" type="password" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} /><button className="btn-dark">Update</button></form></section>
    </div>);
}
