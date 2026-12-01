"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Compass,
  MessageSquarePlus,
  CalendarRange,
  ArrowLeft,
  CheckCircle2,
  PlusCircle,
  History,
  Trash2,
  Clock,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { canEditContent } from "@/lib/permissions";
import { getBusinessProfile } from "@/lib/workspaceApi";
import { createPost, PLATFORMS } from "@/lib/contentApi";
import {
  generateBrandStrategy,
  generateCaptions,
  generateMonthlyCalendar,
  commitCalendarItemsToDrafts,
  getAiHistory,
} from "@/lib/aiApi";

const TABS = [
  { id: "strategy", label: "Brand Strategy & Pillars", icon: Compass },
  {
    id: "captions",
    label: "Captions, Hashtags & CTAs",
    icon: MessageSquarePlus,
  },
  { id: "calendar", label: "Monthly Calendar Plan", icon: CalendarRange },
];

export default function AiGeneratorPage() {
  const { workspaceId } = useParams();
  const wid = Number(workspaceId);
  const router = useRouter();
  const { workspaces } = useWorkspace();
  const workspace = workspaces.find((w) => w.id === wid);
  const editable = canEditContent(workspace?.role || "VIEWER");

  const [tab, setTab] = useState("strategy");
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  // Tab 1: Strategy
  const [goal, setGoal] = useState(
    "Increase local engagement and repeat customer visits",
  );
  const [strategy, setStrategy] = useState(null);

  // Tab 2: Captions
  const [topic, setTopic] = useState("");
  const [captionPlatform, setCaptionPlatform] = useState("INSTAGRAM");
  const [variants, setVariants] = useState([]);

  // Tab 3: Monthly Calendar
  const [postsPerWeek, setPostsPerWeek] = useState(3);
  const [calPlatforms, setCalPlatforms] = useState(["INSTAGRAM", "LINKEDIN"]);
  const [calendarDrafts, setCalendarDrafts] = useState([]);
  const [committing, setCommitting] = useState(false);

  const notify = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const refreshHistory = () =>
    getAiHistory(wid)
      .then(setHistory)
      .catch(() => {});

  useEffect(() => {
    if (!wid) return;
    getBusinessProfile(wid)
      .then(setProfile)
      .catch(() => {});
    refreshHistory();
  }, [wid]);

  const handleGenerateStrategy = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await generateBrandStrategy(wid, { goal });
      setStrategy(res);
      refreshHistory();
    } catch (err) {
      notify(err.message || "Failed to generate strategy.", "err");
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateCaptions = async (e) => {
    e.preventDefault();
    if (!topic.trim()) {
      notify("Enter a topic or product announcement first.", "err");
      return;
    }
    setBusy(true);
    try {
      const res = await generateCaptions(wid, {
        topic: topic.trim(),
        platform: captionPlatform,
      });
      setVariants(res.variants);
      refreshHistory();
    } catch (err) {
      notify(err.message || "Failed to generate captions.", "err");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveVariantAsDraft = async (v) => {
    try {
      await createPost(wid, {
        title: `${topic.trim()} (${v.angle})`,
        masterCaption: v.caption,
        hashtags: v.hashtags,
        cta: v.cta,
        status: "DRAFT",
        platforms: [{ platform: captionPlatform, customCaption: "" }],
      });
      notify("Saved to Content Studio as Draft!");
    } catch (err) {
      notify(err.message || "Could not save draft.", "err");
    }
  };

  const toggleCalPlatform = (p) => {
    setCalPlatforms((prev) =>
      prev.includes(p)
        ? prev.length > 1
          ? prev.filter((x) => x !== p)
          : prev
        : [...prev, p],
    );
  };

  const handleGenerateCalendar = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await generateMonthlyCalendar(wid, {
        postsPerWeek,
        platforms: calPlatforms,
      });
      setCalendarDrafts(res.items);
      refreshHistory();
    } catch (err) {
      notify(err.message || "Failed to generate monthly calendar.", "err");
    } finally {
      setBusy(false);
    }
  };

  const handleCommitCalendar = async () => {
    if (calendarDrafts.length === 0) return;
    setCommitting(true);
    try {
      const saved = await commitCalendarItemsToDrafts(wid, calendarDrafts);
      notify(`Persisted ${saved.length} posts into your Content Calendar!`);
      setTimeout(() => router.push(`/w/${wid}/calendar`), 900);
    } catch (err) {
      notify(err.message || "Failed to persist calendar.", "err");
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href={`/w/${wid}/studio`}
            className="text-xs inline-flex items-center gap-1.5 hover:underline"
            style={{ color: "var(--muted)" }}
          >
            <ArrowLeft size={14} /> Back to Content Studio
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-medium">AI Content Studio</h1>
            <span className="pill" style={{ color: "var(--accent-text)" }}>
              Brand-Grounded
            </span>
          </div>
        </div>

        {profile && (
          <div className="ds-well px-3.5 py-2 text-xs flex items-center gap-2">
            <span style={{ color: "var(--muted)" }}>Context:</span>
            <span className="font-medium">
              {profile.industry || "General Brand"}
            </span>
            {profile.brandTone && (
              <span className="pill">{profile.brandTone}</span>
            )}
          </div>
        )}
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

      {/* Mode Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`ds-btn ${tab === id ? "ds-btn-primary" : ""}`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        {/* Main Generator Column (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          {/* TAB 1: STRATEGY */}
          {tab === "strategy" && (
            <>
              <form
                onSubmit={handleGenerateStrategy}
                className="ds-panel p-6 space-y-4"
              >
                <h2 className="text-lg font-medium">
                  Generate Brand Strategy & Content Pillars
                </h2>
                <p className="text-sm" style={{ color: "var(--muted)" }}>
                  Analyzes your Business Profile (audience, tone, offerings) to
                  recommend content pillars and optimal posting windows.
                </p>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Primary Campaign Objective
                  </label>
                  <input
                    className="ds-input"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="e.g. Launch new seasonal menu, generate B2B leads..."
                  />
                </div>
                <button
                  disabled={busy}
                  type="submit"
                  className="ds-btn ds-btn-primary"
                >
                  <Sparkles size={16} />{" "}
                  {busy ? "Analyzing brand..." : "Generate Strategy"}
                </button>
              </form>

              {strategy && (
                <div className="space-y-4">
                  <div className="ds-panel p-6 space-y-3">
                    <h3 className="text-base font-medium">
                      Brand Voice & Positioning
                    </h3>
                    <p className="text-sm leading-relaxed">
                      {strategy.brandVoiceAnalysis}
                    </p>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                      <strong>Target Audience Focus:</strong>{" "}
                      {strategy.refinedAudience}
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {strategy.contentPillars.map((pillar) => (
                      <div
                        key={pillar.title}
                        className="ds-panel p-5 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">{pillar.title}</h4>
                          <span
                            className="pill"
                            style={{ color: "var(--accent-text)" }}
                          >
                            {pillar.ratio}
                          </span>
                        </div>
                        <p
                          className="text-sm"
                          style={{ color: "var(--muted)" }}
                        >
                          {pillar.description}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="ds-panel p-5">
                    <h3 className="text-base font-medium mb-3">
                      Suggested Posting Cadence
                    </h3>
                    <table className="ds-table">
                      <thead>
                        <tr>
                          <th>Platform</th>
                          <th>Best Days</th>
                          <th>Peak Window</th>
                        </tr>
                      </thead>
                      <tbody>
                        {strategy.recommendedSchedule.map((row) => (
                          <tr key={row.platform}>
                            <td>
                              <span className="pill">{row.platform}</span>
                            </td>
                            <td>{row.bestDays}</td>
                            <td style={{ color: "var(--muted)" }}>
                              {row.bestTime}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: CAPTIONS */}
          {tab === "captions" && (
            <>
              <form
                onSubmit={handleGenerateCaptions}
                className="ds-panel p-6 space-y-4"
              >
                <h2 className="text-lg font-medium">
                  Generate Platform Captions, Hashtags & CTAs
                </h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium mb-1">
                      Post Topic or Offer *
                    </label>
                    <input
                      className="ds-input"
                      placeholder="e.g. Weekend pour-over tasting flight"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Target Platform
                    </label>
                    <select
                      className="ds-input"
                      value={captionPlatform}
                      onChange={(e) => setCaptionPlatform(e.target.value)}
                    >
                      {PLATFORMS.slice(0, 4).map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  disabled={busy}
                  type="submit"
                  className="ds-btn ds-btn-primary"
                >
                  <Sparkles size={16} />{" "}
                  {busy ? "Writing variants..." : "Generate 3 Variants"}
                </button>
              </form>

              {variants.length > 0 && (
                <div className="space-y-4">
                  {variants.map((v, idx) => (
                    <div key={idx} className="ds-panel p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span
                          className="pill"
                          style={{ color: "var(--accent-text)" }}
                        >
                          {v.angle}
                        </span>
                        {editable && (
                          <button
                            onClick={() => handleSaveVariantAsDraft(v)}
                            className="ds-btn !py-1.5 !px-3 text-xs"
                          >
                            <PlusCircle size={14} /> Save as Draft
                          </button>
                        )}
                      </div>
                      <p className="text-sm whitespace-pre-line leading-relaxed">
                        {v.caption}
                      </p>
                      <div
                        className="text-xs space-y-1 pt-2 border-t"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <div>
                          <strong>CTA:</strong> {v.cta}
                        </div>
                        <div style={{ color: "var(--accent-text)" }}>
                          {v.hashtags}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* TAB 3: MONTHLY CALENDAR */}
          {tab === "calendar" && (
            <>
              <form
                onSubmit={handleGenerateCalendar}
                className="ds-panel p-6 space-y-4"
              >
                <h2 className="text-lg font-medium">
                  Generate Persisted 4-Week Content Calendar
                </h2>
                <p className="text-sm" style={{ color: "var(--muted)" }}>
                  Generates a structured multi-week plan once. Review or prune
                  items below before saving them as persistent Drafts.
                </p>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Posts per Week
                    </label>
                    <select
                      className="ds-input"
                      value={postsPerWeek}
                      onChange={(e) => setPostsPerWeek(Number(e.target.value))}
                    >
                      <option value={2}>2 posts / week (8 total)</option>
                      <option value={3}>3 posts / week (12 total)</option>
                      <option value={4}>4 posts / week (16 total)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Platforms to Rotate
                    </label>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {["INSTAGRAM", "LINKEDIN", "FACEBOOK"].map((p) => (
                        <button
                          type="button"
                          key={p}
                          onClick={() => toggleCalPlatform(p)}
                          className={`ds-btn !py-1 !px-2.5 text-xs ${calPlatforms.includes(p) ? "ds-btn-primary" : ""}`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  disabled={busy}
                  type="submit"
                  className="ds-btn ds-btn-primary"
                >
                  <Sparkles size={16} />{" "}
                  {busy ? "Building monthly plan..." : "Generate Monthly Plan"}
                </button>
              </form>

              {calendarDrafts.length > 0 && (
                <div className="ds-panel p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-medium">
                        Review Generated Plan ({calendarDrafts.length} posts)
                      </h3>
                      <p className="text-xs" style={{ color: "var(--muted)" }}>
                        Remove any post you don&apos;t want, then persist the
                        rest to your Calendar.
                      </p>
                    </div>
                    {editable && (
                      <button
                        disabled={committing}
                        onClick={handleCommitCalendar}
                        className="ds-btn ds-btn-primary"
                      >
                        <CheckCircle2 size={16} />{" "}
                        {committing
                          ? "Saving..."
                          : "Save Plan to Calendar as Drafts"}
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {calendarDrafts.map((item) => (
                      <div
                        key={item.tempId}
                        className="ds-well p-4 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="pill">{item.platforms[0]}</span>
                            <span
                              className="pill"
                              style={{ color: "var(--accent-text)" }}
                            >
                              {item.pillar}
                            </span>
                            <span
                              className="text-xs flex items-center gap-1"
                              style={{ color: "var(--muted)" }}
                            >
                              <Clock size={12} />{" "}
                              {new Date(
                                item.suggestedDate,
                              ).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="font-medium text-sm">
                            {item.title}
                          </div>
                          <p
                            className="text-xs"
                            style={{ color: "var(--muted)" }}
                          >
                            {item.masterCaption}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            setCalendarDrafts((prev) =>
                              prev.filter((x) => x.tempId !== item.tempId),
                            )
                          }
                          className="ds-btn !p-2"
                          style={{ color: "var(--c-err)" }}
                          aria-label="Remove item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Sidebar: AI Generation History (1/3 width) */}
        <aside className="ds-panel p-5 space-y-4">
          <div className="flex items-center gap-2">
            <History size={16} style={{ color: "var(--accent)" }} />
            <h2 className="text-base font-medium">Generation History</h2>
          </div>

          {history.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              No generations recorded yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {history.map((h) => (
                <li key={h.id} className="ds-well p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span
                      className="pill text-[11px]"
                      style={{ color: "var(--accent-text)" }}
                    >
                      {h.type}
                    </span>
                    <span
                      className="text-[11px]"
                      style={{ color: "var(--muted)" }}
                    >
                      {new Date(h.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="text-xs font-medium">{h.promptSummary}</div>
                  <div
                    className="text-[11px]"
                    style={{ color: "var(--muted)" }}
                  >
                    {h.model}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
