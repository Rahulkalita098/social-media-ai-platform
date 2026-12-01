// Workspace-scoped API calls. Same rule as api.js: mock shapes mirror the planned REST contract.
import { http, USE_MOCK, delay, mockWorkspaces } from "./api";

// ---- Workspaces ----
// POST /workspaces
export async function createWorkspace({ name, timezone }) {
  if (!USE_MOCK) return (await http.post("/workspaces", { name, timezone })).data;
  await delay();
  const ws = { id: Math.max(0, ...mockWorkspaces.map((w) => w.id)) + 1, name, role: "OWNER", timezone };
  mockWorkspaces.push(ws);
  return ws;
}

// ---- Business profile ----
const mockProfiles = {
  1: {
    industry: "Food & Beverage", website: "https://brewandbloom.example",
    description: "Neighbourhood specialty coffee shop and bakery focused on locally sourced ingredients.",
    targetAudience: "Young professionals and students, 18-35, who care about quality and community.",
    brandTone: "FRIENDLY", productsServices: "Specialty coffee, pastries, catering, workshops",
    brandGuidelines: "Warm and welcoming. Avoid slang. Always mention locally sourced.", location: "Guwahati, Assam",
  },
};
const emptyProfile = { industry: "", website: "", description: "", targetAudience: "", brandTone: "PROFESSIONAL", productsServices: "", brandGuidelines: "", location: "" };

// GET /workspaces/{wid}/business-profile
export async function getBusinessProfile(wid) {
  if (!USE_MOCK) return (await http.get(`/workspaces/${wid}/business-profile`)).data;
  await delay();
  return { ...emptyProfile, ...(mockProfiles[wid] ?? {}) };
}

// PUT /workspaces/{wid}/business-profile
export async function saveBusinessProfile(wid, profile) {
  if (!USE_MOCK) return (await http.put(`/workspaces/${wid}/business-profile`, profile)).data;
  await delay();
  mockProfiles[wid] = { ...profile };
  return mockProfiles[wid];
}

// ---- Social accounts ----
const day = 86400000;
const mockAccounts = {
  1: [
    { id: 1, provider: "FACEBOOK", displayName: "Brew & Bloom Cafe", status: "ACTIVE", tokenExpiresAt: new Date(Date.now() + 50 * day).toISOString(), demo: true },
    { id: 2, provider: "INSTAGRAM", displayName: "@brewandbloom", status: "EXPIRING", tokenExpiresAt: new Date(Date.now() + 5 * day).toISOString(), demo: true },
  ],
};

// GET /workspaces/{wid}/social-accounts
export async function getSocialAccounts(wid) {
  if (!USE_MOCK) return (await http.get(`/workspaces/${wid}/social-accounts`)).data;
  await delay();
  return [...(mockAccounts[wid] ?? [])];
}

// Real mode: backend returns the provider's authorization URL and the browser leaves for OAuth.
// Mock mode: adds a clearly flagged demo account instead.
export async function connectSocialAccount(wid, provider) {
  if (!USE_MOCK) {
    const { data } = await http.post(`/workspaces/${wid}/social-accounts/oauth/${provider}/start`);
    window.location.assign(data.authorizationUrl);
    return null;
  }
  await delay(600);
  const list = (mockAccounts[wid] ??= []);
  const acc = { id: Date.now(), provider, displayName: `Demo ${provider} account`, status: "ACTIVE", tokenExpiresAt: new Date(Date.now() + 60 * day).toISOString(), demo: true };
  list.push(acc);
  return acc;
}

// DELETE /workspaces/{wid}/social-accounts/{id}
export async function disconnectSocialAccount(wid, id) {
  if (!USE_MOCK) return http.delete(`/workspaces/${wid}/social-accounts/${id}`);
  await delay();
  mockAccounts[wid] = (mockAccounts[wid] ?? []).filter((a) => a.id !== id);
}
