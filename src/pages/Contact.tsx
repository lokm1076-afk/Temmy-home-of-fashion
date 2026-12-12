import { useSettings } from "../context/Providers";
import SocialIcons from "../components/SocialIcons";
import { waLink } from "../lib/supabase";

export default function Contact() {
  const { store } = useSettings();
  return (
    <div className="mx-auto max-w-2xl px-4 py-10"><h1 className="mb-4 text-3xl">Contact us</h1>
      <div className="space-y-2 text-sm"><p>{store.address}</p>
        <p>Phone: <a className="underline" href={`tel:${store.phone}`}>{store.phone}</a></p>
        <p>Email: <a className="underline" href={`mailto:${store.email}`}>{store.email}</a></p></div>
      {store.whatsapp && <a className="btn mt-5 bg-[#25D366] text-white" target="_blank" rel="noopener noreferrer" href={waLink(store.whatsapp, `Hello ${store.name}, I need help.`)}>Chat with customer support</a>}
      <SocialIcons place="contact" className="mt-6" /></div>);
}
