// Workspace-scoped Content, Approval, Calendar & Publishing Logs API.
// Mirrors the planned Spring Boot REST contract so flipping USE_MOCK is mechanical.
import { http, USE_MOCK, delay } from "./api";

export const PLATFORMS = [
  "INSTAGRAM",
  "LINKEDIN",
  "FACEBOOK",
  "YOUTUBE",
  "WHATSAPP",
  "GOOGLE_BUSINESS",
];

export const POST_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHING",
  "PUBLISHED",
  "FAILED",
  "CANCELLED",
];

// Stateful in-memory mock store (shared across Content Studio, AI Studio, Calendar & Publishing History)
const day = 86400000;
let nextId = 106;

const mockPosts = [
  {
    id: 101,
    workspaceId: 1,
    title: "Winter single-origin pour-over launch",
    masterCaption:
      "Crisp mornings deserve a brighter cup. Our new high-altitude washed single-origin is now pouring at the bar—notes of mandarin, roasted hazelnut, and dark cocoa.\n\nStop by before noon for a complimentary pastry pairing.",
    hashtags:
      "#specialtycoffee #guwahaticafe #pourover #brewandbloom #wintermenu",
    cta: "Visit us today or reserve a tasting flight via link in bio.",
    mediaUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80",
    status: "SCHEDULED",
    scheduledAt: new Date(Date.now() + 2 * day).toISOString(),
    createdBy: "Demo User",
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
    platforms: [
      {
        platform: "INSTAGRAM",
        customCaption: "",
        status: "SCHEDULED",
        publishedUrl: null,
        errorMessage: null,
      },
      {
        platform: "FACEBOOK",
        customCaption: "",
        status: "SCHEDULED",
        publishedUrl: null,
        errorMessage: null,
      },
    ],
  },
  {
    id: 102,
    workspaceId: 1,
    title: "Weekend latte art & brewing workshop",
    masterCaption:
      "Ever wanted to dial in café-quality espresso at home? Join our head roaster this Saturday at 11 AM for a hands-on 90-minute extraction and milk-texturing session. Only 8 seats available.",
    hashtags: "#coffeeeducation #baristalife #latteart #weekendplans",
    cta: "Reply WORKSHOP below to claim your seat.",
    mediaUrl: "",
    status: "PENDING_APPROVAL",
    scheduledAt: new Date(Date.now() + 4 * day).toISOString(),
    createdBy: "Demo User",
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
    platforms: [
      {
        platform: "INSTAGRAM",
        customCaption: "",
        status: "PENDING_APPROVAL",
        publishedUrl: null,
        errorMessage: null,
      },
      {
        platform: "LINKEDIN",
        customCaption:
          "Team building doesn't have to happen in a conference room. This Saturday we're hosting an intimate 90-minute sensory & espresso extraction workshop for local founders and creatives.",
        status: "PENDING_APPROVAL",
        publishedUrl: null,
        errorMessage: null,
      },
    ],
  },
  {
    id: 103,
    workspaceId: 1,
    title: "Behind the roast: sourcing directly from estates",
    masterCaption:
      "Great coffee starts months before the roaster warms up. Here is how we partner directly with smallholder estates to ensure transparent pricing and peak harvest freshness.",
    hashtags: "#directtrade #coffeeroaster #sustainablecoffee",
    cta: "Read our sourcing notes on the blog.",
    mediaUrl: "",
    status: "DRAFT",
    scheduledAt: null,
    createdBy: "Demo User",
    updatedAt: new Date(Date.now() - day).toISOString(),
    platforms: [
      {
        platform: "LINKEDIN",
        customCaption: "",
        status: "DRAFT",
        publishedUrl: null,
        errorMessage: null,
      },
    ],
  },
  {
    id: 104,
    workspaceId: 1,
    title: "Autumn spiced cold brew wrap-up",
    masterCaption:
      "Thank you for making our Autumn Spiced Cold Brew our fastest-selling seasonal drink yet. Over 1,400 bottles poured this month!",
    hashtags: "#coldbrew #thankyou #localbusiness",
    cta: "Stay tuned for our winter lineup.",
    mediaUrl: "",
    status: "PUBLISHED",
    scheduledAt: new Date(Date.now() - 3 * day).toISOString(),
    createdBy: "Demo User",
    updatedAt: new Date(Date.now() - 3 * day).toISOString(),
    platforms: [
      {
        platform: "FACEBOOK",
        customCaption: "",
        status: "PUBLISHED",
        publishedUrl: "https://facebook.example/posts/99182",
        errorMessage: null,
      },
    ],
  },
  {
    id: 105,
    workspaceId: 1,
    title: "Flash Friday pastry bundle",
    masterCaption:
      "Two sourdough croissants + two flat whites for ₹499 until 4 PM today!",
    hashtags: "#fridaytreat #bakery #coffeecombo",
    cta: "Walk in and mention this post.",
    mediaUrl: "",
    status: "FAILED",
    scheduledAt: new Date(Date.now() - day).toISOString(),
    createdBy: "Demo User",
    updatedAt: new Date(Date.now() - day).toISOString(),
    platforms: [
      {
        platform: "FACEBOOK",
        customCaption: "",
        status: "FAILED",
        publishedUrl: null,
        errorMessage:
          "OAuth token expired or missing pages_manage_posts permission (Mock Error 190).",
      },
    ],
  },
];

