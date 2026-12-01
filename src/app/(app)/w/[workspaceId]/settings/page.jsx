"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Users, UserPlus, Shield } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { canManageWorkspace } from "@/lib/permissions";
import {
  getWorkspaceMembers,
  inviteWorkspaceMember,
  updateMemberRole,
} from "@/lib/insightsApi";

const ROLES = ["OWNER", "ADMIN", "EDITOR", "VIEWER"];

export default function WorkspaceSettingsPage() {
  const { workspaceId } = useParams();
  const wid = Number(workspaceId);
  const { workspaces } = useWorkspace();
  const workspace = workspaces.find((w) => w.id === wid);
  const isAdmin = canManageWorkspace(workspace?.role || "VIEWER");

  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("EDITOR");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const loadMembers = () =>
    getWorkspaceMembers(wid)
      .then(setMembers)
      .catch(() => {});

  useEffect(() => {
    if (wid) loadMembers();
  }, [wid]);

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await inviteWorkspaceMember(wid, { email: email.trim(), role });
      setEmail("");
      notify("Member added to workspace.");
      await loadMembers();
    } catch (err) {
      notify(err.message || "Could not add member.", "err");
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (memberId, nextRole) => {
    try {
      await updateMemberRole(wid, memberId, nextRole);
      notify("Role updated.");
      await loadMembers();
    } catch (err) {
      notify(err.message || "Role update failed.", "err");
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-medium">Workspace Settings & Team</h1>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          Manage workspace access control and role-based permissions for{" "}
          <strong>{workspace?.name}</strong>.
        </p>
      </div>

      {toast && (
        <div
          role="status"
          className="ds-sm px-4 py-3 text-sm font-medium"
          style={{
            color: toast.type === "err" ? "var(--c-err)" : "var(--c-ok)",
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Workspace Info */}
      <section className="ds-panel p-6 grid sm:grid-cols-3 gap-4">
        <div>
          <div
            className="text-xs uppercase tracking-wider"
            style={{ color: "var(--muted)" }}
          >
            Workspace Name
          </div>
          <div className="font-medium mt-1">{workspace?.name || "—"}</div>
        </div>
        <div>
          <div
            className="text-xs uppercase tracking-wider"
            style={{ color: "var(--muted)" }}
          >
            Default Timezone
          </div>
          <div className="font-medium mt-1">
            {workspace?.timezone || "Asia/Kolkata"}
          </div>
        </div>
        <div>
          <div
            className="text-xs uppercase tracking-wider"
            style={{ color: "var(--muted)" }}
          >
            Your Role
          </div>
          <div className="mt-1">
            <span className="pill" style={{ color: "var(--accent-text)" }}>
              {workspace?.role}
            </span>
          </div>
        </div>
      </section>

      {/* Invite Team Member */}
      {isAdmin && (
        <form onSubmit={handleInvite} className="ds-panel p-6 space-y-4">
          <div className="flex items-center gap-2 font-medium">
            <UserPlus size={18} style={{ color: "var(--accent)" }} />
            <span>Add Team Member</span>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="email"
              required
              placeholder="colleague@company.com"
              className="ds-input sm:col-span-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <select
              className="ds-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="ADMIN">ADMIN (Full control)</option>
              <option value="EDITOR">EDITOR (Create & submit)</option>
              <option value="VIEWER">VIEWER (Read-only)</option>
            </select>
          </div>
          <button
            disabled={busy}
            type="submit"
            className="ds-btn ds-btn-primary"
          >
            {busy ? "Adding..." : "Invite Member"}
          </button>
        </form>
      )}

      {/* Members Table */}
      <section className="ds-panel p-6 space-y-4">
        <div className="flex items-center gap-2 font-medium">
          <Users size={18} style={{ color: "var(--accent)" }} />
          <span>Workspace Members ({members.length})</span>
        </div>

        <div className="overflow-x-auto">
          <table className="ds-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="font-medium">{m.fullName}</td>
                  <td style={{ color: "var(--muted)" }}>{m.email}</td>
                  <td>
                    {isAdmin && m.role !== "OWNER" ? (
                      <select
                        aria-label={`Role for ${m.fullName}`}
                        className="ds-input !w-auto !py-1"
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.id, e.target.value)}
                      >
                        {ROLES.filter((r) => r !== "OWNER").map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className="pill inline-flex items-center gap-1"
                        style={{ color: "var(--accent-text)" }}
                      >
                        <Shield size={12} /> {m.role}
                      </span>
                    )}
                  </td>
                  <td className="text-xs" style={{ color: "var(--muted)" }}>
                    {new Date(m.joinedAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
