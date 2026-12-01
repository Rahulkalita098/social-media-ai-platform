"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Bell,
  Check,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Hourglass,
} from "lucide-react";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/lib/insightsApi";

const TYPE_STYLE = {
  PUBLISHING_FAILURE: { icon: AlertTriangle, color: "var(--c-err)" },
  TOKEN_EXPIRING: { icon: Clock, color: "var(--c-warn)" },
  APPROVAL_REQUEST: { icon: Hourglass, color: "var(--c-info)" },
  PUBLISHING_SUCCESS: { icon: CheckCircle2, color: "var(--c-ok)" },
};

export default function NotificationsPage() {
  const params = useParams();
  const wid = Number(params?.workspaceId);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!wid) return;
    setLoading(true);
    try {
      const data = await getNotifications(wid);
      setItems(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [wid]);

  const handleRead = async (id) => {
    await markNotificationRead(wid, id);
    await load();
  };

  const handleReadAll = async () => {
    await markAllNotificationsRead(wid);
    await load();
  };

  const unreadCount = items.filter((i) => !i.read).length;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-medium">Notifications</h1>
            {unreadCount > 0 && (
              <span className="pill" style={{ color: "var(--accent-text)" }}>
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Publishing alerts, approval requests, and OAuth token expiration
            warnings.
          </p>
        </div>

        {unreadCount > 0 && (
          <button onClick={handleReadAll} className="ds-btn">
            <Check size={16} /> Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <span
          className="loading loading-spinner loading-md"
          aria-label="Loading notifications"
        />
      ) : items.length === 0 ? (
        <div
          className="ds-panel p-8 text-center text-sm"
          style={{ color: "var(--muted)" }}
        >
          You&apos;re all caught up! No notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => {
            const meta = TYPE_STYLE[n.type] || {
              icon: Bell,
              color: "var(--accent)",
            };
            const Icon = meta.icon;
            return (
              <div
                key={n.id}
                className="ds-panel p-4 flex items-start justify-between gap-4"
                style={{
                  borderColor: n.read ? "var(--border)" : "var(--accent)",
                  opacity: n.read ? 0.78 : 1,
                }}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className="ds-well grid place-items-center w-10 h-10 shrink-0"
                    style={{ color: meta.color }}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold">{n.title}</h2>
                      {!n.read && (
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ background: "var(--accent)" }}
                        />
                      )}
                    </div>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                      {n.message}
                    </p>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                {!n.read && (
                  <button
                    onClick={() => handleRead(n.id)}
                    className="ds-btn !py-1 !px-2.5 text-xs shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
