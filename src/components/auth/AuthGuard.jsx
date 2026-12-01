"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

// UX only: hides pages from logged-out users. Real protection is the backend (JWT + tenant checks).
export default function AuthGuard({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  if (loading || !user) {
    return <div className="min-h-screen grid place-items-center"><span className="loading loading-spinner loading-lg" aria-label="Loading" /></div>;
  }
  return children;
}
