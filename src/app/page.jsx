import Link from "next/link";
import ThemeMenu from "@/components/ui/ThemeMenu";
import { Sparkles, CalendarDays, ShieldCheck, Send, BarChart3, Users } from "lucide-react";

const features = [
  { icon: Sparkles, title: "AI Content Studio", text: "Turn your business profile into a content strategy, captions, hashtags and a monthly plan you can edit before anything goes out." },
  { icon: CalendarDays, title: "One content calendar", text: "Month, week, day and list views. Plan once, and the calendar stays saved, never regenerated behind your back." },
  { icon: ShieldCheck, title: "Approval workflow", text: "Drafts move through review before they are scheduled, with clear roles for owners, editors and viewers." },
  { icon: Send, title: "Reliable publishing", text: "Scheduled posts, retries and a full history of every attempt per platform." },
  { icon: Users, title: "Workspaces per brand", text: "Keep each business or client separate, with its own team, profile and accounts." },
  { icon: BarChart3, title: "Honest analytics", text: "Metrics are labelled by source, so you always know what is real platform data." },
];

const steps = ["Describe your business", "Generate and edit a plan", "Approve and schedule", "Publish and review"];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="max-w-6xl mx-auto flex items-center justify-between p-6">
        <div className="flex items-center gap-3">
          <span className="ds-well grid place-items-center w-10 h-10 font-bold" style={{ color: "var(--accent)" }}>S</span>
          <span className="text-lg font-bold">SMP</span>
        </div>
        <nav aria-label="Account" className="flex items-center gap-3">
          <div className="hidden sm:block w-64"><ThemeMenu /></div>
          <Link href="/login" className="ds-btn">Log in</Link>
          <Link href="/register" className="ds-btn ds-btn-primary">Get started</Link>
        </nav>
      </header>

      <main>
        <section className="max-w-4xl mx-auto text-center px-6 py-20 space-y-6">
          <h1 className="text-4xl sm:text-6xl font-medium leading-tight">
            Plan, approve and publish social content <span style={{ color: "var(--accent)" }}>in one place</span>
          </h1>
          <p className="text-lg max-w-2xl mx-auto" style={{ color: "var(--muted)" }}>
            Built for businesses, agencies and marketing teams who manage more than one brand.
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link href="/register" className="ds-btn ds-btn-primary !px-6 !py-3">Create free account</Link>
            <Link href="/login" className="ds-btn !px-6 !py-3">Log in</Link>
          </div>
        </section>

        <section aria-labelledby="features" className="max-w-6xl mx-auto px-6 py-12">
          <h2 id="features" className="text-2xl font-medium mb-8 text-center">Everything in the publishing workflow</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, text }) => (
              <article key={title} className="ds-panel p-6 space-y-4">
                <span className="ds-well grid place-items-center w-12 h-12" style={{ color: "var(--accent)" }}><Icon size={22} /></span>
                <h3 className="font-medium text-lg">{title}</h3>
                <p className="text-sm" style={{ color: "var(--muted)" }}>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="how" className="max-w-6xl mx-auto px-6 py-12">
          <h2 id="how" className="text-2xl font-medium mb-8 text-center">How it works</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((s, i) => (
              <li key={s} className="ds-panel p-6 flex items-center gap-4">
                <span className="ds-well grid place-items-center w-10 h-10 font-bold shrink-0" style={{ color: "var(--accent)" }}>{i + 1}</span>
                <span className="font-medium">{s}</span>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="text-center text-sm p-10" style={{ color: "var(--muted)" }}>
        &copy; {new Date().getFullYear()} SMP
      </footer>
    </div>
  );
}
