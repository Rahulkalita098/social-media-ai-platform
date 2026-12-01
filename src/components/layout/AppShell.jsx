"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Layers, PenSquare, Sparkles, CalendarDays, Send, BarChart3,
  Share2, Building2, Bell, Settings, CreditCard, Menu, LogOut, Briefcase,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/context/AuthContext";
import ThemeMenu from "@/components/ui/ThemeMenu";

// Grouped by workflow: create -> publish -> measure -> configure.
const sections = (wid) => [
  { title: null, items: [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Workspaces", href: "/workspaces", icon: Layers },
  ] },
  { title: "Create", items: [
    { label: "Content Studio", href: `/w/${wid}/studio`, icon: PenSquare },
    { label: "AI Generator", href: `/w/${wid}/studio/ai`, icon: Sparkles },
  ]},
  { title: "Publish", items: [
    { label: "Calendar", href: `/w/${wid}/calendar`, icon: CalendarDays },
    { label: "Publishing History", href: `/w/${wid}/publishing`, icon: Send },
  ]},
  { title: "Insights", items: [
    { label: "Analytics", href: `/w/${wid}/analytics`, icon: BarChart3 },
    { label: "Notifications", href: `/w/${wid}/notifications`, icon: Bell },
  ]},
  { title: "Workspace", items: [
    { label: "Social Accounts", href: `/w/${wid}/social-accounts`, icon: Share2 },
    { label: "Business Profile", href: `/w/${wid}/business-profile`, icon: Building2 },
    { label: "Settings", href: `/w/${wid}/settings`, icon: Settings },
    { label: "Subscription", href: `/w/${wid}/subscription`, icon: CreditCard },
  ]},
];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const { workspaces, activeId, setActiveId } = useWorkspace();
  const { user, logout } = useAuth();

  return (
    <div className="drawer lg:drawer-open">
      <input id="nav-drawer" type="checkbox" className="drawer-toggle" />

      <div className="drawer-content flex flex-col min-w-0">
        <header className="flex items-center gap-3 p-4 lg:hidden">
          <label htmlFor="nav-drawer" className="ds-btn !px-3" aria-label="Open menu"><Menu size={18} /></label>
          <span className="font-bold">SMP</span>
        </header>
        <main className="p-4 lg:p-10">{children}</main>
      </div>

      <div className="drawer-side z-20">
        <label htmlFor="nav-drawer" aria-label="Close menu" className="drawer-overlay" />
        <aside className="ds-sidebar w-72 min-h-full p-5 flex flex-col gap-6">
          <div className="flex items-center gap-3 px-1">
            <span className="ds-well grid place-items-center w-10 h-10 font-bold" style={{ color: "var(--accent)" }}>S</span>
            <span className="text-lg font-bold">SMP</span>
          </div>

          <div>
            <label htmlFor="ws" className="block text-xs uppercase tracking-wider px-1 pb-2" style={{ color: "var(--muted)" }}>
              Workspace
            </label>
            <select id="ws" className="ds-input" value={activeId ?? ""}
                    onChange={(e) => setActiveId(Number(e.target.value))}>
              {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>

          <nav aria-label="Main" className="flex flex-col gap-5">
            {sections(activeId).map((s, i) => (
              <div key={i}>
                {s.title && (
                  <div className="text-xs uppercase tracking-wider px-3 pb-2" style={{ color: "var(--muted)" }}>
                    {s.title}
                  </div>
                )}
                <ul className="flex flex-col gap-1">
                  {s.items.map(({ label, href, icon: Icon }) => (
                    <li key={href}>
                      <Link href={href} className="ds-nav-link" aria-current={pathname === href ? "page" : undefined}>
                        <Icon size={18} /> {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="mt-auto"><ThemeMenu /></div>

          <div className="ds-well p-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{user.fullName}</div>
              <div className="text-xs truncate" style={{ color: "var(--muted)" }}>{user.email}</div>
            </div>
            <button onClick={logout} className="ds-btn !px-3" aria-label="Log out"><LogOut size={16} /></button>
          </div>
        </aside>
      </div>
    </div>
  );
}
