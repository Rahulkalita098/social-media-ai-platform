"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Sparkles,
  Search,
  CheckCircle2,
  XCircle,
  Send,
  Clock,
  Edit3,
  Trash2,
  Eye,
  AlertTriangle,
  Calendar,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { canEditContent, canManageWorkspace } from "@/lib/permissions";
import {
  getPosts,
  createPost,
  updatePost,
  deletePost,
  transitionPostStatus,
  PLATFORMS,
} from "@/lib/contentApi";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";

const STATUS_META = {
  DRAFT: { label: "Draft", color: "var(--muted)" },
  PENDING_APPROVAL: { label: "Pending approval", color: "var(--c-warn)" },
  APPROVED: { label: "Approved", color: "var(--c-ok)" },
  SCHEDULED: { label: "Scheduled", color: "var(--c-info)" },
  PUBLISHING: { label: "Publishing", color: "var(--c-info)" },
  PUBLISHED: { label: "Published", color: "var(--c-ok)" },
  FAILED: { label: "Failed", color: "var(--c-err)" },
  CANCELLED: { label: "Cancelled", color: "var(--muted)" },
};

const CHAR_LIMITS = {
  INSTAGRAM: 2200,
  LINKEDIN: 3000,
  FACEBOOK: 63206,
  YOUTUBE: 5000,
  WHATSAPP: 1024,
  GOOGLE_BUSINESS: 1500,
};

const EMPTY_FORM = {
  id: null,
  title: "",
  masterCaption: "",
  hashtags: "",
  cta: "",
  mediaUrl: "",
  scheduledAt: "",
  platforms: [{ platform: "INSTAGRAM", customCaption: "" }],
};

function toLocalDateTimeInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ContentStudioPage() {
  const params = useParams();
  const wid = Number(params.workspaceId);
  const { workspaces } = useWorkspace();
  const workspace = workspaces.find((w) => w.id === wid);
  const role = workspace?.role || "VIEWER";

  const editable = canEditContent(role);
  const approvable = canManageWorkspace(role);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);

  // Composer Modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [activePreviewPlatform, setActivePreviewPlatform] =
    useState("INSTAGRAM");
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);

  const notify = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const loadPosts = async () => {
    if (!wid) return;
    setLoading(true);
    try {
      const list = await getPosts(wid, {
        status: statusFilter,
        platform: platformFilter,
        search,
      });
      setPosts(list);
    } catch (err) {
      notify(err.message || "Failed to load posts.", "err");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [wid, statusFilter, platformFilter]);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => loadPosts(), 220);
    return () => clearTimeout(t);
  }, [search]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setActivePreviewPlatform("INSTAGRAM");
    setComposerOpen(true);
  };

  const openEdit = (post) => {
    setForm({
      id: post.id,
      title: post.title,
      masterCaption: post.masterCaption,
      hashtags: post.hashtags || "",
      cta: post.cta || "",
      mediaUrl: post.mediaUrl || "",
      scheduledAt: toLocalDateTimeInput(post.scheduledAt),
      platforms: post.platforms.map((p) => ({
        platform: p.platform,
        customCaption: p.customCaption || "",
      })),
    });
    setActivePreviewPlatform(post.platforms[0]?.platform || "INSTAGRAM");
    setComposerOpen(true);
  };

  const togglePlatform = (platform) => {
    setForm((prev) => {
      const exists = prev.platforms.some((p) => p.platform === platform);
      if (exists) {
        if (prev.platforms.length === 1) return prev; // require at least 1 platform
        const next = prev.platforms.filter((p) => p.platform !== platform);
        if (activePreviewPlatform === platform)
          setActivePreviewPlatform(next[0].platform);
        return { ...prev, platforms: next };
      }
      setActivePreviewPlatform(platform);
      return {
        ...prev,
        platforms: [...prev.platforms, { platform, customCaption: "" }],
      };
    });
  };

  const updatePlatformOverride = (platform, customCaption) => {
    setForm((prev) => ({
      ...prev,
      platforms: prev.platforms.map((p) =>
        p.platform === platform ? { ...p, customCaption } : p,
      ),
    }));
  };

  const handleSave = async (targetStatus) => {
    if (!form.title.trim() || !form.masterCaption.trim()) {
      notify("Title and master caption are required.", "err");
      return;
    }
    if (targetStatus === "SCHEDULED" && !form.scheduledAt) {
      notify("Select a date and time before scheduling.", "err");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        masterCaption: form.masterCaption.trim(),
        hashtags: form.hashtags.trim(),
        cta: form.cta.trim(),
        mediaUrl: form.mediaUrl.trim(),
        scheduledAt: form.scheduledAt
          ? new Date(form.scheduledAt).toISOString()
          : null,
        status: targetStatus,
        platforms: form.platforms,
      };
      if (form.id) {
        await updatePost(wid, form.id, payload);
        notify(`Post updated (${STATUS_META[targetStatus].label}).`);
      } else {
        await createPost(wid, payload);
        notify(`Post created (${STATUS_META[targetStatus].label}).`);
      }
      setComposerOpen(false);
      await loadPosts();
    } catch (err) {
      notify(err.message || "Could not save post.", "err");
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (post, action) => {
    try {
      const scheduledAt =
        action === "SCHEDULE"
          ? post.scheduledAt || new Date(Date.now() + 86400000).toISOString()
          : null;
      await transitionPostStatus(wid, post.id, { action, scheduledAt });
      notify(`Workflow updated: ${action.replace("_", " ")}`);
      await loadPosts();
    } catch (err) {
      notify(err.message || "Action failed.", "err");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deletePost(wid, deleteTarget.id);
      notify("Post deleted.");
      setDeleteTarget(null);
      await loadPosts();
    } catch (err) {
      notify(err.message || "Delete failed.", "err");
    }
  };

  // Compute live preview text for currently selected preview tab
  const previewData = useMemo(() => {
    const selected =
      form.platforms.find((p) => p.platform === activePreviewPlatform) ||
      form.platforms[0];
    const platform = selected?.platform || "INSTAGRAM";
    const body = selected?.customCaption?.trim()
      ? selected.customCaption
      : form.masterCaption;
    const fullText = [body, form.cta, form.hashtags]
      .filter(Boolean)
      .join("\n\n");
    const limit = CHAR_LIMITS[platform] || 2200;
    return {
      platform,
      body,
      fullText,
      length: fullText.length,
      limit,
      overLimit: fullText.length > limit,
    };
  }, [form, activePreviewPlatform]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium">Content Studio</h1>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Draft, customize per platform, review approvals, and prepare posts
            for scheduling.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href={`/w/${wid}/studio/ai`} className="ds-btn">
            <Sparkles size={16} style={{ color: "var(--accent)" }} /> AI
            Generator
          </Link>
          {editable && (
            <button onClick={openCreate} className="ds-btn ds-btn-primary">
              <Plus size={16} /> New Post
            </button>
          )}
        </div>
      </div>

      {/* Inline Toast */}
      {toast && (
        <div
          role="status"
          className="ds-sm px-4 py-3 text-sm font-medium flex items-center justify-between"
          style={{
            color: toast.type === "err" ? "var(--c-err)" : "var(--c-ok)",
          }}
        >
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="ds-panel p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            "ALL",
            "DRAFT",
            "PENDING_APPROVAL",
            "APPROVED",
            "SCHEDULED",
            "PUBLISHED",
            "FAILED",
          ].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`ds-btn !py-1.5 !px-3 text-xs ${statusFilter === st ? "ds-btn-primary" : ""}`}
            >
              {st === "ALL" ? "All statuses" : STATUS_META[st]?.label || st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by platform"
            className="ds-input !w-auto"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
          >
            <option value="ALL">All platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--muted)" }}
            />
            <input
              type="search"
              placeholder="Search title, copy, tags..."
              className="ds-input !pl-9 !w-60"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Content List */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <span
            className="loading loading-spinner loading-lg"
            aria-label="Loading posts"
          />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          title="No posts match these filters"
          description="Create a new multi-platform post or generate a monthly plan with AI."
          action={
            editable && (
              <button onClick={openCreate} className="ds-btn ds-btn-primary">
                <Plus size={16} /> Create first post
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => {
            const meta = STATUS_META[post.status] || {
              label: post.status,
              color: "var(--muted)",
            };
            const failedPlatform = post.platforms.find((p) => p.errorMessage);

            return (
              <article
                key={post.id}
                className="ds-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="pill" style={{ color: meta.color }}>
                      {meta.label}
                    </span>
                    {post.platforms.map((pl) => (
                      <span
                        key={pl.platform}
                        className="pill"
                        style={{ color: "var(--accent-text)" }}
                      >
                        {pl.platform}
                        {pl.customCaption ? " (Custom)" : ""}
                      </span>
                    ))}
                    {post.scheduledAt && (
                      <span
                        className="text-xs flex items-center gap-1"
                        style={{ color: "var(--muted)" }}
                      >
                        <Calendar size={13} />{" "}
                        {new Date(post.scheduledAt).toLocaleString()}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-medium truncate">{post.title}</h2>
                  <p
                    className="text-sm line-clamp-2"
                    style={{ color: "var(--muted)" }}
                  >
                    {post.masterCaption}
                  </p>

                  {failedPlatform && (
                    <div
                      className="text-xs flex items-center gap-1.5 pt-1"
                      style={{ color: "var(--c-err)" }}
                    >
                      <AlertTriangle size={14} /> {failedPlatform.errorMessage}
                    </div>
                  )}
                </div>

                {/* Workflow Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {editable && post.status === "DRAFT" && (
                    <button
                      onClick={() => handleTransition(post, "SUBMIT_APPROVAL")}
                      className="ds-btn !py-1.5 !px-3 text-xs"
                    >
                      <Send size={14} /> Submit for approval
                    </button>
                  )}

                  {approvable && post.status === "PENDING_APPROVAL" && (
                    <>
                      <button
                        onClick={() => handleTransition(post, "APPROVE")}
                        className="ds-btn !py-1.5 !px-3 text-xs"
                        style={{ color: "var(--c-ok)" }}
                      >
                        <CheckCircle2 size={14} /> Approve
                      </button>
                      <button
                        onClick={() => handleTransition(post, "REJECT")}
                        className="ds-btn !py-1.5 !px-3 text-xs"
                        style={{ color: "var(--c-err)" }}
                      >
                        <XCircle size={14} /> Return to Draft
                      </button>
                    </>
                  )}

                  {approvable && post.status === "APPROVED" && (
                    <button
                      onClick={() => handleTransition(post, "SCHEDULE")}
                      className="ds-btn ds-btn-primary !py-1.5 !px-3 text-xs"
                    >
                      <Clock size={14} /> Schedule
                    </button>
                  )}

                  {editable && (
                    <button
                      onClick={() => openEdit(post)}
                      className="ds-btn !py-1.5 !px-3 text-xs"
                      aria-label="Edit post"
                    >
                      <Edit3 size={14} /> Edit
                    </button>
                  )}

                  {approvable && (
                    <button
                      onClick={() => setDeleteTarget(post)}
                      className="ds-btn !py-1.5 !px-2.5 text-xs"
                      style={{ color: "var(--c-err)" }}
                      aria-label="Delete post"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Multi-Platform Composer Modal */}
      <Modal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        title={
          form.id ? "Edit Multi-Platform Post" : "Create Multi-Platform Post"
        }
      >
        <div className="grid lg:grid-cols-2 gap-6 max-h-[75vh] overflow-y-auto pr-1">
          {/* Left: Form & Platform Overrides */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">
                Internal Post Title *
              </label>
              <input
                className="ds-input"
                placeholder="e.g. Winter Single-Origin Launch"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                Target Platforms *
              </label>
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.slice(0, 4).map((p) => {
                  const active = form.platforms.some((pl) => pl.platform === p);
                  return (
                    <button
                      type="button"
                      key={p}
                      onClick={() => togglePlatform(p)}
                      className={`ds-btn !py-1 !px-3 text-xs ${active ? "ds-btn-primary" : ""}`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Master Caption *
              </label>
              <textarea
                rows={4}
                className="ds-input"
                placeholder="Write your core message..."
                value={form.masterCaption}
                onChange={(e) =>
                  setForm({ ...form, masterCaption: e.target.value })
                }
              />
            </div>

            {/* Platform-Specific Override Input */}
            <div className="ds-well p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">
                  Optional {activePreviewPlatform} Caption Override
                </span>
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  Leave blank to use Master Caption
                </span>
              </div>
              <textarea
                rows={2}
                className="ds-input"
                placeholder={`Tailor tone specifically for ${activePreviewPlatform}...`}
                value={
                  form.platforms.find(
                    (p) => p.platform === activePreviewPlatform,
                  )?.customCaption || ""
                }
                onChange={(e) =>
                  updatePlatformOverride(activePreviewPlatform, e.target.value)
                }
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Call to Action (CTA)
                </label>
                <input
                  className="ds-input"
                  placeholder="e.g. Book via link in bio"
                  value={form.cta}
                  onChange={(e) => setForm({ ...form, cta: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Schedule Date & Time
                </label>
                <input
                  type="datetime-local"
                  className="ds-input"
                  value={form.scheduledAt}
                  onChange={(e) =>
                    setForm({ ...form, scheduledAt: e.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Hashtags</label>
              <input
                className="ds-input"
                placeholder="#brand #marketing #launch"
                value={form.hashtags}
                onChange={(e) => setForm({ ...form, hashtags: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Image URL (Optional)
              </label>
              <input
                className="ds-input"
                placeholder="https://..."
                value={form.mediaUrl}
                onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
              />
            </div>
          </div>

          {/* Right: Live Platform Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span
                className="text-xs uppercase tracking-wider font-medium flex items-center gap-1.5"
                style={{ color: "var(--muted)" }}
              >
                <Eye size={14} /> Live Preview
              </span>
              <div className="flex gap-1.5">
                {form.platforms.map((p) => (
                  <button
                    key={p.platform}
                    type="button"
                    onClick={() => setActivePreviewPlatform(p.platform)}
                    className={`ds-btn !py-1 !px-2.5 text-xs ${
                      activePreviewPlatform === p.platform
                        ? "ds-btn-primary"
                        : ""
                    }`}
                  >
                    {p.platform}
                  </button>
                ))}
              </div>
            </div>

            <div className="ds-well p-4 space-y-3">
              <div
                className="flex items-center justify-between border-b pb-2.5"
                style={{ borderColor: "var(--border)" }}
              >
                <div>
                  <div className="text-sm font-semibold">
                    {workspace?.name || "Your Brand"}
                  </div>
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    {previewData.platform} Preview •{" "}
                    {form.scheduledAt
                      ? new Date(form.scheduledAt).toLocaleString()
                      : "Unscheduled"}
                  </div>
                </div>
                <span
                  className="text-xs font-medium"
                  style={{
                    color: previewData.overLimit
                      ? "var(--c-err)"
                      : "var(--muted)",
                  }}
                >
                  {previewData.length} / {previewData.limit}
                </span>
              </div>

              {form.mediaUrl && (
                <img
                  src={form.mediaUrl}
                  alt="Post attachment preview"
                  className="w-full h-44 object-cover rounded-lg border"
                  style={{ borderColor: "var(--border)" }}
                />
              )}

              <div className="text-sm whitespace-pre-line leading-relaxed">
                {previewData.fullText || (
                  <span style={{ color: "var(--muted)" }}>
                    Your post preview will appear here as you type...
                  </span>
                )}
              </div>
            </div>

            {/* Save / Submit Actions */}
            <div
              className="pt-3 flex flex-wrap justify-end gap-2 border-t"
              style={{ borderColor: "var(--border)" }}
            >
              <button
                disabled={saving}
                onClick={() => handleSave("DRAFT")}
                className="ds-btn"
              >
                Save Draft
              </button>
              <button
                disabled={saving}
                onClick={() => handleSave("PENDING_APPROVAL")}
                className="ds-btn"
              >
                Submit for Approval
              </button>
              {approvable && (
                <button
                  disabled={saving || previewData.overLimit}
                  onClick={() => handleSave("SCHEDULED")}
                  className="ds-btn ds-btn-primary"
                >
                  Schedule Post
                </button>
              )}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete post?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
