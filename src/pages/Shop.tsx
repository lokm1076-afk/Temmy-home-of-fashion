import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase, naira } from "../lib/supabase";
import type { Category, Product } from "../lib/types";
import ProductCard from "../components/ProductCard";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState(0);

  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const size = params.get("size") ?? "";
  const color = params.get("color") ?? "";
  const max = Number(params.get("max") ?? 0);
  const inStock = params.get("stock") === "1";
  const sort = params.get("sort") ?? "newest";

  const set = (k: string, v: string) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p, { replace: true }); };

  useEffect(() => { supabase.from("categories").select("*").eq("is_active", true).order("sort_order").then(({ data }) => setCats(data ?? [])); }, []);

  useEffect(() => {
    setProducts(null);
    (async () => {
      let query = supabase.from("products").select("*, product_variants(id,stock,size,color,product_id)").eq("status", "active");
      if (q) query = query.ilike("name", `%${q.replace(/[%_]/g, "")}%`);
      if (category) {
        const c = cats.find((x) => x.slug === category);
        if (category === "new-arrivals") query = query.eq("is_new", true);
        else if (category === "sale") query = query.not("sale_price", "is", null);
        else if (c) query = query.eq("category_id", c.id);
      }
      if (sort === "price_asc") query = query.order("price", { ascending: true });
      else if (sort === "price_desc") query = query.order("price", { ascending: false });
      else if (sort === "popular" || sort === "best") query = (sort === "best" ? query.eq("is_best_seller", true) : query).order("sales_count", { ascending: false });
      else query = query.order("created_at", { ascending: false });
      const { data } = await query;
      const list = (data as Product[]) ?? [];
      setColors([...new Set(list.flatMap((p) => (p.product_variants ?? []).map((v) => v.color)))].sort());
      setMaxPrice(Math.max(0, ...list.map((p) => p.sale_price ?? p.price)));
      setProducts(list);
    })();
  }, [q, category, sort, cats.length]);

  const shown = useMemo(() => (products ?? []).filter((p) => {
    const v = p.product_variants ?? [];
    if (size && !v.some((x) => x.size === size && x.stock > 0)) return false;
    if (color && !v.some((x) => x.color === color && x.stock > 0)) return false;
    if (max && (p.sale_price ?? p.price) > max) return false;
    if (inStock && !v.some((x) => x.stock > 0)) return false;
    return true;
  }), [products, size, color, max, inStock]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-3xl">{q ? `Results for “${q}”` : cats.find((c) => c.slug === category)?.name ?? "Shop All"}</h1>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-6">
        <select className="input" value={category} onChange={(e) => set("category", e.target.value)} aria-label="Category">
          <option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
        <select className="input" value={size} onChange={(e) => set("size", e.target.value)} aria-label="Size">
          <option value="">Any size</option>{SIZES.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" value={color} onChange={(e) => set("color", e.target.value)} aria-label="Colour">
          <option value="">Any colour</option>{colors.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="input" value={max || ""} onChange={(e) => set("max", e.target.value)} aria-label="Max price">
          <option value="">Any price</option>
          {[20000, 40000, 60000, 100000].map((n) => <option key={n} value={n}>Up to {naira(n)}</option>)}</select>
        <select className="input" value={sort} onChange={(e) => set("sort", e.target.value)} aria-label="Sort">
          <option value="newest">Newest</option><option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option><option value="popular">Most popular</option><option value="best">Best sellers</option></select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={inStock} onChange={(e) => set("stock", e.target.checked ? "1" : "")} />In stock only</label>
      </div>
      {products === null ? <p className="text-sm">Loading…</p> : shown.length === 0 ?
        <p className="py-16 text-center text-sm">No products match your filters.</p> :
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{shown.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
    </div>
  );
}
