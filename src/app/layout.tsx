import type { Metadata, Viewport } from "next";
import { Literata, Schibsted_Grotesk } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";

const grotesk = Schibsted_Grotesk({ variable: "--font-grotesk", subsets: ["latin"] });
const literata = Literata({ variable: "--font-literata", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "NewsPortal: news that could move your money", template: "%s | NewsPortal" },
  description: "Geopolitics that touches markets, Indian IPOs, founder news and AI skills, in that order.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// Runs before first paint so the wrong mode never flashes.
const setMode = `(function(){var m;try{m=localStorage.getItem("mode")}catch(e){}
if(m!=="light"&&m!=="dark")m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
document.documentElement.dataset.mode=m})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" data-mode="light" className={`${grotesk.variable} ${literata.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: setMode }} />
      </head>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
