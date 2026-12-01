"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldAlert,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { canManageWorkspace } from "@/lib/permissions";
import { getPosts, getPublishingLogs, retryFailedPost } from "@/lib/contentApi";

export default function PublishingHistoryPage() {
  const { workspaceId } = useParams();
  const wid = Number(workspaceId);
  const { workspaces } = useWorkspace();
  const role = workspaces.find((w) => w.id === wid)?.role || "VIEWER";
  const canRetry = canManageWorkspace(role);

  const [logs, setLogs] = useState([]);
  const [failedPosts, setFailedPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const loadAll = async () => {
    if (!wid) return;
    setLoading(true);
    try {
      const [logList, failed] = await Promise.all([
        getPublishingLogs(wid),
        getPosts(wid, { status: "FAILED" }),
      ]);
      setLogs(logList);
      setFailedPosts(failed);
    } catch (err) {
      notify(err.message || "Failed to load publishing history.", "err");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [wid]);

  const handleRetry = async (postId) => {
    setRetryingId(postId);
    try {
      await retryFailedPost(wid, postId);
      notify("Post re-queued for Spring Scheduler dispatch.");
      await loadAll();
    } catch (err) {
      notify(err.message || "Retry failed.", "err");
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium">Publishing History & Queue</h1>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Audit trail of background scheduler executions, retries, and
            platform API responses.
          </p>
        </div>

        <button onClick={loadAll} className="ds-btn">
          <RefreshCw size={15} /> Refresh Logs
        </button>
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

      {/* Failed Jobs Alert Banner */}
      {failedPosts.length > 0 && (
        <section
          className="ds-panel p-5 space-y-3"
          style={{ borderColor: "var(--c-err)" }}
        >
          <div
            className="flex items-center gap-2 font-medium"
            style={{ color: "var(--c-err)" }}
          >
            <ShieldAlert size={18} />
            <span>
              {failedPosts.length} post(s) failed publishing and require
              attention
            </span>
          </div>

          <div className="space-y-2.5">
            {failedPosts.map((post) => {
              const errDetail = post.platforms.find(
                (p) => p.errorMessage,
              )?.errorMessage;
              return (
                <div
                  key={post.id}
                  className="ds-well p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-semibold">{post.title}</div>
                    <div className="text-xs" style={{ color: "var(--c-err)" }}>
                      {errDetail ||
                        "Dispatch failed after maximum retry attempts."}
                    </div>
                  </div>
                  {canRetry && (
                    <button
                      disabled={retryingId === post.id}
                      onClick={() => handleRetry(post.id)}
                      className="ds-btn ds-btn-primary !py-1.5 !px-3 text-xs"
                    >
                      <RefreshCw
                        size={14}
                        className={retryingId === post.id ? "animate-spin" : ""}
                      />
                      {retryingId === post.id ? "Re-queueing..." : "Retry Now"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Execution Logs Table */}
      <section className="ds-panel p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium">Execution Logs</h2>
          <span className="pill" style={{ color: "var(--c-warn)" }}>
            MockSocialProvider active in dev
          </span>
        </div>

        {loading ? (
          <span
            className="loading loading-spinner loading-md"
            aria-label="Loading logs"
          />
        ) : logs.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            No publishing executions recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="ds-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Post</th>
                  <th>Platform</th>
                  <th>Provider</th>
                  <th>Attempt</th>
                  <th>Status</th>
                  <th>Gateway Response</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const isOk = log.status === "SUCCESS";
                  const isErr = log.status === "FAILED";
                  return (
                    <tr key={log.id}>
                      <td
                        className="whitespace-nowrap text-xs"
                        style={{ color: "var(--muted)" }}
                      >
                        {new Date(log.executedAt).toLocaleString()}
                      </td>
                      <td className="font-medium">{log.postTitle}</td>
                      <td>
                        <span className="pill">{log.platform}</span>
                      </td>
                      <td>
                        <span
                          className="pill"
                          style={{ color: "var(--muted)" }}
                        >
                          {log.providerMode}
                        </span>
                      </td>
                      <td className="text-xs">#{log.attempt}</td>
                      <td>
                        <span
                          className="pill inline-flex items-center gap-1"
                          style={{
                            color: isOk
                              ? "var(--c-ok)"
                              : isErr
                                ? "var(--c-err)"
                                : "var(--c-info)",
                          }}
                        >
                          {isOk ? (
                            <CheckCircle2 size={12} />
                          ) : isErr ? (
                            <AlertTriangle size={12} />
                          ) : (
                            <Clock size={12} />
                          )}
                          {log.status} ({log.responseCode})
                        </span>
                      </td>
                      <td
                        className="text-xs max-w-md"
                        style={{ color: "var(--muted)" }}
                      >
                        {log.message}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
