import AuthGuard from "@/components/auth/AuthGuard";
import { WorkspaceProvider } from "@/context/WorkspaceContext";
import AppShell from "@/components/layout/AppShell";

export default function AppLayout({ children }) {
  return (
    <AuthGuard>
      <WorkspaceProvider>
        <AppShell>{children}</AppShell>
      </WorkspaceProvider>
    </AuthGuard>
  );
}
