import { useSettings } from "../context/Providers";

const PATHS: Record<string, string> = {
  instagram: "M7 2h10a5 5 0 015 5v10a5 5 0 01-5 5H7a5 5 0 01-5-5V7a5 5 0 015-5zm5 5a5 5 0 100 10 5 5 0 000-10zm5.5-.8a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4z",
  facebook: "M14 8V6c0-1 .5-1.5 1.5-1.5H17V1h-3c-3 0-4.5 2-4.5 4.5V8H7v3.5h2.5V23H14V11.5h3L17.5 8z",
  tiktok: "M16 2h-3v13a3 3 0 11-3-3V9a6 6 0 106 6V8a7 7 0 004 1V6a4 4 0 01-4-4z",
  whatsapp: "M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm5.2 14c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.300 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.600-.1l1.900.9c.3.1.5.2.5.3.1.2.1.6-.1 1z",
  pinterest: "M12 2a10 10 0 00-3.6 19.300c-.1-.8-.2-2 0-2.900l1.200-5s-.3-.6-.3-1.500c0-1.400.8-2.400 1.800-2.400.9 0 1.300.6 1.300 1.400 0 .9-.5 2.100-.8 3.300-.2 1 .5 1.800 1.500 1.800 1.800 0 3.200-1.900 3.200-4.600 0-2.400-1.700-4.100-4.200-4.100a4.400 4.400 0 00-4.600 4.400c0 .9.300 1.800.8 2.300.1.100.1.200.1.300l-.3 1.100c0 .2-.1.200-.3.100-1.300-.6-2.100-2.500-2.100-4 0-3.300 2.400-6.300 6.900-6.300 3.600 0 6.400 2.600 6.400 6 0 3.600-2.300 6.500-5.400 6.500-1.100 0-2.100-.6-2.400-1.200l-.7 2.500c-.2.900-.9 2-1.300 2.700A10 10 0 1012 2z",
  x: "M18.200 2h3.300l-7.200 8.200L22.800 22h-6.600l-5.200-6.800L5 22H1.700l7.700-8.800L1.300 2h6.800l4.700 6.200L18.200 2zm-1.200 18h1.800L7.100 3.900H5.100L17 20z",
};

export default function SocialIcons({ place, className = "" }: { place: "header" | "footer" | "contact"; className?: string }) {
  const { social } = useSettings();
  const list = social.filter((s) => s.is_enabled && s.url && (place === "header" ? s.show_header : place === "footer" ? s.show_footer : s.show_contact));
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {list.map((s) => (
        <a key={s.platform} href={s.url!} target="_blank" rel="noopener noreferrer" aria-label={s.platform} className="opacity-80 transition hover:opacity-100">
          {s.icon_url ? <img src={s.icon_url} alt={s.platform} className="h-5 w-5" /> :
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d={PATHS[s.platform]} /></svg>}
        </a>
      ))}
    </div>
  );
}
