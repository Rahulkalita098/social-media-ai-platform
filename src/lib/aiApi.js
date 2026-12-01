// Workspace-scoped AI Content Studio API.
// Mirrors the planned Spring Boot AIController + GeminiLlmClient contract.
import { http, USE_MOCK, delay } from "./api";
import { getBusinessProfile } from "./workspaceApi";
import { createPost } from "./contentApi";

const mockHistory = [
  {
    id: 901,
    workspaceId: 1,
    type: "STRATEGY",
    promptSummary: "Full Q4 Brand Strategy & Content Pillars",
    model: "gemini-2.5-pro (mock)",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];

function slugTag(str) {
  return "#" + (str || "brand").toLowerCase().replace(/[^a-z0-9]/g, "");
}

// POST /workspaces/{wid}/ai/strategy
export async function generateBrandStrategy(
  wid,
  { goal = "Grow brand awareness and footfall" } = {},
) {
  if (!USE_MOCK)
    return (await http.post(`/workspaces/${wid}/ai/strategy`, { goal })).data;
  await delay(650);
  const profile = await getBusinessProfile(wid);
  const industry = profile.industry || "Local Business";
  const audience = profile.targetAudience || "Urban professionals and families";
  const tone = profile.brandTone || "FRIENDLY";
  const products =
    profile.productsServices || "Signature products and services";

  const result = {
    brandVoiceAnalysis: `Your brand communicates in a ${tone.toLowerCase()} voice tailored for ${industry}. Emphasize authenticity, clarity, and community connection while keeping calls-to-action approachable.`,
    refinedAudience: `${audience} — actively discovering local recommendations on Instagram and professional stories on LinkedIn.`,
    contentPillars: [
      {
        title: "Behind the Craft",
        ratio: "35%",
        description: `Showcase how ${products} are created, sourced, and perfected daily.`,
      },
      {
        title: "Customer Stories & Proof",
        ratio: "25%",
        description:
          "Highlight real customer moments, reviews, and community milestones.",
      },
      {
        title: "Educational Tips & Guides",
        ratio: "25%",
        description: `Actionable tips related to ${industry} that position your brand as a trusted expert.`,
      },
      {
        title: "Offers, Events & Launches",
        ratio: "15%",
        description: `Time-sensitive announcements aligned with your goal: ${goal}.`,
      },
    ],
    recommendedSchedule: [
      {
        platform: "INSTAGRAM",
        bestDays: "Tue, Thu, Sat",
        bestTime: "11:30 AM & 7:00 PM",
      },
      { platform: "LINKEDIN", bestDays: "Tue, Wed", bestTime: "9:30 AM" },
      { platform: "FACEBOOK", bestDays: "Fri, Sun", bestTime: "1:00 PM" },
    ],
  };

  mockHistory.unshift({
    id: Date.now(),
    workspaceId: wid,
    type: "STRATEGY",
    promptSummary: `Strategy: ${goal}`,
    model: "gemini-2.5-pro (mock)",
    createdAt: new Date().toISOString(),
  });

  return result;
}

// POST /workspaces/{wid}/ai/captions
export async function generateCaptions(
  wid,
  { topic, platform = "INSTAGRAM", tone = "" },
) {
  if (!USE_MOCK)
    return (
      await http.post(`/workspaces/${wid}/ai/captions`, {
        topic,
        platform,
        tone,
      })
    ).data;
  await delay(550);
  const profile = await getBusinessProfile(wid);
  const activeTone = tone || profile.brandTone || "FRIENDLY";
  const baseTag = slugTag(profile.industry);

  const variants = [
    {
      angle: "Storytelling Hook",
      caption: `There is a story behind every detail of ${topic}. We built this for people who appreciate real quality without shortcuts.\n\nCome experience the difference firsthand.`,
      hashtags: `${baseTag} #behindthescenes #craftsmanship #communityfirst`,
      cta: "Save this post for your next visit or share it with a friend.",
    },
    {
      angle: "Value & Action",
      caption: `Looking for a better way to experience ${topic}? Here is what makes our approach stand out—designed around ${profile.targetAudience || "your daily routine"}.`,
      hashtags: `${baseTag} #dailyinspiration #localfavorites #qualitymatters`,
      cta: "Tap the link in bio to explore full details today.",
    },
    {
      angle: `Short & Punchy (${activeTone})`,
      caption: `${topic} — done right. Limited spots and fresh drops all week long.`,
      hashtags: `${baseTag} #newdrop #trendingnow #musttry`,
      cta: "Comment below if you want early access!",
    },
  ];

  mockHistory.unshift({
    id: Date.now(),
    workspaceId: wid,
    type: "CAPTION_PACK",
    promptSummary: `${platform} captions for "${topic}"`,
    model: "gemini-2.5-flash (mock)",
    createdAt: new Date().toISOString(),
  });

  return { variants };
}

// POST /workspaces/{wid}/ai/monthly-calendar
export async function generateMonthlyCalendar(
  wid,
  {
    monthLabel = "Next 4 Weeks",
    postsPerWeek = 3,
    platforms = ["INSTAGRAM", "LINKEDIN"],
  },
) {
  if (!USE_MOCK) {
    return (
      await http.post(`/workspaces/${wid}/ai/monthly-calendar`, {
        monthLabel,
        postsPerWeek,
        platforms,
      })
    ).data;
  }
  await delay(750);
  const profile = await getBusinessProfile(wid);
  const products = profile.productsServices || "our core offerings";
  const baseTag = slugTag(profile.industry);

  const templates = [
    {
      pillar: "Behind the Craft",
      title: "How we prepare our signature experience",
      caption: `Ever wondered what goes into ${products}? Here is a closer look at the daily ritual and quality checks behind every order.`,
      cta: "Drop your questions in the comments!",
    },
    {
      pillar: "Educational",
      title: "3 mistakes people make when choosing quality",
      caption: `Not all options are created equal. Keep these 3 simple benchmarks in mind next time you are evaluating ${profile.industry || "services"}.`,
      cta: "Bookmark this checklist for later.",
    },
    {
      pillar: "Community Proof",
      title: "Customer spotlight of the week",
      caption: `Nothing beats hearing how ${products} became part of your weekly routine. Thank you for supporting independent craftsmanship!`,
      cta: "Tag us in your moments to get featured.",
    },
    {
      pillar: "Offer / Launch",
      title: "Weekend highlight & seasonal feature",
      caption: `Make this weekend count. Swing by or book ahead to enjoy our curated seasonal feature crafted for ${profile.targetAudience || "our community"}.`,
      cta: "Reserve your spot via the link in bio.",
    },
  ];

  const total = Math.min(16, Math.max(4, postsPerWeek * 4));
  const items = [];
  const startBase = Date.now() + 86400000 * 2;

  for (let i = 0; i < total; i++) {
    const tpl = templates[i % templates.length];
    const dayOffset = Math.floor((i * 28) / total);
    const scheduledDate = new Date(startBase + dayOffset * 86400000);
    scheduledDate.setHours(11, 0, 0, 0);

    items.push({
      tempId: `cal-${i + 1}`,
      week: Math.floor(i / postsPerWeek) + 1,
      pillar: tpl.pillar,
      title: `W${Math.floor(i / postsPerWeek) + 1}: ${tpl.title}`,
      masterCaption: tpl.caption,
      hashtags: `${baseTag} #contentseries #${tpl.pillar.toLowerCase().replace(/\s+/g, "")}`,
      cta: tpl.cta,
      suggestedDate: scheduledDate.toISOString(),
      platforms: [platforms[i % platforms.length]],
    });
  }

  mockHistory.unshift({
    id: Date.now(),
    workspaceId: wid,
    type: "MONTHLY_CALENDAR",
    promptSummary: `${total}-post calendar (${monthLabel})`,
    model: "gemini-2.5-pro (mock)",
    createdAt: new Date().toISOString(),
  });

  return { items };
}

// Persists generated monthly calendar items as real DRAFT posts in contentApi
export async function commitCalendarItemsToDrafts(wid, items) {
  const created = [];
  for (const item of items) {
    const post = await createPost(wid, {
      title: item.title,
      masterCaption: item.masterCaption,
      hashtags: item.hashtags,
      cta: item.cta,
      scheduledAt: item.suggestedDate,
      status: "DRAFT",
      platforms: item.platforms.map((platform) => ({
        platform,
        customCaption: "",
      })),
    });
    created.push(post);
  }
  return created;
}

// GET /workspaces/{wid}/ai/history
export async function getAiHistory(wid) {
  if (!USE_MOCK) return (await http.get(`/workspaces/${wid}/ai/history`)).data;
  await delay(150);
  return mockHistory
    .filter((h) => h.workspaceId === wid)
    .map((h) => ({ ...h }));
}
