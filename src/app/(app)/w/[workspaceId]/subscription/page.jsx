"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CreditCard, Check } from "lucide-react";
import { getWorkspaceSubscription } from "@/lib/insightsApi";

const PLANS = [
  {
    code: "STARTER",
    name: "Starter",
    price: "₹0 / mo",
    desc: "For solo founders testing automated scheduling.",
    features: [
      "2 Workspaces",
      "3 Social Accounts",
      "25 AI Generations / mo",
      "2 Team Members",
    ],
  },
  {
    code: "PRO_AGENCY",
    name: "Pro Growth",
    price: "₹2,499 / mo",
    desc: "For growing brands and boutique agencies.",
    features: [
      "10 Workspaces",
      "15 Social Accounts",
      "150 AI Generations / mo",
      "Approval Workflows & Analytics",
    ],
  },
  {
    code: "ENTERPRISE",
    name: "Agency Scale",
    price: "₹6,999 / mo",
    desc: "Unlimited workspaces, custom roles & priority support.",
    features: [
      "Unlimited Workspaces",
      "50 Social Accounts",
      "1,000 AI Generations / mo",
      "Audit Logs & SLA Support",
    ],
  },
];

export default function SubscriptionPage() {
  const { workspaceId } = useParams();
  const wid = Number(workspaceId);
  const [sub, setSub] = useState(null);

  useEffect(() => {
    if (wid) getWorkspaceSubscription(wid).then(setSub);
  }, [wid]);

  if (!sub)
    return (
      <span
        className="loading loading-spinner loading-lg"
        aria-label="Loading subscription"
      />
    );

  const usageRows = [
    { label: "Workspaces", ...sub.usage.workspaces },
    { label: "Connected Social Accounts", ...sub.usage.socialAccounts },
    {
      label: "AI Content Generations (Monthly)",
      ...sub.usage.aiGenerationsMonth,
    },
    { label: "Team Members", ...sub.usage.teamMembers },
  ];

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-medium">Subscription & Quotas</h1>
            <span className="pill" style={{ color: "var(--c-ok)" }}>
              {sub.planName} • {sub.status}
            </span>
          </div>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Monitor monthly resource quotas and manage your SaaS billing tier.
          </p>
        </div>
      </div>

      {/* Quota Usage Bars */}
      <section className="ds-panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium flex items-center gap-2">
            <CreditCard size={18} style={{ color: "var(--accent)" }} /> Current
            Plan Usage
          </h2>
          {sub.renewsAt && (
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              Renews on {new Date(sub.renewsAt).toLocaleDateString()}
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {usageRows.map((u) => {
            const pct = Math.min(100, Math.round((u.used / u.limit) * 100));
            return (
              <div key={u.label} className="ds-well p-4 space-y-2">
                <div className="flex justify-between text-xs font-medium">
                  <span>{u.label}</span>
                  <span>
                    {u.used} / {u.limit}
                  </span>
                </div>
                <div
                  className="w-full h-2 rounded-full overflow-hidden"
                  style={{ background: "var(--border)" }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, background: "var(--accent)" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Plan Tiers */}
      <div className="grid md:grid-cols-3 gap-5">
        {PLANS.map((plan) => {
          const isCurrent = plan.code === sub.planCode;
          return (
            <div
              key={plan.code}
              className="ds-panel p-6 flex flex-col justify-between gap-6"
              style={{
                borderColor: isCurrent ? "var(--accent)" : "var(--border)",
              }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium">{plan.name}</h3>
                  {isCurrent && (
                    <span
                      className="pill"
                      style={{ color: "var(--accent-text)" }}
                    >
                      Current
                    </span>
                  )}
                </div>
                <div className="text-2xl font-bold">{plan.price}</div>
                <p className="text-xs" style={{ color: "var(--muted)" }}>
                  {plan.desc}
                </p>
                <ul className="space-y-2 pt-2 text-xs">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check size={14} style={{ color: "var(--c-ok)" }} /> {f}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                disabled={isCurrent}
                className={`ds-btn w-full ${isCurrent ? "" : "ds-btn-primary"}`}
              >
                {isCurrent ? "Active Plan" : "Upgrade Plan (Billing V2)"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
