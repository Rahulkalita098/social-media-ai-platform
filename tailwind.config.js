/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  plugins: [require("daisyui")],
  // DaisyUI is kept for structural components (drawer, modal, loading). Colours come from our CSS tokens.
  daisyui: { themes: [{ smp: { primary: "#BA5632", secondary: "#2F6FDE", accent: "#3F7D58", neutral: "#2B2A28",
    "base-100": "#FFFFFF", "base-200": "#FAF9F5", "base-300": "#E6E3D8" } }] },
};
