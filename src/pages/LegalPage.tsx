import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function LegalPage() {
  const { key } = useParams();
  const [text, setText] = useState<string | null>(null);
  useEffect(() => { supabase.from("website_settings").select("value").eq("key", "legal").single().then(({ data }) => setText(data?.value?.[key ?? ""] ?? "Page not found.")); }, [key]);
  return <div className="mx-auto max-w-2xl px-4 py-10"><h1 className="mb-4 text-3xl capitalize">{key === "terms" ? "Terms & Conditions" : "Privacy Policy"}</h1><p className="whitespace-pre-line text-sm leading-relaxed">{text ?? "Loading…"}</p></div>;
}
