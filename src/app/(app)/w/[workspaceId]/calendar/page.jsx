"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  List,
  Columns,
  Plus,
  Clock,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useWorkspace } from "@/context/WorkspaceContext";
import { canEditContent, canManageWorkspace } from "@/lib/permissions";
import {
  getPosts,
  createPost,
  transitionPostStatus,
  PLATFORMS,
} from "@/lib/contentApi";
import Modal from "@/components/ui/Modal";

const STATUS_COLORS = {
  DRAFT: "var(--muted)",
  PENDING_APPROVAL: "var(--c-warn)",
  APPROVED: "var(--c-ok)",
  SCHEDULED: "var(--c-info)",
  PUBLISHING: "var(--c-info)",
  PUBLISHED: "var(--c-ok)",
  FAILED: "var(--c-err)",
  CANCELLED: "var(--muted)",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function toLocalInput(dateObj) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())}T${pad(
    dateObj.getHours(),
  )}:${pad(dateObj.getMinutes())}`;
}

export default function ContentCalendarPage() {
  const { workspaceId } = useParams();
  const wid = Number(workspaceId);
  const { workspaces } = useWorkspace();
  const workspace = workspaces.find((w) => w.id === wid);
  const role = workspace?.role || "VIEWER";
  const editable = canEditContent(role);
  const approvable = canManageWorkspace(role);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("MONTH"); // MONTH | WEEK | LIST
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [toast, setToast] = useState(null);

  // Reschedule / Inspect Modal
  const [selectedPost, setSelectedPost] = useState(null);
  const [rescheduleAt, setRescheduleAt] = useState("");

  // Quick-Create Modal
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickForm, setQuickForm] = useState({
    title: "",
    masterCaption: "",
    platform: "INSTAGRAM",
    scheduledAt: "",
  });

  const notify = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const loadPosts = async () => {
    if (!wid) return;
    setLoading(true);
    try {
      const data = await getPosts(wid, {
        status: statusFilter,
        platform: platformFilter,
      });
      setPosts(data);
    } catch (err) {
      notify(err.message || "Could not load calendar.", "err");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [wid, statusFilter, platformFilter]);

  const scheduledPosts = useMemo(
    () => posts.filter((p) => Boolean(p.scheduledAt)),
    [posts],
  );
  const unscheduledDrafts = useMemo(
    () => posts.filter((p) => !p.scheduledAt),
    [posts],
  );

  // Month grid cells (35 or 42 days covering full weeks)
  const monthDays = useMemo(() => {
    const first = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      cells.push(d);
    }
    return cells;
  }, [cursorDate]);

  // Week grid cells (7 days around cursorDate)
  const weekDays = useMemo(() => {
    const start = startOfDay(cursorDate);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursorDate]);

  const stepPeriod = (dir) => {
    const next = new Date(cursorDate);
    if (view === "WEEK") next.setDate(next.getDate() + dir * 7);
    else next.setMonth(next.getMonth() + dir);
    setCursorDate(next);
  };

  const openReschedule = (post) => {
    setSelectedPost(post);
    const defaultDate = post.scheduledAt
      ? new Date(post.scheduledAt)
      : new Date(Date.now() + 86400000);
    setRescheduleAt(toLocalInput(defaultDate));
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPost || !rescheduleAt) return;
    try {
      await transitionPostStatus(wid, selectedPost.id, {
        action: "SCHEDULE",
        scheduledAt: new Date(rescheduleAt).toISOString(),
      });
      notify("Post scheduled on calendar.");
      setSelectedPost(null);
      await loadPosts();
    } catch (err) {
      notify(err.message || "Failed to schedule post.", "err");
    }
  };

  const openQuickCreate = (dayDate) => {
    const slot = new Date(dayDate);
    slot.setHours(11, 0, 0, 0);
    setQuickForm({
      title: "",
      masterCaption: "",
      platform: "INSTAGRAM",
      scheduledAt: toLocalInput(slot),
    });
    setQuickOpen(true);
  };

  const handleQuickCreate = async (e) => {
    e.preventDefault();
    if (!quickForm.title.trim() || !quickForm.masterCaption.trim()) {
      notify("Title and caption are required.", "err");
      return;
    }
    try {
      await createPost(wid, {
        title: quickForm.title.trim(),
        masterCaption: quickForm.masterCaption.trim(),
        scheduledAt: new Date(quickForm.scheduledAt).toISOString(),
        status: approvable ? "SCHEDULED" : "PENDING_APPROVAL",
        platforms: [{ platform: quickForm.platform, customCaption: "" }],
      });
      notify(approvable ? "Post scheduled!" : "Post submitted for approval!");
      setQuickOpen(false);
      await loadPosts();
    } catch (err) {
      notify(err.message || "Could not create post.", "err");
    }
  };

  const periodLabel =
    view === "WEEK"
      ? `${weekDays[0].toLocaleDateString([], { month: "short", day: "numeric" })} – ${weekDays[6].toLocaleDateString(
          [],
          { month: "short", day: "numeric", year: "numeric" },
        )}`
      : cursorDate.toLocaleDateString([], { month: "long", year: "numeric" });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium">Content Calendar</h1>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Plan, visualize, and reschedule multi-platform posts across your
            workspace.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href={`/w/${wid}/studio/ai`} className="ds-btn">
            <Sparkles size={16} style={{ color: "var(--accent)" }} /> AI Monthly
            Plan
          </Link>
          {editable && (
            <button
              onClick={() => openQuickCreate(new Date())}
              className="ds-btn ds-btn-primary"
            >
              <Plus size={16} /> Schedule Post
            </button>
          )}
        </div>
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

      {/* Calendar Controls & Filters */}
      <div className="ds-panel p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => stepPeriod(-1)}
            className="ds-btn !p-2"
            aria-label="Previous period"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => setCursorDate(new Date())}
            className="ds-btn !py-1.5 !px-3 text-xs"
          >
            Today
          </button>
          <button
            onClick={() => stepPeriod(1)}
            className="ds-btn !p-2"
            aria-label="Next period"
          >
            <ChevronRight size={16} />
          </button>
          <span className="font-medium text-base pl-2">{periodLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by platform"
            className="ds-input !w-auto"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
          >
            <option value="ALL">All platforms</option>
            {PLATFORMS.slice(0, 4).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            className="ds-input !w-auto"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PENDING_APPROVAL">Pending approval</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="PUBLISHED">Published</option>
            <option value="FAILED">Failed</option>
          </select>

          <div className="flex gap-1 ds-well p-1">
            {[
              { id: "MONTH", label: "Month", icon: CalendarIcon },
              { id: "WEEK", label: "Week", icon: Columns },
              { id: "LIST", label: "List", icon: List },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`ds-btn !py-1 !px-2.5 text-xs border-0 ${view === id ? "ds-btn-primary" : ""}`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Calendar Canvas */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <span
            className="loading loading-spinner loading-lg"
            aria-label="Loading calendar"
          />
        </div>
      ) : view === "MONTH" ? (
        <div className="ds-panel overflow-hidden">
          <div
            className="grid grid-cols-7 border-b"
            style={{ borderColor: "var(--border)", background: "var(--well)" }}
          >
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className="py-2.5 px-3 text-xs font-medium"
                style={{ color: "var(--muted)" }}
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {monthDays.map((dayDate, idx) => {
              const inMonth = dayDate.getMonth() === cursorDate.getMonth();
              const isToday = isSameDay(dayDate, new Date());
              const dayPosts = scheduledPosts.filter((p) =>
                isSameDay(new Date(p.scheduledAt), dayDate),
              );

              return (
                <div
                  key={idx}
                  className="min-h-[120px] p-2 border-b border-r flex flex-col gap-1.5 group"
                  style={{
                    borderColor: "var(--border)",
                    opacity: inMonth ? 1 : 0.48,
                    background: isToday
                      ? "color-mix(in srgb, var(--accent) 6%, var(--surface))"
                      : "transparent",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${
                        isToday ? "ds-btn-primary" : ""
                      }`}
                    >
                      {dayDate.getDate()}
                    </span>
                    {editable && (
                      <button
                        onClick={() => openQuickCreate(dayDate)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-xs px-1.5 py-0.5 rounded hover:bg-black/5"
                        title="Add post on this date"
                      >
                        +
                      </button>
                    )}
                  </div>

                  <div className="space-y-1 overflow-y-auto max-h-24">
                    {dayPosts.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => openReschedule(p)}
                        className="w-full text-left px-2 py-1 rounded-md text-[11px] font-medium truncate block border"
                        style={{
                          borderColor: "var(--border-strong)",
                          background: "var(--well)",
                          color: STATUS_COLORS[p.status] || "var(--text)",
                        }}
                        title={`${p.title} (${p.status})`}
                      >
                        {new Date(p.scheduledAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        {p.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : view === "WEEK" ? (
        <div className="grid md:grid-cols-7 gap-3">
          {weekDays.map((dayDate) => {
            const isToday = isSameDay(dayDate, new Date());
            const dayPosts = scheduledPosts.filter((p) =>
              isSameDay(new Date(p.scheduledAt), dayDate),
            );

            return (
              <div
                key={dayDate.toISOString()}
                className="ds-panel p-3 min-h-[280px] flex flex-col gap-2.5"
                style={{
                  borderColor: isToday ? "var(--accent)" : "var(--border)",
                }}
              >
                <div
                  className="flex items-center justify-between border-b pb-2"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {WEEKDAYS[dayDate.getDay()]}
                    </div>
                    <div className="text-base font-semibold">
                      {dayDate.getDate()}
                    </div>
                  </div>
                  {editable && (
                    <button
                      onClick={() => openQuickCreate(dayDate)}
                      className="ds-btn !p-1.5"
                      aria-label="Add post"
                    >
                      <Plus size={14} />
                    </button>
                  )}
                </div>

                {dayPosts.length === 0 ? (
                  <p
                    className="text-xs py-4 text-center"
                    style={{ color: "var(--muted)" }}
                  >
                    Open slot
                  </p>
                ) : (
                  dayPosts.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => openReschedule(p)}
                      className="ds-well p-2.5 text-left space-y-1.5 hover:brightness-95 transition"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="text-[10px] font-semibold"
                          style={{ color: STATUS_COLORS[p.status] }}
                        >
                          {p.status}
                        </span>
                        <span
                          className="text-[10px]"
                          style={{ color: "var(--muted)" }}
                        >
                          {new Date(p.scheduledAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <div className="text-xs font-medium line-clamp-2">
                        {p.title}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {p.platforms.map((pl) => (
                          <span
                            key={pl.platform}
                            className="pill !text-[10px] !px-1.5 !py-0"
                          >
                            {pl.platform}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="ds-panel p-6">
          <h2 className="text-base font-medium mb-4">
            Scheduled & Published Timeline
          </h2>
          {scheduledPosts.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              No dated posts found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="ds-table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Post</th>
                    <th>Platforms</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {[...scheduledPosts]
                    .sort(
                      (a, b) =>
                        new Date(a.scheduledAt) - new Date(b.scheduledAt),
                    )
                    .map((p) => (
                      <tr key={p.id}>
                        <td
                          className="whitespace-nowrap text-xs"
                          style={{ color: "var(--muted)" }}
                        >
                          {new Date(p.scheduledAt).toLocaleString()}
                        </td>
                        <td className="font-medium">{p.title}</td>
                        <td>
                          <div className="flex flex-wrap gap-1">
                            {p.platforms.map((pl) => (
                              <span key={pl.platform} className="pill">
                                {pl.platform}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span
                            className="pill"
                            style={{ color: STATUS_COLORS[p.status] }}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => openReschedule(p)}
                            className="ds-btn !py-1 !px-2.5 text-xs"
                          >
                            Reschedule
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Unscheduled Drafts Tray (ready to slot into calendar) */}
      {unscheduledDrafts.length > 0 && (
        <section className="ds-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">
              Unscheduled Drafts ({unscheduledDrafts.length})
            </h2>
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              Click any draft to assign a publish date
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {unscheduledDrafts.map((d) => (
              <button
                key={d.id}
                onClick={() => openReschedule(d)}
                className="ds-well p-3.5 text-left space-y-1.5 hover:brightness-95 transition"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="pill"
                    style={{ color: STATUS_COLORS[d.status] }}
                  >
                    {d.status}
                  </span>
                  <span
                    className="text-xs"
                    style={{ color: "var(--accent-text)" }}
                  >
                    Assign date →
                  </span>
                </div>
                <div className="text-sm font-medium truncate">{d.title}</div>
                <p
                  className="text-xs line-clamp-1"
                  style={{ color: "var(--muted)" }}
                >
                  {d.masterCaption}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Reschedule / Schedule Modal */}
      <Modal
        open={Boolean(selectedPost)}
        onClose={() => setSelectedPost(null)}
        title="Schedule or Reschedule Post"
      >
        {selectedPost && (
          <form onSubmit={handleRescheduleSubmit} className="space-y-4">
            <div className="ds-well p-3.5 space-y-1">
              <div className="text-sm font-semibold">{selectedPost.title}</div>
              <p
                className="text-xs line-clamp-3"
                style={{ color: "var(--muted)" }}
              >
                {selectedPost.masterCaption}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Publish Date & Time ({workspace?.timezone || "Local"})
              </label>
              <input
                type="datetime-local"
                required
                className="ds-input"
                value={rescheduleAt}
                onChange={(e) => setRescheduleAt(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="ds-btn"
              >
                Cancel
              </button>
              {approvable && (
                <button type="submit" className="ds-btn ds-btn-primary">
                  <CheckCircle2 size={16} /> Confirm Schedule
                </button>
              )}
            </div>
          </form>
        )}
      </Modal>

      {/* Quick Create Modal */}
      <Modal
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        title="Quick Schedule Post"
      >
        <form onSubmit={handleQuickCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Title *</label>
            <input
              required
              className="ds-input"
              placeholder="e.g. Thursday Product Spotlight"
              value={quickForm.title}
              onChange={(e) =>
                setQuickForm({ ...quickForm, title: e.target.value })
              }
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Platform</label>
              <select
                className="ds-input"
                value={quickForm.platform}
                onChange={(e) =>
                  setQuickForm({ ...quickForm, platform: e.target.value })
                }
              >
                {PLATFORMS.slice(0, 4).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Date & Time *
              </label>
              <input
                type="datetime-local"
                required
                className="ds-input"
                value={quickForm.scheduledAt}
                onChange={(e) =>
                  setQuickForm({ ...quickForm, scheduledAt: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Caption *</label>
            <textarea
              rows={3}
              required
              className="ds-input"
              placeholder="Write post copy..."
              value={quickForm.masterCaption}
              onChange={(e) =>
                setQuickForm({ ...quickForm, masterCaption: e.target.value })
              }
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setQuickOpen(false)}
              className="ds-btn"
            >
              Cancel
            </button>
            <button type="submit" className="ds-btn ds-btn-primary">
              <Clock size={16} />{" "}
              {approvable ? "Schedule Post" : "Submit for Approval"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
