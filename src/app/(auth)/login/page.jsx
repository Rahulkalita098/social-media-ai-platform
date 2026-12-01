"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { errorMessage } from "@/lib/api";
import Field from "@/components/ui/Field";

// Only same-site relative paths are allowed, to prevent open-redirect via ?next=
const safeNext = (n) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard");

export default function LoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const next = () => safeNext(new URLSearchParams(window.location.search).get("next"));
  useEffect(() => { if (user) router.replace(next()); }, [user]); // eslint-disable-line

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await login(form.email, form.password); router.replace(next()); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <h1 className="text-2xl font-medium">Welcome back</h1>
      {error && <div role="alert" className="ds-well p-3 text-sm" style={{ color: "var(--c-err)" }}>{error}</div>}
      <Field id="email" label="Email" type="email" autoComplete="email" required
             value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <Field id="password" label="Password" type="password" autoComplete="current-password" required
             value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      <button className="ds-btn ds-btn-primary w-full" disabled={busy}>
        {busy ? <span className="loading loading-spinner loading-sm" /> : "Log in"}
      </button>
      <p className="text-sm text-center" style={{ color: "var(--muted)" }}>
        No account? <Link href="/register" className="underline" style={{ color: "var(--accent)" }}>Create one</Link>
      </p>
      <p className="text-xs text-center" style={{ color: "var(--muted)" }}>
        Demo mode: demo@smp.dev / Password123!
      </p>
    </form>
  );
}
