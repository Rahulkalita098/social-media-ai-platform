"use client";
import { useEffect, useState } from "react";
import { FileText, CheckCircle2, Clock, Hourglass, AlertTriangle } from "lucide-react";
import { getDashboardSummary } from "@/lib/api";
import { useWorkspace } from "@/context/WorkspaceContext";

const STATS = [
  { key: "posts", label: "Total posts", icon: FileText, color: "var(--accent)" },
  { key: "published", label: "Published", icon: CheckCircle2, color: "var(--c-ok)" },
  { key: "scheduled", label: "Scheduled", icon: Clock, color: "var(--c-info)" },
  { key: "pendingApproval", label: "Pending approval", icon: Hourglass, color: "var(--c-warn)" },
  { key: "failed", label: "Failed", icon: AlertTriangle, color: "var(--c-err)" },
];

export default function DashboardPage() {
  const { activeId } = useWorkspace();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!activeId) return;
    setData(null);
    getDashboardSummary(activeId).then(setData).catch(() => setError("Could not load dashboard."));
  }, [activeId]);

  if (error) return <div role="alert" className="ds-panel p-5" style={{ color: "var(--c-err)" }}>{error}</div>;
  if (!data) return <span className="loading loading-spinner loading-lg" aria-label="Loading" />;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-medium">Dashboard</h1>
        {data.source === "mock" && <span className="pill" style={{ color: "var(--c-warn)" }}>Demo data</span>}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
        {STATS.map(({ key, label, icon: Icon, color }) => (
          <div key={key} className="ds-panel p-5 flex flex-col gap-4">
            <span className="ds-well grid place-items-center w-11 h-11" style={{ color }}>
              <Icon size={20} />
            </span>
            <div>
              <div className="text-3xl font-bold">{data.totals[key]}</div>
              <div className="text-sm" style={{ color: "var(--muted)" }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <section className="ds-panel p-6">
        <h2 className="text-lg font-medium mb-4">Upcoming posts</h2>
        {data.upcoming.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>Nothing scheduled yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="ds-table">
              <thead><tr><th>Title</th><th>Platform</th><th>When</th><th>Status</th></tr></thead>
              <tbody>
                {data.upcoming.map((p) => (
                  <tr key={p.id}>
                    <td>{p.title}</td>
                    <td><span className="pill">{p.platform}</span></td>
                    <td style={{ color: "var(--muted)" }}>{new Date(p.scheduledAt).toLocaleString()}</td>
                    <td><span className="pill" style={{ color: "var(--c-info)" }}>{p.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
