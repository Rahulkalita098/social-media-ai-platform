// Single entry point for all data access. Pages never fetch directly.
// Mock responses mirror the planned REST contract so swapping is mechanical.
import axios from "axios";

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
export const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

export const http = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true, // refresh token lives in an httpOnly cookie
});

// ---- Access token: memory only (never localStorage) ----
let accessToken = null;
let onAuthFailure = null;
export const setAccessToken = (t) => { accessToken = t; };
export const setAuthFailureHandler = (fn) => { onAuthFailure = fn; };

http.interceptors.request.use((cfg) => {
  if (accessToken) cfg.headers.Authorization = `Bearer ${accessToken}`;
  return cfg;
});

// On 401: refresh once (shared by all concurrent requests), then retry the original.
http.interceptors.response.use(
  (r) => r,
  async (err) => {
    const orig = err.config;
    if (err.response?.status === 401 && orig && !orig._retry && !orig.url?.includes("/auth/")) {
      orig._retry = true;
      try { await refreshOnce(); return http(orig); }
      catch { onAuthFailure?.(); }
    }
    return Promise.reject(err);
  }
);

export const errorMessage = (err) =>
  err?.response?.data?.detail || err?.response?.data?.message || err?.message || "Something went wrong.";

// ---- Auth ----
// Single-flight matters: with refresh-token rotation, two parallel refresh calls
// (e.g. React StrictMode's double effect in dev) would look like token reuse to the backend.
let refreshing = null;
export function refreshOnce() {
  refreshing ??= doRefresh().finally(() => { refreshing = null; });
  return refreshing;
}

// MOCK ONLY: users live in memory; the "session" stands in for the httpOnly refresh cookie.
const mockUsers = [{ id: 1, email: "demo@smp.dev", password: "Password123!", fullName: "Demo User", platformRole: "USER" }];
const publicUser = ({ password, ...u }) => u;
const mockSession = {
  get: () => { try { return JSON.parse(sessionStorage.getItem("smp_mock_session")); } catch { return null; } },
  set: (u) => sessionStorage.setItem("smp_mock_session", JSON.stringify(u)),
  clear: () => sessionStorage.removeItem("smp_mock_session"),
};

async function doRefresh() {
  if (!USE_MOCK) {
    const { data } = await http.post("/auth/refresh");
    setAccessToken(data.accessToken);
    return data.user;
  }
  await delay(200);
  const u = mockSession.get();
  if (!u) throw new Error("No session");
  setAccessToken("mock-access-token");
  return u;
}

// POST /auth/login
export async function login(email, password) {
  if (!USE_MOCK) {
    const { data } = await http.post("/auth/login", { email, password });
    setAccessToken(data.accessToken);
    return data.user;
  }
  await delay();
  const found = mockUsers.find((u) => u.email === email.toLowerCase() && u.password === password);
  if (!found) throw new Error("Invalid email or password.");
  mockSession.set(publicUser(found)); setAccessToken("mock-access-token");
  return publicUser(found);
}

// POST /auth/register
export async function register({ fullName, email, password }) {
  if (!USE_MOCK) {
    const { data } = await http.post("/auth/register", { fullName, email, password });
    setAccessToken(data.accessToken);
    return data.user;
  }
  await delay();
  if (mockUsers.some((u) => u.email === email.toLowerCase())) throw new Error("An account with this email already exists.");
  const u = { id: mockUsers.length + 1, email: email.toLowerCase(), password, fullName, platformRole: "USER" };
  mockUsers.push(u); mockSession.set(publicUser(u)); setAccessToken("mock-access-token");
  return publicUser(u);
}

// POST /auth/logout (revokes the refresh token server-side)
export async function logout() {
  try { if (!USE_MOCK) await http.post("/auth/logout"); else mockSession.clear(); }
  finally { setAccessToken(null); }
}

// ---- Workspaces ----
// MOCK STATE (in memory, resets on restart)
const mockWorkspaces = [
  { id: 1, name: "Brew & Bloom Cafe", role: "OWNER", timezone: "Asia/Kolkata" },
  { id: 2, name: "Northwind Agency", role: "EDITOR", timezone: "Asia/Kolkata" },
  { id: 3, name: "Harbor Fitness", role: "VIEWER", timezone: "Asia/Kolkata" },
];
const emptyProfile = { industry: "", website: "", description: "", targetAudience: "", brandTone: "", productsServices: "", brandGuidelines: "", location: "" };
const mockProfiles = {
  1: { industry: "Food & Beverage", website: "https://brewbloom.example", description: "Neighbourhood specialty coffee roaster and cafe.",
       targetAudience: "Young professionals and students, 20-35", brandTone: "Friendly", productsServices: "Single-origin coffee, pastries, workshops",
       brandGuidelines: "Warm, never pushy. Use lowercase hashtags.", location: "Guwahati, Assam" },
};
const day = 86400000;
const mockAccounts = [
  { id: 1, workspaceId: 1, provider: "MOCK", displayName: "Mock Publisher (dev)", status: "ACTIVE", tokenExpiresAt: new Date(Date.now() + 60 * day).toISOString() },
  { id: 2, workspaceId: 1, provider: "FACEBOOK", displayName: "Brew & Bloom Page", status: "EXPIRING_SOON", tokenExpiresAt: new Date(Date.now() + 5 * day).toISOString() },
];

