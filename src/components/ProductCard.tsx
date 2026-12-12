import { Link } from "react-router-dom";
import { naira } from "../lib/supabase";
import type { Product } from "../lib/types";

export default function ProductCard({ p }: { p: Product }) {
  const sale = p.sale_price != null && p.sale_price < p.price;
  const stock = (p.product_variants ?? []).reduce((t, v) => t + v.stock, 0);
  const soldOut = p.status === "out_of_stock" || (p.product_variants && stock === 0);
  return (
    <Link to={`/product/${p.slug}`} className="group block fade-in">
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-card">
        <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute left-3 top-3 flex flex-col gap-1">
          {p.is_new && <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase">New</span>}
          {sale && <span className="rounded-full bg-blush px-2 py-0.5 text-[10px] font-semibold uppercase text-white">Sale</span>}
        </div>
        {soldOut && <div className="absolute inset-0 grid place-items-center bg-white/60 text-sm font-medium">Sold out</div>}
      </div>
      <h3 className="mt-3 line-clamp-1 font-sans text-sm font-medium">{p.name}</h3>
      <p className="text-sm">
        {sale ? (<><span className="font-semibold">{naira(p.sale_price!)}</span> <span className="text-ink/45 line-through">{naira(p.price)}</span></>) : naira(p.price)}
      </p>
    </Link>
  );
}
