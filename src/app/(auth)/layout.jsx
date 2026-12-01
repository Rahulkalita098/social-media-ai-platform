import Link from "next/link";
import ThemeMenu from "@/components/ui/ThemeMenu";

export default function AuthLayout({ children }) {
  return (
    <main className="min-h-screen grid place-items-center p-6 relative">
      <div className="absolute top-4 right-4 w-64"><ThemeMenu /></div>
      <div className="w-full max-w-md space-y-6">
        <Link href="/" className="flex items-center justify-center gap-3">
          <span className="ds-well grid place-items-center w-10 h-10 font-bold" style={{ color: "var(--accent)" }}>S</span>
          <span className="text-xl font-bold font-display">SMP</span>
        </Link>
        <div className="ds-panel p-8">{children}</div>
      </div>
    </main>
  );
}
