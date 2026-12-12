import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase, naira, waLink } from "../lib/supabase";
import type { Product, Variant } from "../lib/types";
import { useCart } from "../store/cart";
import { useAuth, useSettings, track } from "../context/Providers";
import ProductCard from "../components/ProductCard";

export default function ProductPage() {
  const { slug } = useParams();
  const { store } = useSettings();
  const { session } = useAuth();
  const add = useCart((s) => s.add);
  const [p, setP] = useState<Product | null | undefined>(undefined);
  const [related, setRelated] = useState<Product[]>([]);
  const [img, setImg] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [wished, setWished] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("products").select("*, product_variants(*)").eq("slug", slug).neq("status", "draft").maybeSingle();
    setP(data as Product | null);
    if (data) {
      track("ViewContent", { content_name: data.name, value: data.sale_price ?? data.price, currency: "NGN" });
      let rel: Product[] = [];
      if (data.related_ids?.length) rel = ((await supabase.from("products").select("*, product_variants(id,stock,size,color,product_id)").in("id", data.related_ids).eq("status", "active")).data as Product[]) ?? [];
      if (!rel.length && data.category_id) rel = ((await supabase.from("products").select("*, product_variants(id,stock,size,color,product_id)").eq("category_id", data.category_id).neq("id", data.id).eq("status", "active").limit(4)).data as Product[]) ?? [];
      setRelated(rel);
    }
  };
  useEffect(() => { setP(undefined); setImg(0); setSize(""); setColor(""); load(); }, [slug]);

  // Real-time stock updates
  useEffect(() => {
    if (!p) return;
    const ch = supabase.channel(`stock-${p.id}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "product_variants", filter: `product_id=eq.${p.id}` },
      (payload) => setP((cur) => cur ? { ...cur, product_variants: cur.product_variants?.map((v) => v.id === (payload.new as Variant).id ? { ...v, ...(payload.new as Variant) } : v) } : cur)).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [p?.id]);

  useEffect(() => { if (session && p) supabase.from("wishlists").select("product_id").eq("user_id", session.user.id).eq("product_id", p.id).maybeSingle().then(({ data }) => setWished(!!data)); }, [session, p?.id]);

  const variants = p?.product_variants ?? [];
  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size))], [variants]);
  const colors = useMemo(() => [...new Set(variants.map((v) => v.color))], [variants]);
  const chosen = variants.find((v) => v.size === size && v.color === color);

  if (p === undefined) return <p className="p-10 text-center text-sm">Loading…</p>;
  if (p === null) return <p className="p-10 text-center">Product not found. <Link className="underline" to="/shop">Back to shop</Link></p>;

  const price = p.sale_price ?? p.price;
  const url = window.location.href;
  const share = {
    WhatsApp: `https://wa.me/?text=${encodeURIComponent(`${p.name} ${url}`)}`,
    Facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    Pinterest: `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&media=${encodeURIComponent(p.images[0] ?? "")}&description=${encodeURIComponent(p.name)}`,
    X: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(p.name)}`,
  };

  const addToCart = () => {
    if (!size || !color) { setMsg("Please choose a size and colour."); return; }
    if (!chosen || chosen.stock < 1) { setMsg("That combination is out of stock."); return; }
    add({ variantId: chosen.id, productId: p.id, slug: p.slug, name: p.name, image: p.images[0] ?? null, size, color, price, qty, maxStock: chosen.stock });
    track("AddToCart", { content_name: p.name, value: price * qty, currency: "NGN" });
    setMsg("Added to your bag ✓");
  };

  const toggleWish = async () => {
    if (!session) { setMsg("Log in to save favourites."); return; }
    if (wished) await supabase.from("wishlists").delete().eq("user_id", session.user.id).eq("product_id", p.id);
    else await supabase.from("wishlists").insert({ user_id: session.user.id, product_id: p.id });
    setWished(!wished);
  };

  const inquiry = waLink(store.whatsapp ?? "", `Hello ${store.name}, I'd like to order/enquire about: ${p.name} (${p.sku ?? ""}) — ${naira(price)}${size ? `, size ${size}` : ""}${color ? `, colour ${color}` : ""}. ${url}`);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Helmet><title>{p.name} | {store.name}</title><meta name="description" content={(p.description ?? "").slice(0, 150)} /><meta property="og:image" content={p.images[0]} /></Helmet>
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <img src={p.images[img]} alt={p.name} className="aspect-[3/4] w-full rounded-2xl object-cover" />
          <div className="mt-3 flex gap-2 overflow-x-auto">{p.images.map((src, i) => (
            <button key={i} onClick={() => setImg(i)} className={`h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${i === img ? "border-blush" : "border-transparent"}`}><img src={src} alt="" className="h-full w-full object-cover" /></button>))}</div>
        </div>
        <div>
          <h1 className="text-3xl">{p.name}</h1>
          <p className="mt-2 text-xl">{p.sale_price ? <><b>{naira(p.sale_price)}</b> <span className="text-sm text-ink/45 line-through">{naira(p.price)}</span></> : naira(p.price)}</p>
          <p className="mt-4 text-sm leading-relaxed text-ink/75">{p.description}</p>
          <div className="mt-6"><p className="mb-2 text-sm font-medium">Size</p><div className="flex flex-wrap gap-2">{sizes.map((s) => (
            <button key={s} onClick={() => setSize(s)} className={`rounded-full border px-4 py-2 text-sm ${size === s ? "border-ink bg-ink text-white" : "border-ink/20"}`}>{s}</button>))}</div></div>
          <div className="mt-4"><p className="mb-2 text-sm font-medium">Colour</p><div className="flex flex-wrap gap-2">{colors.map((c) => (
            <button key={c} onClick={() => setColor(c)} className={`rounded-full border px-4 py-2 text-sm ${color === c ? "border-ink bg-ink text-white" : "border-ink/20"}`}>{c}</button>))}</div></div>
          {chosen && <p className="mt-3 text-xs text-ink/60">{chosen.stock > 0 ? (chosen.stock <= 3 ? `Only ${chosen.stock} left` : "In stock") : "Out of stock"}</p>}
          <div className="mt-5 flex items-center gap-3">
            <div className="flex items-center rounded-full border border-ink/20"><button className="px-4 py-2" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span className="w-6 text-center text-sm">{qty}</span><button className="px-4 py-2" onClick={() => setQty(qty + 1)}>+</button></div>
            <button className="btn-dark flex-1" onClick={addToCart}>Add to bag</button>
            <button className="btn-line" onClick={toggleWish} aria-label="Wishlist">{wished ? "♥" : "♡"}</button>
          </div>
          {msg && <p className="mt-3 text-sm text-blush">{msg}</p>}
          {store.whatsapp && <a href={inquiry} target="_blank" rel="noopener noreferrer" className="btn mt-4 w-full bg-[#25D366] text-white">Order / ask on WhatsApp</a>}
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm"><span className="text-ink/60">Share:</span>
            {Object.entries(share).map(([k, v]) => <a key={k} href={v} target="_blank" rel="noopener noreferrer" className="underline">{k}</a>)}
            <button className="underline" onClick={() => navigator.clipboard?.writeText(url).then(() => setMsg("Link copied — paste it into TikTok or anywhere."))}>Copy link</button></div>
          {p.sku && <p className="mt-4 text-xs text-ink/50">SKU: {p.sku}</p>}
        </div>
      </div>
      {related.length > 0 && <section className="mt-16"><h2 className="mb-4 text-2xl">You may also like</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>}
    </div>
  );
}
