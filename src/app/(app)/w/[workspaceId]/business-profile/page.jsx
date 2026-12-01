"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getBusinessProfile, updateBusinessProfile, errorMessage } from "@/lib/api";
import { canEditContent } from "@/lib/permissions";
import { useToast } from "@/components/ui/Toast";
import Field from "@/components/ui/Field";

const TONES = ["Professional", "Friendly", "Playful", "Luxury", "Bold", "Informative"];

function validate(f) {
  const e = {};
  if (f.website) {
    try { const u = new URL(f.website); if (!["http:", "https:"].includes(u.protocol)) throw 0; }
    catch { e.website = "Enter a full URL starting with http:// or https://"; }
  }
  if (f.description.length > 1500) e.description = "Keep the description under 1500 characters.";
  return e;
}

export default function BusinessProfilePage() {
  const { workspaceId } = useParams();
  const wid = Number(workspaceId);
  const { active } = useWorkspace();
  const toast = useToast();
  const readOnly = !canEditContent(active?.role);

  const [initial, setInitial] = useState(null);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(null); setLoadError(null);
    getBusinessProfile(wid).then((p) => { setInitial(p); setForm(p); }).catch((e) => setLoadError(errorMessage(e)));
  }, [wid]);

  if (loadError) return <div role="alert" className="ds-panel p-5" style={{ color: "var(--c-err)" }}>{loadError}</div>;
  if (!form) return <span className="loading loading-spinner loading-lg" aria-label="Loading" />;

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const common = (k) => ({ value: form[k], onChange: set(k), disabled: readOnly, error: errors[k] });

  async function onSubmit(e) {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try { const saved = await updateBusinessProfile(wid, form); setInitial(saved); setForm(saved); toast("Business profile saved."); }
    catch (err) { toast(errorMessage(err), "error"); }
    finally { setBusy(false); }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8 max-w-4xl" noValidate>
      <div>
        <h1 className="text-2xl font-medium">Business Profile</h1>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          {active?.name}. The AI Content Studio reads this profile, so more detail gives more relevant results.
        </p>
      </div>

      {readOnly && <div role="status" className="ds-well p-3 text-sm" style={{ color: "var(--c-warn)" }}>You have view-only access to this workspace.</div>}

      <section className="ds-panel p-6 space-y-5" aria-labelledby="basics">
        <h2 id="basics" className="font-medium text-lg">Business basics</h2>
        <div className="grid sm:grid-cols-2 gap-5">
          <Field id="industry" label="Industry" {...common("industry")} />
          <Field id="location" label="Location" {...common("location")} />
          <div className="sm:col-span-2"><Field id="website" label="Website" type="url" placeholder="https://" {...common("website")} /></div>
          <div className="sm:col-span-2">
            <Field id="description" as="textarea" rows={4} label="Business description" {...common("description")}
                   hint={`${form.description.length}/1500`} />
          </div>
        </div>
      </section>

      <section className="ds-panel p-6 space-y-5" aria-labelledby="brand">
        <h2 id="brand" className="font-medium text-lg">Audience and brand</h2>
        <div className="grid sm:grid-cols-2 gap-5">
          <Field id="targetAudience" as="textarea" rows={3} label="Target audience" {...common("targetAudience")} />
          <Field id="brandTone" as="select" label="Brand tone" {...common("brandTone")}>
            <option value="">Select a tone</option>
            {TONES.map((t) => <option key={t}>{t}</option>)}
          </Field>
          <div className="sm:col-span-2">
            <Field id="brandGuidelines" as="textarea" rows={3} label="Brand guidelines" hint="Words to use or avoid, hashtag style, topics to stay away from."
                   {...common("brandGuidelines")} />
          </div>
        </div>
      </section>

      <section className="ds-panel p-6 space-y-5" aria-labelledby="offer">
        <h2 id="offer" className="font-medium text-lg">Products and services</h2>
        <Field id="productsServices" as="textarea" rows={3} label="What do you offer?" {...common("productsServices")} />
        <p className="text-xs" style={{ color: "var(--muted)" }}>Logo upload arrives with the media library in a later step.</p>
      </section>

      {!readOnly && (
        <div className="flex items-center gap-4">
          <button className="ds-btn ds-btn-primary" disabled={!dirty || busy}>
            {busy ? <span className="loading loading-spinner loading-sm" /> : "Save changes"}
          </button>
          {dirty && !busy && <span className="text-sm" style={{ color: "var(--muted)" }}>Unsaved changes</span>}
        </div>
      )}
    </form>
  );
}