const mockLogs = [
  {
    id: 5001,
    workspaceId: 1,
    postId: 104,
    postTitle: "Autumn spiced cold brew wrap-up",
    platform: "FACEBOOK",
    providerMode: "MOCK",
    attempt: 1,
    status: "SUCCESS",
    responseCode: 200,
    message:
      "Published via MockSocialProvider (simulated external ID: mock_fb_99182)",
    executedAt: new Date(Date.now() - 3 * day).toISOString(),
  },
  {
    id: 5002,
    workspaceId: 1,
    postId: 105,
    postTitle: "Flash Friday pastry bundle",
    platform: "FACEBOOK",
    providerMode: "MOCK",
    attempt: 3,
    status: "FAILED",
    responseCode: 401,
    message:
      "Max retries (3/3) reached: Token validation failed before dispatch.",
    executedAt: new Date(Date.now() - day).toISOString(),
  },
];

// GET /workspaces/{wid}/posts
export async function getPosts(
  wid,
  { status = "ALL", platform = "ALL", search = "" } = {},
) {
  if (!USE_MOCK) {
    return (
      await http.get(`/workspaces/${wid}/posts`, {
        params: { status, platform, search },
      })
    ).data;
  }
  await delay(250);
  const q = search.trim().toLowerCase();
  return mockPosts
    .filter((p) => p.workspaceId === wid)
    .filter((p) => status === "ALL" || p.status === status)
    .filter(
      (p) =>
        platform === "ALL" ||
        p.platforms.some((pl) => pl.platform === platform),
    )
    .filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.masterCaption.toLowerCase().includes(q) ||
        p.hashtags.toLowerCase().includes(q),
    )
    .map((p) => structuredClone(p));
}

// POST /workspaces/{wid}/posts
export async function createPost(wid, payload) {
  if (!USE_MOCK)
    return (await http.post(`/workspaces/${wid}/posts`, payload)).data;
  await delay(300);
  const status = payload.status || "DRAFT";
  const created = {
    id: nextId++,
    workspaceId: wid,
    title: payload.title,
    masterCaption: payload.masterCaption,
    hashtags: payload.hashtags || "",
    cta: payload.cta || "",
    mediaUrl: payload.mediaUrl || "",
    status,
    scheduledAt: payload.scheduledAt || null,
    createdBy: "Demo User",
    updatedAt: new Date().toISOString(),
    platforms: (payload.platforms || []).map((pl) => ({
      platform: pl.platform,
      customCaption: pl.customCaption || "",
      status,
      publishedUrl: null,
      errorMessage: null,
    })),
  };
  mockPosts.unshift(created);
  return structuredClone(created);
}

