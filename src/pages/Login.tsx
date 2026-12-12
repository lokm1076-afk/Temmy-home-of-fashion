import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase, isValidPhone } from "../lib/supabase";

export default function Login() {
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [f, setF] = useState({ email: "", password: "", name: "", phone: "" });
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(""); setBusy(true);
    if (mode === "register") {
      if (f.phone && !isValidPhone(f.phone)) { setMsg("Enter a valid Nigerian phone number."); setBusy(false); return; }
      if (f.password.length < 8) { setMsg("Password must be at least 8 characters."); setBusy(false); return; }
      const { data, error } = await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.name, phone: f.phone } } });
      if (error) setMsg(error.message); else if (data.session) nav("/account"); else setMsg("Check your email to confirm your account.");
    } else if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password });
      if (error) setMsg("Incorrect email or password."); else nav("/account");
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: window.location.origin + "/account" });
      setMsg(error ? error.message : "Password reset link sent.");
    }
    setBusy(false);
  };
  return (
    <div className="mx-auto max-w-sm px-4 py-12"><h1 className="mb-6 text-3xl">{mode === "login" ? "Log in" : mode === "register" ? "Create account" : "Reset password"}</h1>
      <form onSubmit={submit} className="space-y-3">
        {mode === "register" && (<><input className="input" required placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className="input" placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></>)}
        <input className="input" type="email" required placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        {mode !== "reset" && <input className="input" type="password" required placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />}
        <button className="btn-dark w-full" disabled={busy}>{busy ? "Please wait…" : "Continue"}</button></form>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
      <div className="mt-5 flex justify-between text-sm">
        <button className="underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create an account" : "Back to log in"}</button>
        {mode === "login" && <button className="underline" onClick={() => setMode("reset")}>Forgot password?</button>}</div>
      <p className="mt-6 text-xs text-ink/50">Guests can also <Link className="underline" to="/shop">shop without an account</Link>.</p></div>);
}
