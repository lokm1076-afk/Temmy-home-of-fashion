import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase, naira } from "../lib/supabase";
import type { Product } from "../lib/types";

export default function SearchBox() {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Product[]>([]);
  const nav = useNavigate();

  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase.from("products").select("id,name,slug,price,sale_price,images")
        .eq("status", "active").ilike("name", `%${q.trim().replace(/[%_]/g, "")}%`).limit(5);
      setRes((data as Product[]) ?? []);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <form className="relative w-full" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { nav(`/shop?q=${encodeURIComponent(q.trim())}`); setRes([]); } }}>
      <input className="input pr-10" placeholder="Search dresses, sets, bags…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
      {res.length > 0 && (
        <ul className="absolute z-40 mt-2 w-full overflow-hidden rounded-2xl border border-ink/10 bg-card shadow-xl">
          {res.map((p) => (
            <li key={p.id}>
              <Link to={`/product/${p.slug}`} onClick={() => { setRes([]); setQ(""); }} className="flex items-center gap-3 p-3 hover:bg-sand">
                <img src={p.images[0]} alt="" className="h-12 w-10 rounded object-cover" />
                <span className="flex-1 text-sm">{p.name}</span>
                <span className="text-sm font-medium">{naira(p.sale_price ?? p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
