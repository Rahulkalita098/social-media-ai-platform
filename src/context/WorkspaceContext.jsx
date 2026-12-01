"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getWorkspaces } from "@/lib/api";

const WsCtx = createContext(null);

// The URL (/w/{id}/...) is the source of truth when present; otherwise the first workspace.
// UX state only: the backend re-authorizes the workspace on every request.
export function WorkspaceProvider({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const ws = await getWorkspaces();
    setWorkspaces(ws);
    setActiveId((cur) => (ws.some((w) => w.id === cur) ? cur : ws[0]?.id ?? null));
    setLoading(false);
    return ws;
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    const m = pathname.match(/^\/w\/(\d+)/);
    if (m) setActiveId(Number(m[1]));
  }, [pathname]);

  const select = useCallback((id) => {
    setActiveId(id);
    if (/^\/w\/\d+/.test(pathname)) router.push(pathname.replace(/^\/w\/\d+/, `/w/${id}`));
  }, [pathname, router]);

  const active = workspaces.find((w) => w.id === activeId) ?? null;
  return <WsCtx.Provider value={{ workspaces, activeId, active, loading, refresh, setActiveId: select }}>{children}</WsCtx.Provider>;
}

export const useWorkspace = () => useContext(WsCtx);
