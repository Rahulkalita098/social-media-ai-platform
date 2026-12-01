"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Plus } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { createWorkspace, errorMessage } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import Modal from "@/components/ui/Modal";
import Field from "@/components/ui/Field";
import EmptyState from "@/components/ui/EmptyState";

const TIMEZONES = ["Asia/Kolkata", "UTC", "Europe/London", "America/New_York", "America/Los_Angeles", "Asia/Singapore", "Australia/Sydney"];

export default function WorkspacesPage() {
  const { workspaces, activeId, loading, refresh, setActiveId } = useWorkspace();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", timezone: "Asia/Kolkata" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onCreate(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) { setError("Enter a workspace name (at least 2 characters)."); return; }
    setBusy(true); setError(null);
    try {
      const w = await createWorkspace({ name: form.name.trim(), timezone: form.timezone });
      await refresh();
      setActiveId(w.id);
      setOpen(false); setForm({ name: "", timezone: "Asia/Kolkata" });
      toast(`Workspace "${w.name}" created.`);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  const openWs = (id) => { setActiveId(id); router.push("/dashboard"); };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-medium">Workspaces</h1>
        <button className="ds-btn ds-btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> New workspace</button>
      </div>

      {loading ? <span className="loading loading-spinner loading-lg" aria-label="Loading" />
        : workspaces.length === 0 ? (
          <EmptyState icon={Briefcase} title="No workspaces yet" text="Create a workspace for each business or client you manage."
            action={<button className="ds-btn ds-btn-primary" onClick={() => setOpen(true)}>Create workspace</button>} />
        ) : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {workspaces.map((w) => (
              <li key={w.id} className="ds-panel p-6 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <span className="ds-well grid place-items-center w-11 h-11 shrink-0" style={{ color: "var(--accent)" }}><Briefcase size={20} /></span>
                  <div className="min-w-0">
                    <h2 className="font-medium truncate">{w.name}</h2>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>{w.timezone}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-auto">
                  <span className="pill">{w.role}</span>
                  {w.id === activeId
                    ? <span className="pill" style={{ color: "var(--c-ok)" }}>Active</span>
                    : <button className="ds-btn" onClick={() => openWs(w.id)}>Open</button>}
                </div>
              </li>
            ))}
          </ul>
        )}

      <Modal open={open} onClose={() => setOpen(false)} title="New workspace"
        footer={<>
          <button type="button" className="ds-btn" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
          <button type="submit" form="ws-form" className="ds-btn ds-btn-primary" disabled={busy}>
            {busy ? <span className="loading loading-spinner loading-sm" /> : "Create"}
          </button>
        </>}>
        <form id="ws-form" onSubmit={onCreate} className="space-y-4" noValidate>
          {error && <div role="alert" className="ds-well p-3 text-sm" style={{ color: "var(--c-err)" }}>{error}</div>}
          <Field id="ws-name" label="Business or client name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Field id="ws-tz" as="select" label="Timezone" hint="Scheduled posts use this timezone by default."
                 value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>
            {TIMEZONES.map((t) => <option key={t}>{t}</option>)}
          </Field>
        </form>
      </Modal>
    </div>
  );
}
