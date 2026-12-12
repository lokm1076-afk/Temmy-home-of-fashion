import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase } from "../lib/supabase";
import type { Category, Product, Section } from "../lib/types";
import ProductCard from "../components/ProductCard";
import { useSettings } from "../context/Providers";

const sel = "*, product_variants(id,stock,size,color,product_id)";

function ProductRow({ s, q }: { s: Section; q: (b: any) => any }) {
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => {
    q(supabase.from("products").select(sel).eq("status", "active")).limit(s.config.limit ?? 8).then(({ data }: any) => setItems(data ?? []));
  }, [s.id]);
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-6 flex items-end justify-between">
        <div><h2 className="text-2xl">{s.title}</h2>{s.subtitle && <p className="text-sm text-ink/60">{s.subtitle}</p>}</div>
        <Link to="/shop" className="text-sm underline">View all</Link>
      </div>
      {items === null ? <p className="text-sm">Loading…</p> :
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
    </section>
  );
}

function Categories({ s }: { s: Section }) {
  const [cats, setCats] = useState<Category[]>([]);
  useEffect(() => { supabase.from("categories").select("*").is("parent_id", null).eq("is_active", true).order("sort_order").then(({ data }) => setCats(data ?? [])); }, []);
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <h2 className="mb-6 text-2xl">{s.title}</h2>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {cats.map((c) => (
          <Link key={c.id} to={`/shop?category=${c.slug}`} className="shrink-0 rounded-full border border-ink/20 bg-card px-5 py-2 text-sm transition hover:border-blush hover:text-blush">{c.name}</Link>
        ))}
      </div>
    </section>
  );
}

function Reviews({ s }: { s: Section }) {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { supabase.from("reviews").select("rating,comment").eq("is_approved", true).order("created_at", { ascending: false }).limit(3).then(({ data }) => setRows(data ?? [])); }, []);
  if (!rows.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-10"><h2 className="mb-6 text-2xl">{s.title}</h2>
      <div className="grid gap-4 md:grid-cols-3">{rows.map((r, i) => (
        <blockquote key={i} className="rounded-2xl bg-card p-5 text-sm"><p className="text-blush">{"★".repeat(r.rating)}</p><p className="mt-2">{r.comment}</p></blockquote>))}</div></section>
  );
}

function Newsletter({ s }: { s: Section }) {
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState("");
  return (
    <section className="mx-auto my-10 max-w-3xl rounded-3xl bg-card px-6 py-12 text-center">
      <h2 className="text-2xl">{s.title}</h2><p className="mb-5 text-sm text-ink/60">{s.subtitle}</p>
      <form className="mx-auto flex max-w-md gap-2" onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase.from("newsletter_subscribers").insert({ email: email.trim().toLowerCase() });
        setMsg(error ? (error.code === "23505" ? "You're already subscribed." : "Could not subscribe.") : "Thank you for subscribing!"); if (!error) setEmail("");
      }}>
        <input type="email" required className="input" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn-dark">Join</button>
      </form>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}

function Gallery({ s }: { s: Section }) {
  const [imgs, setImgs] = useState<any[]>([]);
  const { social } = useSettings();
  const ig = social.find((x) => x.platform === "instagram");
  useEffect(() => { supabase.from("gallery_images").select("id,image_url,product:products(slug)").order("sort_order").limit(6).then(({ data }) => setImgs(data ?? [])); }, []);
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-6 text-center"><h2 className="text-2xl">{s.title}</h2>
        {ig?.url && <a href={ig.url} target="_blank" rel="noopener noreferrer" className="text-sm underline">{s.subtitle}</a>}</div>
      <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
        {imgs.map((g) => {
          const img = <img src={g.image_url} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />;
          return g.product?.slug ? <Link key={g.id} to={`/product/${g.product.slug}`}>{img}</Link> : <div key={g.id}>{img}</div>;
        })}
      </div>
    </section>
  );
}

function Hero({ s }: { s: Section }) {
  return (
    <section className="relative h-[70vh] min-h-[420px] overflow-hidden">
      <img src={s.config.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-black/30" />
      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-14 text-white fade-in">
        <h1 className="max-w-xl text-4xl md:text-6xl">{s.title}</h1>
        <p className="mt-2 max-w-md">{s.subtitle}</p>
        <Link to={s.config.cta_href ?? "/shop"} className="btn mt-6 w-fit bg-white text-ink">{s.config.cta_label ?? "Shop Now"}</Link>
      </div>
    </section>
  );
}

export default function Home() {
  const [sections, setSections] = useState<Section[] | null>(null);
  const { store } = useSettings();
  useEffect(() => { supabase.from("homepage_sections").select("*").eq("is_visible", true).order("sort_order").then(({ data }) => setSections(data ?? [])); }, []);

  const render = (s: Section) => {
    switch (s.type) {
      case "hero": return <Hero key={s.id} s={s} />;
      case "categories": return <Categories key={s.id} s={s} />;
      case "new_arrivals": return <ProductRow key={s.id} s={s} q={(b) => b.eq("is_new", true).order("created_at", { ascending: false })} />;
      case "best_sellers": return <ProductRow key={s.id} s={s} q={(b) => b.eq("is_best_seller", true).order("sales_count", { ascending: false })} />;
      case "offers": return <ProductRow key={s.id} s={s} q={(b) => b.not("sale_price", "is", null)} />;
      case "trending": return <ProductRow key={s.id} s={s} q={(b) => b.order("sales_count", { ascending: false })} />;
      case "collections": return <ProductRow key={s.id} s={s} q={(b) => b.eq("is_featured", true)} />;
      case "reviews": return <Reviews key={s.id} s={s} />;
      case "newsletter": return <Newsletter key={s.id} s={s} />;
      case "gallery": return <Gallery key={s.id} s={s} />;
      default: return null;
    }
  };
  return (<><Helmet><title>{store.name}</title><meta name="description" content={store.tagline} /></Helmet>
    {sections === null ? <p className="p-10 text-center text-sm">Loading…</p> : sections.map(render)}</>);
}