// PUT /workspaces/{wid}/posts/{id}
export async function updatePost(wid, id, payload) {
  if (!USE_MOCK)
    return (await http.put(`/workspaces/${wid}/posts/${id}`, payload)).data;
  await delay(250);
  const idx = mockPosts.findIndex((p) => p.workspaceId === wid && p.id === id);
  if (idx < 0) throw new Error("Post not found.");
  const existing = mockPosts[idx];
  const nextStatus = payload.status || existing.status;
  const updated = {
    ...existing,
    ...payload,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
    platforms: (payload.platforms || existing.platforms).map((pl) => ({
      platform: pl.platform,
      customCaption: pl.customCaption || "",
      status: nextStatus,
      publishedUrl: pl.publishedUrl || null,
      errorMessage: null,
    })),
  };
  mockPosts[idx] = updated;
  return structuredClone(updated);
}

// DELETE /workspaces/{wid}/posts/{id}
export async function deletePost(wid, id) {
  if (!USE_MOCK) {
    await http.delete(`/workspaces/${wid}/posts/${id}`);
    return;
  }
  await delay(200);
  const idx = mockPosts.findIndex((p) => p.workspaceId === wid && p.id === id);
  if (idx >= 0) mockPosts.splice(idx, 1);
}

// POST /workspaces/{wid}/posts/{id}/transition (submit, approve, reject, schedule)
export async function transitionPostStatus(
  wid,
  id,
  { action, scheduledAt = null, note = "" },
) {
  if (!USE_MOCK) {
    return (
      await http.post(`/workspaces/${wid}/posts/${id}/transition`, {
        action,
        scheduledAt,
        note,
      })
    ).data;
  }
  await delay(250);
  const post = mockPosts.find((p) => p.workspaceId === wid && p.id === id);
  if (!post) throw new Error("Post not found.");

  const map = {
    SUBMIT_APPROVAL: "PENDING_APPROVAL",
    APPROVE: "APPROVED",
    REJECT: "DRAFT",
    SCHEDULE: "SCHEDULED",
    CANCEL: "CANCELLED",
  };
  const nextStatus = map[action];
  if (!nextStatus) throw new Error("Invalid workflow transition.");
  if (action === "SCHEDULE" && !scheduledAt && !post.scheduledAt) {
    throw new Error("A scheduled date and time is required.");
  }

  post.status = nextStatus;
  if (scheduledAt) post.scheduledAt = scheduledAt;
  post.updatedAt = new Date().toISOString();
  post.platforms = post.platforms.map((pl) => ({
    ...pl,
    status: nextStatus,
    errorMessage: null,
  }));
  return structuredClone(post);
}

// GET /workspaces/{wid}/publishing-logs
export async function getPublishingLogs(wid) {
  if (!USE_MOCK)
    return (await http.get(`/workspaces/${wid}/publishing-logs`)).data;
  await delay(250);
  return mockLogs
    .filter((l) => l.workspaceId === wid)
    .map((l) => structuredClone(l));
}

// POST /workspaces/{wid}/posts/{id}/retry
export async function retryFailedPost(wid, postId) {
  if (!USE_MOCK)
    return (await http.post(`/workspaces/${wid}/posts/${postId}/retry`)).data;
  await delay(350);
  const post = mockPosts.find((p) => p.workspaceId === wid && p.id === postId);
  if (!post) throw new Error("Post not found.");
  post.status = "SCHEDULED";
  post.scheduledAt = new Date(Date.now() + 600000).toISOString();
  post.updatedAt = new Date().toISOString();
  post.platforms = post.platforms.map((pl) => ({
    ...pl,
    status: "SCHEDULED",
    errorMessage: null,
  }));
  mockLogs.unshift({
    id: Date.now(),
    workspaceId: wid,
    postId: post.id,
    postTitle: post.title,
    platform: post.platforms[0]?.platform || "FACEBOOK",
    providerMode: "MOCK",
    attempt: 1,
    status: "REQUEUED",
    responseCode: 202,
    message: "Re-queued for Spring Scheduler worker dispatch.",
    executedAt: new Date().toISOString(),
  });
  return structuredClone(post);
}
