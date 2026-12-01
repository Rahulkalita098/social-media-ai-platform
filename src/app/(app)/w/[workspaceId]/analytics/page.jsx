"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  BarChart3,
  TrendingUp,
  Users,
  MousePointerClick,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { getWorkspaceAnalytics } from "@/lib/insightsApi";

export default function AnalyticsPage() {
  const { workspaceId } = useParams();
  const wid = Number(workspaceId);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!wid) return;
    setLoading(true);
    getWorkspaceAnalytics(wid)
      .then(setData)
      .finally(() => setLoading(false));
  }, [wid]);

  if (loading || !data) {
    return (
      <span
        className="loading loading-spinner loading-lg"
        aria-label="Loading analytics"
      />
    );
  }

  const maxActivity = Math.max(
    1,
    ...data.monthlyActivity.map((m) => m.published + m.scheduled),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-medium">Analytics & Performance</h1>
            {data.dataSource === "DEMO_SIMULATED" && (
              <span className="pill" style={{ color: "var(--c-warn)" }}>
                Simulated Demo Metrics
              </span>
            )}
          </div>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Internal publishing throughput and platform engagement insights.
          </p>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="ds-panel p-5 space-y-3">
          <span
            className="ds-well grid place-items-center w-10 h-10"
            style={{ color: "var(--c-ok)" }}
          >
            <CheckCircle2 size={18} />
          </span>
          <div>
            <div className="text-2xl font-bold">{data.kpis.published}</div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              Published Posts (Internal)
            </div>
          </div>
        </div>

        <div className="ds-panel p-5 space-y-3">
          <span
            className="ds-well grid place-items-center w-10 h-10"
            style={{ color: "var(--c-info)" }}
          >
            <Users size={18} />
          </span>
          <div>
            <div className="text-2xl font-bold">
              {data.kpis.totalReach.toLocaleString()}
            </div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              Estimated Reach (Demo)
            </div>
          </div>
        </div>

        <div className="ds-panel p-5 space-y-3">
          <span
            className="ds-well grid place-items-center w-10 h-10"
            style={{ color: "var(--accent)" }}
          >
            <TrendingUp size={18} />
          </span>
          <div>
            <div className="text-2xl font-bold">
              {data.kpis.engagementRate}%
            </div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              Avg. Engagement Rate (Demo)
            </div>
          </div>
        </div>

        <div className="ds-panel p-5 space-y-3">
          <span
            className="ds-well grid place-items-center w-10 h-10"
            style={{ color: "var(--c-warn)" }}
          >
            <MousePointerClick size={18} />
          </span>
          <div>
            <div className="text-2xl font-bold">{data.kpis.clicks}</div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              Link Clicks (Demo)
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Monthly Publishing Activity Bar Chart */}
        <section className="ds-panel p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium flex items-center gap-2">
              <BarChart3 size={18} style={{ color: "var(--accent)" }} /> Monthly
              Publishing Activity
            </h2>
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              Last 6 months
            </span>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-48 pt-4">
            {data.monthlyActivity.map((m) => {
              const total = m.published + m.scheduled;
              const pct = Math.round((total / maxActivity) * 100);
              return (
                <div
                  key={m.month}
                  className="flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-xs font-medium">{total}</span>
                  <div className="w-full ds-well overflow-hidden flex flex-col justify-end h-32 p-1">
                    <div
                      className="w-full rounded-md transition-all"
                      style={{
                        height: `${Math.max(10, pct)}%`,
                        background: "var(--accent)",
                      }}
                      title={`${m.published} published, ${m.scheduled} scheduled`}
                    />
                  </div>
                  <span className="text-xs" style={{ color: "var(--muted)" }}>
                    {m.month}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Platform Breakdown */}
        <section className="ds-panel p-6 space-y-4">
          <h2 className="text-lg font-medium">Platform-Wise Performance</h2>
          <div className="overflow-x-auto">
            <table className="ds-table">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>API Status</th>
                  <th>Posts</th>
                  <th>Impressions</th>
                  <th>Engagements</th>
                </tr>
              </thead>
              <tbody>
                {data.platformBreakdown.map((row) => (
                  <tr key={row.platform}>
                    <td>
                      <span className="pill">{row.platform}</span>
                    </td>
                    <td>
                      <span
                        className="pill"
                        style={{
                          color: row.connected ? "var(--c-ok)" : "var(--muted)",
                        }}
                      >
                        {row.connected ? "Connected" : "Not connected"}
                      </span>
                    </td>
                    <td>{row.posts}</td>
                    <td>{row.impressions.toLocaleString()}</td>
                    <td className="font-medium">{row.engagements}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
