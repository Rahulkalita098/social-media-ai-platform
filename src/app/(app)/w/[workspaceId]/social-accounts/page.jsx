"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Facebook, Instagram, Linkedin, Youtube, MapPin, FlaskConical } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getSocialAccounts, startSocialConnect, disconnectSocialAccount, errorMessage } from "@/lib/api";
import { canManageWorkspace } from "@/lib/permissions";
import { useToast } from "@/components/ui/Toast";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

// `available` is false until a real provider integration exists. We never fake a connection.
const PROVIDERS = [
  { key: "MOCK", label: "Mock publisher", icon: FlaskConical, available: true, note: "Development and testing only. Publishes nowhere." },
  { key: "FACEBOOK", label: "Facebook Pages", icon: Facebook, available: false },
  { key: "INSTAGRAM", label: "Instagram", icon: Instagram, available: false },
  { key: "LINKEDIN", label: "LinkedIn", icon: Linkedin, available: false },
  { key: "YOUTUBE", label: "YouTube", icon: Youtube, available: false },
  { key: "GOOGLE_BUSINESS", label: "Google Business Profile", icon: MapPin, available: false },
];

const STATUS = {
  ACTIVE: { label: "Active", color: "var(--c-ok)" },
  EXPIRING_SOON: { label: "Expiring soon", color: "var(--c-warn)" },
  NEEDS_RECONNECT: { label: "Needs reconnect", color: "var(--c-err)" },
};

const fmt = (iso) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function SocialAccountsPage() {
  const { workspaceId } = useParams();
  const wid = Number(workspaceId);
  const { active } = useWorkspace();
  const toast = useToast();
  const canManage = canManageWorkspace(active?.role);

  const [accounts, setAccounts] = useState(null);
  const [error, setError] = useState(null);
  const [connecting, setConnecting] = useState(null);
  const [toRemove, setToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(() => {
    setError(null);
    return getSocialAccounts(wid).then(setAccounts).catch((e) => setError(errorMessage(e)));
  }, [wid]);

  useEffect(() => { setAccounts(null); load(); }, [load]);

  async function connect(provider) {
    setConnecting(provider);
    try {
      const res = await startSocialConnect(wid, provider);
      if (res.authUrl) { window.location.href = res.authUrl; return; } // real OAuth redirect
      await load();
      toast("Account connected.");
    } catch (e) { toast(errorMessage(e), "error"); }
    finally { setConnecting(null); }
  }

  async function remove() {
    setRemoving(true);
    try { await disconnectSocialAccount(wid, toRemove.id); setToRemove(null); await load(); toast("Account disconnected."); }
    catch (e) { toast(errorMessage(e), "error"); }
    finally { setRemoving(false); }
  }

  if (error) return <div role="alert" className="ds-panel p-5" style={{ color: "var(--c-err)" }}>{error}</div>;
  if (!accounts) return <span className="loading loading-spinner loading-lg" aria-label="Loading" />;

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-medium">Social Accounts</h1>
          <span className="pill" style={{ color: "var(--c-warn)" }}>Demo data</span>
        </div>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          Connect accounts through each platform&apos;s official sign-in. Platform integrations are marked Planned until they are built and approved.
        </p>
      </div>

      {!canManage && <div role="status" className="ds-well p-3 text-sm" style={{ color: "var(--c-warn)" }}>Only owners and admins can connect or disconnect accounts.</div>}

      <ul className="space-y-6">
        {PROVIDERS.map((p) => {
          const mine = accounts.filter((a) => a.provider === p.key);
          const Icon = p.icon;
          return (
            <li key={p.key} className="ds-panel p-6 space-y-4">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="ds-well grid place-items-center w-11 h-11 shrink-0" style={{ color: "var(--accent)" }}><Icon size={20} /></span>
                <div className="flex-1 min-w-0">
                  <h2 className="font-medium">{p.label}</h2>
                  {p.note && <p className="text-xs" style={{ color: "var(--muted)" }}>{p.note}</p>}
                </div>
                {p.available
                  ? <button className="ds-btn" disabled={!canManage || connecting === p.key} onClick={() => connect(p.key)}>
                      {connecting === p.key ? <span className="loading loading-spinner loading-sm" /> : "Connect account"}
                    </button>
                  : <span className="pill" style={{ color: "var(--muted)" }}>Planned</span>}
              </div>

              {mine.length > 0 && (
                <ul className="space-y-3">
                  {mine.map((a) => {
                    const st = STATUS[a.status] ?? STATUS.ACTIVE;
                    return (
                      <li key={a.id} className="ds-well p-4 flex items-center gap-4 flex-wrap">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{a.displayName}</div>
                          <div className="text-xs" style={{ color: "var(--muted)" }}>Access expires {fmt(a.tokenExpiresAt)}</div>
                        </div>
                        <span className="pill" style={{ color: st.color }}>{st.label}</span>
                        {a.status !== "ACTIVE" && p.available && canManage && <button className="ds-btn" onClick={() => connect(p.key)}>Reconnect</button>}
                        {canManage && <button className="ds-btn" style={{ color: "var(--c-err)" }} onClick={() => setToRemove(a)}>Disconnect</button>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      <ConfirmDialog open={!!toRemove} danger busy={removing} confirmLabel="Disconnect"
        title={`Disconnect ${toRemove?.displayName ?? ""}?`}
        message="Posts scheduled to this account will no longer publish. You can reconnect it later."
        onConfirm={remove} onCancel={() => setToRemove(null)} />
    </div>
  );
}
