import { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { useSettings, useAuth } from "../context/Providers";
import { useCart } from "../store/cart";
import SearchBox from "./SearchBox";
import SocialIcons from "./SocialIcons";
import WhatsAppButton from "./WhatsAppButton";

export default function Layout() {
  const { store, menu } = useSettings();
  const { session, isAdmin } = useAuth();
  const count = useCart((s) => s.count());
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen">
      {store.announcement && <div className="bg-ink px-4 py-2 text-center text-xs text-white">{store.announcement}</div>}
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-sand/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
          <Link to="/" className="font-display text-xl font-semibold tracking-wide">
            {store.logo_url ? <img src={store.logo_url} alt={store.name} className="h-8" /> : store.name}
          </Link>
          <nav className="ml-6 hidden gap-6 text-sm md:flex">
            {menu.map((m) => <Link key={m.href} to={m.href} className="hover:text-blush">{m.label}</Link>)}
          </nav>
          <div className="ml-auto hidden w-72 md:block"><SearchBox /></div>
          <SocialIcons place="header" className="hidden lg:flex" />
          <Link to={session ? "/account" : "/login"} aria-label="Account">👤</Link>
          {isAdmin && <Link to="/admin" className="text-xs underline">Admin</Link>}
          <Link to="/cart" aria-label="Cart" className="relative">🛍
            {count > 0 && <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-blush px-1 text-[10px] text-white">{count}</span>}
          </Link>
        </div>
        <div className="px-4 pb-3 md:hidden"><SearchBox /></div>
        {open && (
          <nav className="flex flex-col gap-3 border-t border-ink/10 px-4 py-4 text-sm md:hidden">
            {menu.map((m) => <Link key={m.href} to={m.href} onClick={() => setOpen(false)}>{m.label}</Link>)}
          </nav>
        )}
      </header>
      <main><Outlet /></main>
      <footer className="mt-20 bg-ink px-4 py-12 text-sm text-white/80">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
          <div><h4 className="mb-2 font-display text-lg text-white">{store.name}</h4><p>{store.tagline}</p><SocialIcons place="footer" className="mt-4" /></div>
          <div><h4 className="mb-2 text-white">Shop</h4><ul className="space-y-1">{menu.map((m) => <li key={m.href}><Link to={m.href}>{m.label}</Link></li>)}</ul></div>
          <div><h4 className="mb-2 text-white">Contact</h4>
            <p>{store.address}</p><p>{store.phone}</p><p>{store.email}</p>
            <p className="mt-3 space-x-3"><Link to="/page/privacy">Privacy</Link><Link to="/page/terms">Terms</Link></p></div>
        </div>
      </footer>
      <WhatsAppButton />
    </div>
  );
}
