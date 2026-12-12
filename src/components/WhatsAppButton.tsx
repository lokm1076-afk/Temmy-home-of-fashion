import { useLocation } from "react-router-dom";
import { useSettings } from "../context/Providers";
import { waLink } from "../lib/supabase";

export default function WhatsAppButton() {
  const { store, social } = useSettings();
  const loc = useLocation();
  const wa = social.find((s) => s.platform === "whatsapp");
  if (wa && !wa.is_enabled) return null;
  const number = store.whatsapp;
  if (!number) return null;
  const onProduct = loc.pathname.startsWith("/product/");
  const text = onProduct
    ? `Hello ${store.name ?? ""}, I have a question about this item: ${window.location.href}`
    : `Hello ${store.name ?? ""}, I'd like some help with an order.`;
  return (
    <a href={waLink(number, text)} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"
       className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl transition hover:scale-105">
      <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current"><path d="M12 2a10 10 0 00-8.600 15L2 22l5.200-1.400A10 10 0 1012 2zm5.200 14c-.2.600-1.300 1.200-1.800 1.200-.5.100-1 .2-3.300-.7-2.800-1.100-4.500-4-4.700-4.200-.1-.2-1.100-1.500-1.100-2.800s.7-2 1-2.300c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.300 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.900.9c.3.1.5.2.5.3.1.2.1.6-.1 1z" /></svg>
    </a>
  );
}
