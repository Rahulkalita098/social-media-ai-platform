// Workspace-scoped Analytics, Notifications, Team Members & Subscription API.
// Mirrors the planned Spring Boot REST contract so flipping USE_MOCK is mechanical.
import { http, USE_MOCK, delay } from "./api";
import { getPosts } from "./contentApi";

const mockNotifications = [
  {
    id: 701,
    workspaceId: 1,
    type: "PUBLISHING_FAILURE",
    title: "Post failed to publish on Facebook",
    message:
      '"Flash Friday pastry bundle" failed after 3 attempts: OAuth token expired or missing permission.',
    read: false,
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    id: 702,
    workspaceId: 1,
    type: "TOKEN_EXPIRING",
    title: "Facebook Page token expiring in 5 days",
    message:
      'Reconnect "Brew & Bloom Page" in Social Accounts to avoid scheduled post interruptions.',
    read: false,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 703,
    workspaceId: 1,
    type: "APPROVAL_REQUEST",
    title: "Post submitted for approval",
    message: '"Weekend latte art & brewing workshop" is awaiting review.',
    read: true,
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 704,
    workspaceId: 1,
    type: "PUBLISHING_SUCCESS",
    title: "Post published successfully",
    message: '"Autumn spiced cold brew wrap-up" went live on Facebook.',
    read: true,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
];

const mockMembers = {
  1: [
    {
      id: 1,
      userId: 1,
      fullName: "Demo User",
      email: "demo@smp.dev",
      role: "OWNER",
      joinedAt: "2026-08-10T09:00:00Z",
    },
    {
      id: 2,
      userId: 2,
      fullName: "Ananya Sharma",
      email: "ananya@brewandbloom.example",
      role: "ADMIN",
      joinedAt: "2026-09-02T11:30:00Z",
    },
    {
      id: 3,
      userId: 3,
      fullName: "Rohan Das",
      email: "rohan@brewandbloom.example",
      role: "EDITOR",
      joinedAt: "2026-10-14T14:15:00Z",
    },
  ],
};

const mockSubscriptions = {
  1: {
    planCode: "PRO_AGENCY",
    planName: "Pro Growth",
    status: "ACTIVE",
    billingCycle: "MONTHLY",
    priceInr: 2499,
    renewsAt: new Date(Date.now() + 86400000 * 21).toISOString(),
    usage: {
      workspaces: { used: 3, limit: 10 },
      socialAccounts: { used: 2, limit: 15 },
      aiGenerationsMonth: { used: 18, limit: 150 },
      teamMembers: { used: 3, limit: 10 },
    },
  },
};

// GET /workspaces/{wid}/analytics
export async function getWorkspaceAnalytics(wid) {
  if (!USE_MOCK) return (await http.get(`/workspaces/${wid}/analytics`)).data;
  await delay(300);
  const posts = await getPosts(wid);
  const byStatus = {
    total: posts.length,
    published: posts.filter((p) => p.status === "PUBLISHED").length,
    scheduled: posts.filter((p) => p.status === "SCHEDULED").length,
    pendingApproval: posts.filter((p) => p.status === "PENDING_APPROVAL")
      .length,
    drafts: posts.filter((p) => p.status === "DRAFT").length,
    failed: posts.filter((p) => p.status === "FAILED").length,
  };

  return {
    dataSource: "DEMO_SIMULATED", // Explicitly distinguishes demo telemetry from live platform OAuth insights
    kpis: {
      ...byStatus,
      totalReach: wid === 1 ? 18420 : 4120,
      engagementRate: wid === 1 ? 4.8 : 3.2,
      clicks: wid === 1 ? 642 : 129,
    },
    platformBreakdown: [
      {
        platform: "INSTAGRAM",
        posts: 18,
        impressions: 10400,
        engagements: 540,
        connected: true,
      },
      {
        platform: "FACEBOOK",
        posts: 14,
        impressions: 5120,
        engagements: 210,
        connected: true,
      },
      {
        platform: "LINKEDIN",
        posts: 10,
        impressions: 2900,
        engagements: 134,
        connected: false,
      },
    ],
    monthlyActivity: [
      { month: "Jul", published: 8, scheduled: 2 },
      { month: "Aug", published: 12, scheduled: 3 },
      { month: "Sep", published: 15, scheduled: 4 },
      { month: "Oct", published: 19, scheduled: 5 },
      { month: "Nov", published: 22, scheduled: 8 },
      {
        month: "Dec",
        published: byStatus.published,
        scheduled: byStatus.scheduled,
      },
    ],
  };
}

// GET /workspaces/{wid}/notifications
export async function getNotifications(wid) {
  if (!USE_MOCK)
    return (await http.get(`/workspaces/${wid}/notifications`)).data;
  await delay(200);
  return mockNotifications
    .filter((n) => n.workspaceId === wid)
    .map((n) => ({ ...n }));
}

// POST /workspaces/{wid}/notifications/{id}/read
export async function markNotificationRead(wid, id) {
  if (!USE_MOCK)
    return (await http.post(`/workspaces/${wid}/notifications/${id}/read`))
      .data;
  const item = mockNotifications.find(
    (n) => n.workspaceId === wid && n.id === id,
  );
  if (item) item.read = true;
}

// POST /workspaces/{wid}/notifications/read-all
export async function markAllNotificationsRead(wid) {
  if (!USE_MOCK)
    return (await http.post(`/workspaces/${wid}/notifications/read-all`)).data;
  mockNotifications.forEach((n) => {
    if (n.workspaceId === wid) n.read = true;
  });
}

// GET /workspaces/{wid}/members
export async function getWorkspaceMembers(wid) {
  if (!USE_MOCK) return (await http.get(`/workspaces/${wid}/members`)).data;
  await delay(200);
  return (
    mockMembers[wid] || [
      {
        id: 1,
        userId: 1,
        fullName: "Demo User",
        email: "demo@smp.dev",
        role: "OWNER",
        joinedAt: new Date().toISOString(),
      },
    ]
  ).map((m) => ({ ...m }));
}

// POST /workspaces/{wid}/members
export async function inviteWorkspaceMember(wid, { email, role }) {
  if (!USE_MOCK)
    return (await http.post(`/workspaces/${wid}/members`, { email, role }))
      .data;
  await delay(300);
  const list = (mockMembers[wid] ??= []);
  if (list.some((m) => m.email.toLowerCase() === email.toLowerCase())) {
    throw new Error("User is already a member of this workspace.");
  }
  const member = {
    id: Date.now(),
    userId: Date.now(),
    fullName: email.split("@")[0],
    email: email.toLowerCase(),
    role,
    joinedAt: new Date().toISOString(),
  };
  list.push(member);
  return { ...member };
}

// PATCH /workspaces/{wid}/members/{memberId}
export async function updateMemberRole(wid, memberId, role) {
  if (!USE_MOCK)
    return (
      await http.patch(`/workspaces/${wid}/members/${memberId}`, { role })
    ).data;
  await delay(200);
  const member = (mockMembers[wid] || []).find((m) => m.id === memberId);
  if (member) member.role = role;
  return { ...member };
}

// GET /workspaces/{wid}/subscription
export async function getWorkspaceSubscription(wid) {
  if (!USE_MOCK)
    return (await http.get(`/workspaces/${wid}/subscription`)).data;
  await delay(200);
  return structuredClone(
    mockSubscriptions[wid] || {
      planCode: "STARTER",
      planName: "Starter Free",
      status: "ACTIVE",
      billingCycle: "MONTHLY",
      priceInr: 0,
      renewsAt: null,
      usage: {
        workspaces: { used: 1, limit: 2 },
        socialAccounts: { used: 1, limit: 3 },
        aiGenerationsMonth: { used: 4, limit: 25 },
        teamMembers: { used: 1, limit: 2 },
      },
    },
  );
}
