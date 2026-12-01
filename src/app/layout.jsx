import "./globals.css";
import { Source_Serif_4, Inter } from "next/font/google";
import Providers from "./providers";

export const metadata = { title: "SMP – Social Media Platform" };

// Open-source stand-ins: serif headings (Source Serif 4) and a clean sans body (Inter).
const display = Source_Serif_4({ subsets: ["latin"], variable: "--font-display" });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

// Runs before first paint so the saved theme never flashes. Static, trusted string (no user input).
// Unknown stored values (including old palette names) fall back to defaults.
const themeInit = `(function(){var d=document.documentElement;try{var s=JSON.parse(localStorage.getItem("smp_theme"))||{};var P=["claude","ocean","sage","plum"];var p=P.indexOf(s.palette)>-1?s.palette:"claude";var m=["light","dark","system"].indexOf(s.mode)>-1?s.mode:"system";if(m==="system")m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.dataset.palette=p;d.dataset.mode=m;}catch(e){d.dataset.palette="claude";d.dataset.mode="light";}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="smp" data-palette="claude" data-mode="light"
          className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head>
      <body className="min-h-screen"><Providers>{children}</Providers></body>
    </html>
  );
}
