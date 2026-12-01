"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { errorMessage } from "@/lib/api";
import Field from "@/components/ui/Field";

// Client checks are for convenience only. The backend validation is authoritative.
function validate(f) {
  const e = {};
  if (f.fullName.trim().length < 2) e.fullName = "Enter your full name.";
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email address.";
  if (f.password.length < 8) e.password = "Use at least 8 characters.";
  if (f.confirm !== f.password) e.confirm = "Passwords do not match.";
  return e;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    const v = validate(form);
    setErrors(v); setFormError(null);
    if (Object.keys(v).length) return;
    setBusy(true);
    try { await register({ fullName: form.fullName.trim(), email: form.email, password: form.password }); router.replace("/dashboard"); }
    catch (err) { setFormError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <h1 className="text-2xl font-medium">Create your account</h1>
      {formError && <div role="alert" className="ds-well p-3 text-sm" style={{ color: "var(--c-err)" }}>{formError}</div>}
      <Field id="fullName" label="Full name" autoComplete="name" value={form.fullName} onChange={set("fullName")} error={errors.fullName} />
      <Field id="email" label="Email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} />
      <Field id="password" label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")}
             error={errors.password} hint="At least 8 characters." />
      <Field id="confirm" label="Confirm password" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} error={errors.confirm} />
      <button className="ds-btn ds-btn-primary w-full" disabled={busy}>
        {busy ? <span className="loading loading-spinner loading-sm" /> : "Create account"}
      </button>
      <p className="text-sm text-center" style={{ color: "var(--muted)" }}>
        Already registered? <Link href="/login" className="underline" style={{ color: "var(--accent)" }}>Log in</Link>
      </p>
    </form>
  );
}
