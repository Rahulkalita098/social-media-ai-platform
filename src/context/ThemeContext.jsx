"use client";
import { createContext, useContext, useEffect, useState } from "react";

const KEY = "smp_theme"; // UI preference only; nothing sensitive is stored here

export const PALETTES = [
  { key: "claude", label: "Claude", tagline: "Warm cream and clay", swatches: ["#FAF9F5", "#1F1E1D", "#BA5632"] },
  { key: "ocean", label: "Ocean", tagline: "Cool blues", swatches: ["#F6F8FB", "#0E1621", "#2F6FDE"] },
  { key: "sage", label: "Sage", tagline: "Calm greens", swatches: ["#F7F8F4", "#141A15", "#3F7D58"] },
  { key: "plum", label: "Plum", tagline: "Soft violet", swatches: ["#FAF7FB", "#19131F", "#7A4BC2"] },
];

const Ctx = createContext(null);
const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
const resolve = (mode) => (mode === "system" ? (systemDark() ? "dark" : "light") : mode);

export function ThemeProvider({ children }) {
  const [palette, setPalette] = useState("claude");
  const [mode, setMode] = useState("system"); // light | dark | system
  const [resolved, setResolved] = useState("light");
  const [ready, setReady] = useState(false);

  // Load the saved choice first; only then start writing, so defaults never overwrite it.
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s?.palette && PALETTES.some((p) => p.key === s.palette)) setPalette(s.palette);
      if (["light", "dark", "system"].includes(s?.mode)) setMode(s.mode);
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const apply = () => {
      const m = resolve(mode);
      setResolved(m);
      document.documentElement.dataset.palette = palette;
      document.documentElement.dataset.mode = m;
    };
    apply();
    try { localStorage.setItem(KEY, JSON.stringify({ palette, mode })); } catch {}
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [palette, mode, ready]);

  return <Ctx.Provider value={{ palette, mode, resolved, setPalette, setMode }}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