// GET /workspaces
export async function getWorkspaces() {
  if (!USE_MOCK) return (await http.get("/workspaces")).data;
  await delay();
  return mockWorkspaces.map((w) => ({ ...w }));
}

// POST /workspaces
export async function createWorkspace({ name, timezone }) {
  if (!USE_MOCK) return (await http.post("/workspaces", { name, timezone })).data;
  await delay();
  const w = { id: Math.max(...mockWorkspaces.map((x) => x.id)) + 1, name, timezone, role: "OWNER" };
  mockWorkspaces.push(w);
  return { ...w };
}

// GET /workspaces/{wid}/business-profile
export async function getBusinessProfile(wid) {
  if (!USE_MOCK) return (await http.get(`/workspaces/${wid}/business-profile`)).data;
  await delay();
  return { ...emptyProfile, ...(mockProfiles[wid] ?? {}) };
}

// PUT /workspaces/{wid}/business-profile
export async function updateBusinessProfile(wid, data) {
  if (!USE_MOCK) return (await http.put(`/workspaces/${wid}/business-profile`, data)).data;
  await delay();
  mockProfiles[wid] = { ...data };
  return { ...data };
}

// GET /workspaces/{wid}/social-accounts
export async function getSocialAccounts(wid) {
  if (!USE_MOCK) return (await http.get(`/workspaces/${wid}/social-accounts`)).data;
  await delay();
  return mockAccounts.filter((a) => a.workspaceId === wid).map((a) => ({ ...a }));
}

// POST /workspaces/{wid}/social-accounts/oauth/{provider}/start
// Real providers return { authUrl } and the browser is redirected to the platform's consent screen.
// Mock mode can only "connect" the MOCK provider.
export async function startSocialConnect(wid, provider) {
  if (!USE_MOCK) return (await http.post(`/workspaces/${wid}/social-accounts/oauth/${provider}/start`)).data;
  await delay();
  if (provider !== "MOCK") throw new Error("This provider is not available yet.");
  const a = { id: Date.now(), workspaceId: wid, provider: "MOCK", displayName: `Mock Publisher #${mockAccounts.length + 1}`,
              status: "ACTIVE", tokenExpiresAt: new Date(Date.now() + 60 * day).toISOString() };
  mockAccounts.push(a);
  return { connected: { ...a } };
}

// DELETE /workspaces/{wid}/social-accounts/{id}
export async function disconnectSocialAccount(wid, id) {
  if (!USE_MOCK) { await http.delete(`/workspaces/${wid}/social-accounts/${id}`); return; }
  await delay();
  const i = mockAccounts.findIndex((a) => a.id === id && a.workspaceId === wid);
  if (i >= 0) mockAccounts.splice(i, 1);
}

// GET /workspaces/{wid}/analytics/summary
export async function getDashboardSummary(workspaceId) {
  if (!USE_MOCK) return (await http.get(`/workspaces/${workspaceId}/analytics/summary`)).data;
  await delay();
  const big = workspaceId === 1;
  return {
    source: "mock", // "internal" | "platform" once the backend exists
    totals: big
      ? { posts: 42, published: 24, scheduled: 11, failed: 2, pendingApproval: 5 }
      : { posts: 17, published: 9, scheduled: 4, failed: 0, pendingApproval: 4 },
    upcoming: [
      { id: 101, title: big ? "Winter menu launch" : "Q1 campaign teaser", platform: "INSTAGRAM", scheduledAt: "2026-12-03T09:30:00Z", status: "SCHEDULED" },
      { id: 102, title: big ? "Behind the scenes: roasting" : "Case study: Acme", platform: "FACEBOOK", scheduledAt: "2026-12-04T12:00:00Z", status: "SCHEDULED" },
      { id: 103, title: big ? "Customer story" : "Hiring announcement", platform: "LINKEDIN", scheduledAt: "2026-12-05T04:00:00Z", status: "SCHEDULED" },
    ],
  };
}
