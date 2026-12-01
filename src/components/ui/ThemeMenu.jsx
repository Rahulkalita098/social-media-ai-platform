"use client";
import { useState } from "react";
import { Sun, Moon, Monitor, Palette } from "lucide-react";
import { useTheme, PALETTES } from "@/context/ThemeContext";
import Modal from "./Modal";

const MODES = [
  { key: "light", label: "Light", icon: Sun },
  { key: "dark", label: "Dark", icon: Moon },
  { key: "system", label: "System", icon: Monitor },
];

// Reusable: used in the Appearance dialog now and on the Settings page later.
export function AppearanceForm() {
  const { palette, mode, setPalette, setMode } = useTheme();
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="text-sm font-semibold mb-3">Mode</legend>
        <div className="grid grid-cols-3 gap-3">
          {MODES.map(({ key, label, icon: Icon }) => (
            <label key={key}>
              <input type="radio" name="mode" className="sr-only" checked={mode === key} onChange={() => setMode(key)} />
              <span className="ds-option flex flex-col items-center gap-1 text-sm"><Icon size={18} />{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold mb-3">Style</legend>
        <div className="grid sm:grid-cols-2 gap-3">
          {PALETTES.map((p) => (
            <label key={p.key}>
              <input type="radio" name="palette" className="sr-only" checked={palette === p.key} onChange={() => setPalette(p.key)} />
              <span className="ds-option space-y-2">
                <span className="flex gap-1" aria-hidden="true">
                  {p.swatches.map((c) => <span key={c} className="w-6 h-6 rounded-sm" style={{ background: c, border: "2px solid var(--border)" }} />)}
                </span>
                <span className="block font-semibold text-sm">{p.label}</span>
                <span className="block text-xs" style={{ color: "var(--muted)" }}>{p.tagline}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

// Compact control: quick light/dark flip plus the full Appearance dialog.
export default function ThemeMenu() {
  const { resolved, setMode } = useTheme();
  const [open, setOpen] = useState(false);
  const next = resolved === "dark" ? "light" : "dark";

  return (
    <>
      <div className="flex gap-2">
        <button className="ds-btn flex-1" onClick={() => setOpen(true)}><Palette size={16} /> Appearance</button>
        <button className="ds-btn !px-3" onClick={() => setMode(next)} aria-label={`Switch to ${next} mode`}>
          {resolved === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Appearance"
             footer={<button className="ds-btn ds-btn-primary" onClick={() => setOpen(false)}>Done</button>}>
        <AppearanceForm />
      </Modal>
    </>
  );
}
