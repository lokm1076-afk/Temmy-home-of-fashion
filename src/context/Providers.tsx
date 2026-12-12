import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import type { SocialLink } from "../lib/types";

interface Settings { store: any; theme: any; payments: any; menu: { label: string; href: string }[]; pixels: any; social: SocialLink[]; ready: boolean }
const SettingsCtx = createContext<Settings>({ store: {}, theme: {}, payments: {}, menu: [], pixels: {}, social: [], ready: false });
export const useSettings = () => useContext(SettingsCtx);

interface AuthState { session: Session | null; isAdmin: boolean; loading: boolean }
const AuthCtx = createContext<AuthState>({ session: null, isAdmin: false, loading: true });
export const useAuth = () => useContext(AuthCtx);

export function Providers({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>({ store: {}, theme: {}, payments: {}, menu: [], pixels: {}, social: [], ready: false });
  const [auth, setAuth] = useState<AuthState>({ session: null, isAdmin: false, loading: true });

  useEffect(() => {
    (async () => {
      const [{ data: rows }, { data: social }] = await Promise.all([
        supabase.from("website_settings").select("key,value"),
        supabase.from("social_links").select("*"),
      ]);
      const m = Object.fromEntries((rows ?? []).map((r: any) => [r.key, r.value]));
      setSettings({ store: m.store ?? {}, theme: m.theme ?? {}, payments: m.payments ?? {}, menu: m.menu ?? [], pixels: m.pixels ?? {}, social: social ?? [], ready: true });
      const t = m.theme ?? {};
      const root = document.documentElement.style;
      if (t.primary) root.setProperty("--c-primary", rgb(t.primary));
      if (t.accent) root.setProperty("--c-accent", rgb(t.accent));
      if (t.background) root.setProperty("--c-bg", rgb(t.background));
      if (t.surface) root.setProperty("--c-surface", rgb(t.surface));
      if (m.store?.name) document.title = m.store.name;
      initPixels(m.pixels ?? {});
    })();
  }, []);

  useEffect(() => {
    const load = async (session: Session | null) => {
      let isAdmin = false;
      if (session) {
        const { data } = await supabase.from("profiles").select("role").eq("id", session.user.id).single();
        isAdmin = data?.role === "admin";
      }
      setAuth({ session, isAdmin, loading: false });
    };
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => load(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  return <SettingsCtx.Provider value={settings}><AuthCtx.Provider value={auth}>{children}</AuthCtx.Provider></SettingsCtx.Provider>;
}

function initPixels(p: { meta_pixel_id?: string; tiktok_pixel_id?: string }) {
  const w = window as any;
  if (p.meta_pixel_id && !w.fbq) {
    const s = document.createElement("script");
    s.innerHTML = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${p.meta_pixel_id.replace(/\W/g, "")}');fbq('track','PageView');`;
    document.head.appendChild(s);
  }
  if (p.tiktok_pixel_id && !w.ttq) {
    const s = document.createElement("script");
    const id = p.tiktok_pixel_id.replace(/\W/g, "");
    s.innerHTML = `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._t=ttq._t||{};ttq._t[e]=+new Date;var o=document.createElement("script");o.type="text/javascript";o.async=!0;o.src=n+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${id}');ttq.page()}(window,document,'ttq');`;
    document.head.appendChild(s);
  }
}

export const track = (event: string, data?: object) => {
  const w = window as any;
  try { w.fbq?.("track", event, data); w.ttq?.track(event, data); } catch { /* ignore */ }
};

function rgb(h: string) {
  const m = h.replace("#", "").match(/.{2}/g);
  return m ? m.slice(0, 3).map((x) => parseInt(x, 16)).join(" ") : h;
}
